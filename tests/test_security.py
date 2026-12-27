"""
PEIS Security Review Test Suite
Verifies that no secrets, credentials, API keys, or proprietary analytical modules were leaked or copied.
"""

import os
import re
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

FORBIDDEN_PATTERNS = [
    re.compile(r"sk-[a-zA-Z0-9]{20,}", re.IGNORECASE),
    re.compile(r"ghp_[a-zA-Z0-9]{20,}", re.IGNORECASE),
    re.compile(r"BEGIN (RSA|EC|DSA|OPENSSH) PRIVATE KEY", re.IGNORECASE),
    re.compile(r"password\s*=\s*['\"][^'\"]{8,}['\"]", re.IGNORECASE),
    re.compile(r"postgres://", re.IGNORECASE),
    re.compile(r"mysql://", re.IGNORECASE),
    re.compile(r"mongodb://", re.IGNORECASE),
]

def test_no_secrets_in_website_files():
    """Scan all files in website repository for secret patterns."""
    text_extensions = {".html", ".css", ".js", ".cjs", ".json", ".md", ".xml", ".txt", ".py", ".toml", ".svg"}
    
    scanned = 0
    for root, _, files in os.walk(BASE_DIR):
        # Skip scratch log, .git, and test files defining regexes
        if set(Path(root).relative_to(BASE_DIR).parts) & {"scratch", ".git", ".pytest_cache", "tests", "__pycache__"}:
            continue
        for file in files:
            file_path = Path(root) / file
            if file_path.suffix.lower() in text_extensions or file in ("_headers", "robots.txt", "CNAME"):
                scanned += 1
                content = file_path.read_text(encoding="utf-8", errors="ignore")
                for pattern in FORBIDDEN_PATTERNS:
                    match = pattern.search(content)
                    assert match is None, f"Potential secret matched in {file_path.relative_to(BASE_DIR)}: {pattern.pattern}"

    assert scanned >= 35, f"Security scan covered only {scanned} files"

def test_no_proprietary_peis_modules_copied():
    """Verify that no proprietary PEIS backend Python modules were copied into this website."""
    forbidden_filenames = {
        "peis_server.py",
        "peis_dashboard.py",
        "peis_cli.py",
        "peis_admin.py",
        "peis_monte_carlo.py",
        "peis_schedule_dna.py",
        "peis_scorecard_gen.py",
        "peis_doc_ingest.py",
        "peis_saas_license.py",
        "peis_business_autopilot.py",
        "evaluation_engine.py",
    }
    
    found_files = []
    for root, _, files in os.walk(BASE_DIR):
        for file in files:
            if file.lower() in forbidden_filenames:
                found_files.append(file)
                
    assert len(found_files) == 0, f"Proprietary PEIS files found in website workspace: {found_files}"

def test_security_headers_configured():
    """Verify that modern security headers (CSP, X-Frame-Options, nosniff) are defined in deployment configs."""
    headers_file = BASE_DIR / "_headers"
    netlify_file = BASE_DIR / "netlify.toml"
    vercel_file = BASE_DIR / "vercel.json"
    
    assert headers_file.exists(), "Missing _headers configuration file"
    assert netlify_file.exists(), "Missing netlify.toml configuration file"
    assert vercel_file.exists(), "Missing vercel.json configuration file"
    
    headers_content = headers_file.read_text(encoding="utf-8")
    assert "X-Frame-Options: DENY" in headers_content
    assert "X-Content-Type-Options: nosniff" in headers_content
    assert "Content-Security-Policy" in headers_content


def test_strict_script_allowlist_and_local_form_boundaries():
    import hashlib, base64
    quote = (BASE_DIR / "project-quote.html").read_text(encoding="utf-8")
    script = re.search(r"<script>(.*?)</script>", quote, re.S).group(1)
    digest = "sha256-" + base64.b64encode(hashlib.sha256(script.encode()).digest()).decode()
    assert not any(x in script for x in (".innerHTML", ".outerHTML", "insertAdjacentHTML(", "document.write(", "eval(", "new Function("))
    assert "script-src '" + digest + "'" in quote
    assert "script-src 'unsafe-inline'" not in quote
    for f in ("_headers", "netlify.toml", "vercel.json"):
        s = (BASE_DIR / f).read_text(encoding="utf-8")
        assert "script-src 'self' '" + digest + "'" in s
        assert "script-src 'self' 'unsafe-inline'" not in s
        assert all(x in s for x in ("base-uri 'none'", "object-src 'none'", "form-action 'none'", "frame-ancestors 'none'", "Strict-Transport-Security"))
    for f in BASE_DIR.glob("*.html"):
        data = f.read_text(encoding="utf-8")
        assert not re.search(r'\son[a-z]+\s*=\s*["\']', data, re.I), f
        assert not re.search(r'''(?:href|src)\s*=\s*["']javascript:''', data, re.I), f
    beta = (BASE_DIR / "founding-beta.html").read_text(encoding="utf-8")
    assert "form-action 'none'" in beta
    assert 'name="peis-beta-auto-delivery"' not in beta
    assert 'method="post"' in beta and 'disabled>' in beta
    assert (BASE_DIR / 'beta-form.js').read_bytes() == (BASE_DIR / 'js/beta-form.js').read_bytes()


def test_github_pages_browser_csp_and_publish_exclusions():
    """GitHub Pages does not apply the alternative host header configuration."""
    exceptions = {'construction-exam-prep-android-terms.html',
                  'construction-exam-prep-privacy.html',
                  'contractor-exam-prep-support.html',
                  'contractor-exam-prep-third-party-notices.html',
                  'google57973221a69dfc63.html'}
    for page in BASE_DIR.glob('*.html'):
        if page.name in exceptions:
            continue
        s = page.read_text(encoding='utf-8')
        assert 'http-equiv="Content-Security-Policy"' in s, page.name
        expected_connect = "connect-src https://formsubmit.co;" if page.name == "project-quote.html" else "connect-src 'none'"
        for directive in ("default-src 'none'", expected_connect,
                          "base-uri 'none'", "object-src 'none'", "form-action 'none'"):
            assert directive in s, (page.name, directive)
        assert "script-src 'unsafe-inline'" not in s, page.name
    config = (BASE_DIR / '_config.yml').read_text()
    for folder in ('docs', 'functions', 'scripts', 'screenshots', 'tests'):
        assert '  - ' + folder in config
