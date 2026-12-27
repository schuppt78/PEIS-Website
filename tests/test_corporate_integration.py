"""Corporate redesign integration checks; uses only Python stdlib."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import re
import hashlib
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent.parent
PAGES = [p for p in ROOT.glob("*.html") if p.name not in {
    "construction-exam-prep-android-terms.html","construction-exam-prep-privacy.html",
    "contractor-exam-prep-support.html","contractor-exam-prep-third-party-notices.html",
    "google57973221a69dfc63.html"}]

class Page(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.ids, self.links, self.headings, self.navs = [], [], [], []
        self.landmarks = {"header": 0,"main": 0,"footer": 0,"h1": 0}
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in self.landmarks: self.landmarks[tag] += 1
        if "id" in a: self.ids.append(a["id"])
        if tag in ("a","img","script","link"):
            href = a.get("href") or a.get("src")
            if href: self.links.append(href)
        if tag == "nav": self.navs.append(a.get("aria-label"))
        if tag == "img": assert "alt" in a, "Missing alt attribute"

def test_unique_ids_landmarks_and_all_fragment_references():
    parsed = {p.name: Page(p.read_text(encoding="utf-8")) for p in PAGES}
    for name, page in parsed.items():
        assert all(n == 1 for n in page.landmarks.values()), (name, page.landmarks)
        assert len(page.ids) == len(set(page.ids)), name
        assert "Company navigation" in page.navs, name
        assert "main-content" in page.ids, name
        for link in page.links:
            u = urlsplit(link)
            if u.scheme or u.netloc: continue
            target = ROOT / (u.path or name)
            assert target.is_file(), (name, link)
            if u.fragment and target.name in parsed:
                assert u.fragment in parsed[target.name].ids, (name, link)

def test_calculator_script_identity_and_privacy():
    content=(ROOT/"project-quote.html").read_text(encoding="utf-8")
    body = re.search(r"<script>(.*?)</script>",content,re.S).group(1)
    # This exact candidate is the regression-tested configurator;
    # update the digest only when a changed calculator is verified.
    assert hashlib.sha256(body.encode()).hexdigest()=="41736e38bbf265ff218659cda5f53c822e314813dc87d0ba6caf02d2811417fe"
    for forbidden in ("XMLHttpRequest", "localStorage", "sessionStorage", "sendBeacon"):
        assert forbidden not in body
    assert "connect-src https://formsubmit.co;" in content and "form-action 'none'" in content
    assert body.count("fetch(")==1 and "await fetch(QUOTE_ROUTE," in body
    assert "const QUOTE_SUBMISSION_ENABLED=true;" in body
    assert re.search(r"const QUOTE_ROUTE='https://formsubmit\.co/ajax/[A-Za-z0-9_-]+';",body)
    assert "ROUTE_ALIAS_PLACEHOLDER" not in body
    assert "if(!QUOTE_SUBMISSION_ENABLED)" in body
    assert "if(!$('sendConsent').checked)" in body
    assert "credentials:'omit'" in body
    assert "QUOTE_PAYLOAD_LIMIT" in body
    assert "lastAcceptedInquiry" in body
    assert 'href="mailto:todd@peisintel.com?subject=PEIS%20Project%20Quote"' in content
    assert "Nothing is sent unless you explicitly choose Submit project inquiry" in content
    assert "attach your exported files manually" in content
    assert 'id="readiness"' in content and 'id="downloadJson"' in content and 'id="downloadText"' in content
    policy=(ROOT/"privacy.html").read_text(encoding="utf-8")
    assert "not automatically transmitted or stored by PEIS" in policy
    assert "FormSubmit" in policy and "30 days" in policy and "todd@peisintel.com" in policy
    assert 'id="sendConsent"' in content and 'id="sendInquiry"' in content

def test_public_price_sheet_matches_configurator():
    q=(ROOT/"project-quote.html").read_text(encoding="utf-8")
    services=(ROOT/"services.html").read_text(encoding="utf-8")
    packages = re.findall(r"\['(website|desktop|private)','(?:site|desk|app)\d+','([^']+)',(\d+|null),(\d+|null),",q)
    assert len(packages)==19
    displayed = re.findall(r"<dt>.*?</dt><dd>(.*?)</dd>",services)
    expected=[]
    for _,_,lo,hi in packages:
        expected.append(f"${int(lo):,}–${int(hi):,}" if lo!="null" else "Individual quote")
    assert displayed[:19]==expected, (displayed[:19],expected)
    guidance = ["$50","$75","$100 / account","$75 / account","$75 / account","$60 / hour"]
    assert displayed[19:]==guidance
    assert "You purchase and retain ownership" in services

def test_redesign_sitemap_and_product_boundaries():
    namespace={"s":"http://www.sitemaps.org/schemas/sitemap/0.9"}
    urls={x.text for x in ET.parse(ROOT/"sitemap.xml").findall("s:url/s:loc",namespace)}
    for page in ["","services.html","products.html","portfolio.html","project-quote.html","peis-overview.html","peis-mission.html","product.html","lucevia.html"]:
        assert "https://peisintel.com/"+page in urls
    assert "not advertised as generally available production software" in (ROOT/"products.html").read_text(encoding="utf-8")
    assert "Illustrative project type" in (ROOT/"portfolio.html").read_text(encoding="utf-8")

def test_legacy_anchor_compatibility():
    original=(ROOT/"peis-overview.html").read_text(encoding="utf-8")
    bridge=(ROOT/"js/corporate.js").read_text(encoding="utf-8")
    for anchor in ["lucevia-introduction","intelligence-flow","evaluation-chain","capabilities","use-cases","trust"]:
        assert f'id="{anchor}"' in original
        assert f'"#{anchor}"' in bridge
    assert 'src="js/corporate.js"' in (ROOT/"index.html").read_text(encoding="utf-8")


def test_owner_selected_product_portfolio():
    products=(ROOT/"products.html").read_text(encoding="utf-8")
    expected={"peis","lucevia","aiaa","palinode","coventrail","inspection","healthcare"}
    ids=set(re.findall(r'<article id="([^"]+)" class="corp-product(?: [^"]*)?">', products))
    assert ids==expected, ids
    assert products.count('class="corp-status"')==7
    for label in ["Technical qualification","Prototype testing","Development &amp; verification","Research &amp; planning","Early-stage development"]:
        assert label in products
    assert "not advertised as generally available production software" in products
    assert "Explore all seven products" in (ROOT/"index.html").read_text(encoding="utf-8")


def test_corporate_home_and_service_categories():
    home=(ROOT/"index.html").read_text(encoding="utf-8")
    services=(ROOT/"services.html").read_text(encoding="utf-8")
    about=(ROOT/"about.html").read_text(encoding="utf-8")
    assert "Our mission" in home and "Our vision" in home
    assert 'id="mission"' in about and 'id="vision"' in about
    assert "$500–$750" not in home and 'corp-price' not in home
    for label in ["Website Development","Desktop Applications","Private Mobile Apps"]:
        assert label in services
    assert 'aria-label="Service categories"' in services

def test_unrelated_contractor_support_and_domain_verification_preserved():
    # Existing app legal/support text and verification files must not change in the corporate redesign.
    original = {"CNAME":"92870e940f6ad98104c1c0fee4e39f28698bc22e","construction-exam-prep-android-terms.html":"1092c5a503336e7fdbfa0634cfafd468124bf559","construction-exam-prep-privacy.html":"bc22ecad91af6ab023d1ce82b7944137d99c0758","contractor-exam-prep-support.html":"82e22f27a369c466984ecb5607326ce4f7bead96","contractor-exam-prep-third-party-notices.html":"0815c039f5978adb2a38d9fbef018068f049ac43","contractor-exam-prep-third-party-notices.txt":"297c9f0225b7d203d446f749a995d86c46181552","google57973221a69dfc63.html":"60f3ededa2e36bdfec39baab5648278f64d7626e"}
    for name, expected in original.items():
        data = (ROOT / name).read_bytes()
        digest = hashlib.sha1(b"blob " + str(len(data)).encode() + bytes([0]) + data).hexdigest()
        assert digest == expected, name

