# Corporate website redesign — owner review candidate
**December 26, 2026.** Production publishing remains on hold pending owner approval and browser acceptance.

## Preview
Download/extract the branch ZIP or check out the review branch. From the extracted folder open `index.html` in a desktop browser; the pages and quote tool are static. Alternatively, run `python -m http.server 8000` from the folder and open `http://localhost:8000`. Do not submit a real beta application during review. The legacy beta API is not available from an offline static preview.

## Changed
- Company-first home page, corporate navigation and consistent footer, dedicated services, products, portfolio, about, contact, and project quote pages.
- The previous PEIS homepage and product mission are preserved at `peis-overview.html` and `peis-mission.html`. All other existing PEIS and Lucevia technical and beta pages remain at their prior routes. Known old homepage fragments redirect only to the preserved PEIS overview.
- Reuses the previously verified calculator's JavaScript byte-for-byte. Integrates branding/navigation and explicit manual handoff via email. Pricing categories, features, vendor costs, quantities, guided setup, exports/imports, and maintenance rules are unchanged. No client entry is automatically submitted, emailed, stored online or charged. No external libraries are loaded by the quote page.
- Public pricing guide is derived from the approved planning catalog and verified against it. No complex, regulated or custom work is automatically committed. The advanced business portal band is $3,500–$5,000.
- Clients buy, own and directly pay for third-party services. Optional guidance is billed separately. Preliminary estimates are subject to requirements, design/workflow and feasibility review.
- Portfolio examples are explicitly illustrative and anonymized: no private client names, logos, records or unapproved product brand names are disclosed. PEIS and Lucevia are described as under controlled evaluation, not released production software.
- Privacy and terms include proposed narrow additions describing local intake export and preliminary fees; owner should review before release. Unrelated existing app legal/support pages and deployment configuration are untouched.
- Existing security headers/configuration and backend routes are not changed. No additional hosting, subscriptions or payment services are added.

## Automated evidence
- Original repo snapshot: 16/17 structural/security/isolation tests passed; pre-existing failure was a selector expecting the legacy PEIS skip-link class on Lucevia. Revised test checks the actual skip-to-main link across each page.
- Candidate: 22/22 structural, navigation, anchor, identity, policy, linked-asset, pricing parity and security/isolation checks passed (all direct Python test functions executed; pytest not installed in the test environment).
- Integrated calculator: 8,621 simulated-JavaScript scenarios / 29,992 assertions passed. Exact prior calculator script SHA-256: `349063503cb157b268fa1891c81c198bf797b7ede784b0180e99fb8be6566695`.
- Old product pages' main body content preserved, except privacy/terms additions, beta confirmation wording and relocation of the previous home/about. The existing PEIS beta handler was corrected to distinguish local export, endpoint acknowledgment and owner-preview-only status. It never reports a successful receipt on network or HTTP failure; the server routing function is unchanged. The backend receipt and its actual delivery remain unverified.
- Local browser engine unavailable. Actual browser visual rendering, accessibility/keyboard interaction, native downloads/import/print, live HTTPS behavior, and any existing host preview/production deployment must be checked before publishing. No live intake or real payments were attempted. 9/9 separate synthetic beta handler scenarios passed, covering the local, invalid response, acknowledged and owner-preview paths.

## Owner review
1. Home and company identity.
2. Service packages, prices and limits, including whether the proposed $3,500–$5,000 custom portal band is acceptable.
3. Products and evaluation status; approve any further internal product names separately.
4. Portfolio examples; approve any named client references separately.
5. Configure an example website, desktop project and private app. Check estimate and vendor costs. Export and resume an intake. Confirm no automatic submission or charge.
6. Review terms/privacy, mobile layouts and the PEIS/Lucevia navigation. Approve or request changes.
7. After approval only, confirm production hosting settings, attempt a staged browser acceptance pass, merge the review branch and verify the live URL. Do not rely on a draft PR as proof of live release.

## Owner-selected product portfolio
PEIS, Lucevia, AI Agent Assurance (AIAA), Palinode, Coventrail, AI Construction Inspection Agent, and Healthcare Provider Platform are listed with bounded descriptions and readiness status. PEIS/Lucevia retain their existing detail pages. The other five are informational cards, not offers of released products. No other product or project names were added.

## Corporate front page and service navigation
The homepage introduces the company and links to the separate Services and Products sections rather than presenting detailed prices. Services groups Website Development, Desktop Applications, and Private Mobile Apps. Existing private browser/web app packages remain available inside that third category. The product selection and calculator prices are unchanged. Candidate company mission and vision statements are included for owner review.

## Owner-selected Design B — Enterprise Intelligence
The owner selected Design B. The home hero now uses the approved navy/teal ring and focus panel, with the same corporate navigation and mission/vision. Corporate pages and the local quote tool use the same dark design system. Lucevia detail pages are styled to match; PEIS technical and legal document interiors retain their readable existing contrast and diagrams, using the shared dark navigation/footer. Print styles remain light. The calculator JavaScript, prices, CSP, data-handoff rules, beta submission logic and legacy page routes are unchanged. Production approval remains explicitly pending.

## Final acceptance update (December 26, 2026)
The later [release acceptance record](RELEASE_ACCEPTANCE_2026-12-26.md) supersedes earlier review assertions about an unchanged calculator and beta delivery behavior. The calculator now includes a local copy/paste resume fallback, and beta intake is local/manual by default. Publication remains on hold.

### Owner decision
Owner authorized publication December 26, 2026, as a static informational and local-estimate release. See the chronological acceptance report for remaining host and native-device limitations. Online beta delivery is still not authorized.
