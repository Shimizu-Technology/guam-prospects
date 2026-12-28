# Agent rules for guam-prospects

This repo is **public** (for free GitHub Actions minutes). Anything committed can be read by the businesses we pitch and by competitors. The plan and run brief live in Leon's Brain Dump (`work/shimizu-tech/guam-prospects/`), not here.

## Never commit
- Secrets, keys, tokens, `.env` files.
- Prices, quotes, proposals, pitch messages, scoring, dossiers or any notes about a business beyond what the concept page shows. Those stay in the vault.
- Business logos, photos or PDFs. Put them in `assets-private/<slug>/` (git-ignored). The build copies them in at deploy time. A concept must still build and look complete without them (text wordmark fallback).
- Personal names or contact details that the business doesn't publish on its own site.

## Every concept
- Built only from the business's own public content. Don't invent products, people, prices, testimonials or awards.
- A visible ribbon on every page: "Concept by Shimizu Technology, not the official <Business> site."
- A footer credit on every page where "Shimizu Technology" links to `https://shimizu-technology.com/?utm_source=poc-<slug>&utm_medium=referral&utm_campaign=site-credit` (new tab). Every template keeps it.
- Noindex three ways: `X-Robots-Tag: noindex, nofollow` header, `<meta name="robots" content="noindex, nofollow">`, and `robots.txt` `Disallow: /`.
- Forms are demo only: "Demo only. Nothing is sent."
- Mobile first. Lighthouse mobile 95+. Readable at 390px and 1280px.

## Design standard
- Every concept must pass [`docs/DESIGN-STANDARD.md`](docs/DESIGN-STANDARD.md): art direction first, then a cross-family 11-line rubric against Shimizu's four reference sites (`ambros.`, `gbc.`, `current.`, `puzzle.shimizu-technology.com`), every line ≥ 4.
- Template tells (any one fails the concept):
  - A blue or purple gradient hero with no photo
  - Rows of identical rounded cards as the main layout device
  - Icons in circles as feature tiles
  - Gimmick pills or badges ("No hold music", "Fast!", "Trusted")
  - Default Inter or system type throughout
  - Generic stock icons standing in for the business's own imagery
  - Every section on the same white or gray background
  - Copy that could describe any business ("Quality you can trust", "Your one-stop shop")
  - Placeholder or lorem text, or invented facts, people, prices, specials or reviews
  - Interchangeable copy and visuals that hide what buyers can do
- Before a new build, get Leon’s selection from three phone and desktop directions. Reusing a frame or font is fine. Explain why the opening, interaction and next step fit this business. Declare the frame as `structure`. With no usable photos, use original artwork or a reasoned typographic opening.
- Run `npm run design:check` and `npm run design:board -- <slug>` before opening a PR.

## Structure
- One Vite + React + TypeScript + Tailwind app, one Netlify site, one path per business (`/<slug>/`).
- A concept with its own layout lives entirely in `src/sites/<slug>/` and uses `src/kit/`. It registers itself; don't edit shared files to add one. It starts with `"held": true` in `site.json` and only loses that when it passes the design gate.
- `src/templates/<type>/` holds shared components and layout. `src/sites/<slug>/` holds data (JSON) and theme only. A new business of an existing type should need no template changes.
- Follow `shimizu-pr-workflow`: branch, PR, the lead merges. CI must pass (build, type check, lint, design check, the repo hygiene check).
