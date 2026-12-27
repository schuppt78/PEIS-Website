# PEIS Intelligence LLC — Corporate Website and Product Pages

This repository contains the corporate site for **PEIS Intelligence LLC**, including its development services, project quote configurator and the original product-specific PEIS and Lucevia content.

The intended production domain remains `https://peisintel.com`. The corporate redesign is a review candidate and must not be merged or published before owner approval.

---

## 🔒 Configuration Control & Isolation
This project is strictly isolated from the core analytical software repository. In accordance with governing directives:
* Zero modifications have been or will be made to core analytical modules.
* Corporate development services are separated from the existing product evaluations. The PEIS and Lucevia product content is retained; additional internal product names, client identities and private assets are not introduced.
* The website operates as an independent, lightweight, high-performance static web property with zero runtime dependencies on the PEIS backend.

---

## 📁 Repository Structure

```
PEIS Website/
├── index.html                     # Corporate homepage
├── services.html                  # Development services and indicative pricing
├── products.html                  # PEIS and Lucevia product directory
├── portfolio.html                 # Illustrative and anonymized project types
├── project-quote.html             # Interactive pricing and client intake (local exports)
├── peis-overview.html             # Preserved previous PEIS product homepage
├── peis-mission.html              # Preserved PEIS-specific mission page
├── product.html                   # Product overview (13 core analytical pillars)
├── how-it-works.html              # 8-stage evaluation pipeline & provenance
├── capabilities.html              # Operational vs planned capability matrix
├── use-cases.html                 # 7 domain use cases (Construction, Claims, Government, etc.)
├── validation.html                # Internal validation baseline & limitations
├── security.html                  # Enterprise security principles & data governance
├── founding-beta.html             # Application-based beta intake portal
├── about.html                     # Corporate mission and development philosophy
├── contact.html                   # Professional contact channels (contact@peisintel.com)
├── privacy.html                   # Website Privacy Policy
├── terms.html                     # Website Terms of Use
├── beta-terms.html                # Founding Beta Participation Terms
├── sitemap.xml                    # Search engine sitemap
├── robots.txt                     # Crawler access rules
├── _headers                       # Cloudflare/Netlify security headers
├── netlify.toml                   # Netlify build configuration
├── vercel.json                    # Vercel deployment configuration
├── css/
│   └── styles.css                 # Enterprise design system (Navy/Steel/Teal, responsive)
├── js/
│   ├── main.js                    # Mobile nav, header elevation, tabs, accessibility
│   └── beta-form.js               # Client-side validation, JSON export & confirmation modal
├── img/
│   ├── logo.svg                   # Brand mark vector
│   ├── favicon.svg                # Browser favicon
│   ├── evaluation-chain.svg       # 8-stage evaluation chain diagram
│   └── provenance-graph.svg       # Provenance & revalidation diagram
├── docs/                          # Architecture, deployment, security & governance docs
├── tests/                         # Automated pytest test suites (HTML, links, security, isolation)
└── scripts/                       # Local development server & headless Edge screenshot tool
```

---

## 🚀 Quick Start (Local Development)

To run the website locally:

```powershell
# Option 1: Standard Python HTTP Server
python -m http.server 8000

# Option 2: Enhanced Local Dev Server with Application Logging
python scripts/serve.py
```

Then open your browser to `http://localhost:8000`.

---

## 🧪 Running Automated Tests

```powershell
# Run all automated website verification tests
pytest tests/test_website.py tests/test_security.py tests/test_isolation.py tests/test_corporate_integration.py -v
node tests/test_configurator.cjs
node tests/test_beta_handler.cjs
```

---

## 📖 Documentation Index
* [Architecture Overview](docs/ARCHITECTURE.md)
* [Technology Stack & Rationale](docs/TECH_STACK.md)
* [Local Development Guide](docs/LOCAL_DEVELOPMENT.md)
* [Deployment Guide (Cloudflare, Netlify, S3, etc.)](docs/DEPLOYMENT_GUIDE.md)
* [Proposed Beta Application Routing Architecture](docs/BETA_ROUTING_ARCHITECTURE.md)
* [Environment Variables](docs/ENV_VARS.md)
* [Form Handling & Intake Protocols](docs/FORM_HANDLING.md)
* [Security Considerations](docs/SECURITY_CONSIDERATIONS.md)
* [Analytics Configuration](docs/ANALYTICS_CONFIGURATION.md)
* [Backup & Operational Continuity](docs/BACKUP_RECOVERY.md)
* [Founding Beta Feedback Architecture](docs/BETA_FEEDBACK_ARCHITECTURE.md)
* [Changelog](docs/CHANGELOG.md)
* [Version Info](docs/VERSION.md)


## Corporate redesign review

See [review and acceptance checklist](docs/CORPORATE_REDESIGN_REVIEW.md). The quote tool does not submit or persist client data on a server. It supports local export, import, and explicit manual delivery by email. The existing beta workflow is separate.
