# Guam Prospects

Working concepts that Shimizu Technology builds for Guam businesses before we talk to them. Each concept is built only from what the business already publishes, marked "Concept by Shimizu Technology, not the official site", and hidden from search engines.

Live concepts: `https://poc.shimizu-technology.com/<business>/` (noindex).

## Layout

- `src/templates/<type>/`: shared page templates. `distributor` is first: a searchable catalog, "who to contact for what" desks, a new-account form and monthly specials.
- `src/sites/<slug>/`: one business. Only its data (from its public site) and theme: `site.json` (facts, palette roles, temperature zones, photo picks, brand wall, delivery route, home headlines), `theme.css` (self-hosted fonts), `catalog.json` and its generated `catalog-meta.json`. A new distributor gets its own look from these files with no template edits.
- `public/`: shared static files. Business logos and photos are **not** committed (see below).

## Rules (this repo is public)

Read [AGENTS.md](AGENTS.md). In short: no secrets, no prices or proposals, no internal research notes, no business logos or photos in git, and every page carries the concept ribbon and noindex.

## Develop

```bash
npm install
npm run dev              # local dev server
npm run import:luen-fung # refresh Luen Fung public catalog JSON (and catalog-meta.json)
npm run assets:luen-fung # download Luen Fung photos/logos into git-ignored assets-private/ (AVIF/WebP)
npm run check            # typecheck, lint, hygiene check, and production build
npm run shots            # capture 390x844 and 1280x800 Playwright screenshots into shots/ (SHOTS_DIR to override)
```

## Private assets

Business photos and logos never go in git. `npm run assets:<slug>` downloads them into `assets-private/<slug>/` with an `images.json` manifest; the build copies them into `dist/` when present. Without them the concept still builds and renders texture blocks and a text wordmark. Deploys must run the asset script first so the live demo has the photos.
