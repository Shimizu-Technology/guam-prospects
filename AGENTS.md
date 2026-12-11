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
- Noindex three ways: `X-Robots-Tag: noindex, nofollow` header, `<meta name="robots" content="noindex, nofollow">`, and `robots.txt` `Disallow: /`.
- Forms are demo only: "Demo only. Nothing is sent."
- Mobile first. Lighthouse mobile 95+. Readable at 390px and 1280px.

## Structure
- One Vite + React + TypeScript + Tailwind app, one Netlify site, one path per business (`/<slug>/`).
- `src/templates/<type>/` holds shared components and layout. `src/sites/<slug>/` holds data (JSON) and theme only. A new business of an existing type should need no template changes.
- Follow `shimizu-pr-workflow`: branch, PR, the lead merges. CI must pass (build, type check, lint, the repo hygiene check).
