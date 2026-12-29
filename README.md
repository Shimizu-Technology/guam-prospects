# Guam Prospects

Working concepts that Shimizu Technology builds for Guam businesses before we talk to them. Each concept is built only from what the business already publishes, marked "Concept by Shimizu Technology, not the official site", and hidden from search engines.

Live concepts: `https://poc.shimizu-technology.com/<business>/` (noindex).

## Layout

- `src/templates/<type>/`: shared page templates. `distributor` is first: a searchable catalog, "who to contact for what" desks, a new-account form and monthly specials. Each site entry imports and `site.json` declares the frame (navigation and page architecture) from `src/templates/distributor/frames/`: `top-bar-stack` (sticky top bar, hero, stacked sections; IDI and Luen Fung) or `search-dock` (no top bar, a search-desks-quote dock on every width, a catalog-first counter home with audience doors; optional). A new frame is one component implementing `FrameDefinition`; it reuses the shared footer, sheets and pages. Optional `site.json` keys switch on other set-ups without template edits: `homeSections` (ordered home sections, including `counter`, `doors`, `route`, `team` and `brands` for the dock frame), `counter` and `doors` (the dock frame's counter and audience doors), `signatureMoment` (`sheetBoard`: a dated departures board of published price sheets), `system` (sheet codes, sea/air lanes, island codes), `updatesPage` (a dated closures and pre-orders feed in place of specials), `hoursGroups` (separate office and pick-up hours), `catalogCopy` (pick-list rows for catalogs listed by brand and pack), `account`, `chrome` and `deskLayout`.
- `src/sites/<slug>/`: one business. Only its data (from its public site) and theme: `site.json` (facts, palette roles, temperature zones, photo picks, brand wall, delivery route, home headlines), `theme.css` (self-hosted fonts), `catalog.json` and its generated `catalog-meta.json`. A new distributor gets its own look from these files with no template edits.
- `src/kit/`: parts for concepts with their own layout instead of a template: the outer shell (concept notice, skip link, titles and focus), the Shimizu credit, responsive photos, and one-product inquiry sheet. A site sets the `--k-*` roles and owns everything visual.
- Sites register themselves: any `src/sites/<slug>/` with `index.tsx` and `site.json` gets a route at `/<slug>/`. `routes` in `site.json` lists its pages for screenshots. `"held": true` keeps a concept, its code and its photos out of the normal build; `HELD_PREVIEW=1` includes held concepts locally. New concepts start held.
- `public/`: shared static files. Business logos and photos are **not** committed (see below).

## Rules (this repo is public)

Read [AGENTS.md](AGENTS.md) and the [concept design standard](docs/DESIGN-STANDARD.md). In short: no secrets, no prices or proposals, no internal research notes, no business logos or photos in git, every page carries the concept ribbon and noindex, and every concept passes the design gate before deploy.

## Develop

```bash
npm install
npm run dev                         # local dev server
npm run import:luen-fung            # refresh Luen Fung public catalog JSON (and catalog-meta.json)
npm run assets                      # download private photos/logos for every site into assets-private/
npm run assets:luen-fung            # download only Luen Fung photos/logos into assets-private/ (AVIF/WebP)
npm run assets:idi                  # download only IDI's fleet photo and logos, lift the navy wash, cut the crops
npm run design:check                # verify every site declares its own display font, palette, hero, system and signature moment
npm run design:board -- luen-fung   # build phone + desktop comparison boards in shots/ beside the four reference sites
npm run images -- <slug>            # build a bespoke concept's photos from ASSET_SOURCES/<slug>/assets-src and its images.config.json
npm run check                       # typecheck, lint, design check, hygiene check, and production build
npm run shots                       # capture 390x844 and 1280x800 Playwright screenshots into shots/ (SHOTS_DIR to override)
npm run shots -- idi                # only one concept's routes
npm run studio                      # copy the private index and the root gallery data from the vault into assets-private/_studio/
```

## Private assets

Business photos and logos never go in git. `npm run assets` runs every `scripts/fetch-assets-*.mjs` script (or run `npm run assets:<slug>` for one site) to download optimized renditions into `assets-private/<slug>/` with an `images.json` manifest; the build copies them into `dist/` when present. Without them the concept still builds and renders texture blocks and a text wordmark. Deploys run `npm run assets && npm run build` so the live demos have the photos.

## Root page and the private index

`/` is Shimizu Technology's own page. It opens on every site we've made, each as the thing it grew out of (a loaf, a ship, a truck), all floating on one wave, and each a link. A concept's place there comes from two files beside its site: `card.json` (short name, kind, colors, `order`, `sink`, a hint, and other words the search should find) and `card.svg` (its drawing, with a tight `viewBox`). Sites on their own addresses keep theirs in `src/pages/landing/cards/`. An entry with no card still gets a place, with its phone screenshot or a paper boat. The gallery takes the vault's `studio.json` entries marked `showcase: true`: concepts on this site link to their path, and Shimizu's other concept sites link out. `npm run studio` writes the gallery's names, kinds, links and resized thumbnails to `assets-private/_studio/showcase.json` and `_studio/showcase/`; the build inlines the entries into the root page and copies the thumbnails to `dist/showcase/`. Held concepts are left out. Without that data the page is the headline and who we are, so CI and fresh clones carry no business screenshots. The gallery never carries the private path, statuses or notes: the build refuses gallery data containing them, and `npm run hygiene` checks the built files too. In dev, `/?data=worst` (also `6`, `13`, `17`, `21`, `30`, `missing`, `one`, `empty`) swaps in break-ui fixtures.

Leon's index of every concept is a separate static page at an unguessable path. The path, the names, statuses and thumbnails live only in the vault and in git-ignored `assets-private/_studio/`. `npm run studio` (vault folder as an argument or `STUDIO_VAULT`) copies them there; `npm run build` then writes the page to `dist/<path>/` only when that data exists. Without it, the build has no index and no trace of the path. `npm run hygiene` fails if `studio.json`, anything under `_studio/` or the path is ever committed.

### Local inquiry checks

Run `BASE_URL=http://127.0.0.1:4173 node scripts/check-inquiries.mjs` against the public build served by `npm run preview`. The two catalogs offer direct product inquiries.

For local food-line review only, use `HELD_PREVIEW=1 npm run build` and `HELD_PREVIEW=1 npm run preview`. Run `node scripts/check-food-lines.mjs` (set `EXPECT_PHOTOS=1` when local images are staged). Capture the local board with `HELD_PREVIEW=1 npm run design:board -- triple-j-five-star`. The preview goes to `shots/private-preview`. Never publish that folder. Default builds exclude the held route and its images, even when present locally.
