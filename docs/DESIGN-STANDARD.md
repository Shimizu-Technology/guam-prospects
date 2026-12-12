# Concept design standard

Every Guam Prospects concept has to pass this before it's deployed or marked `ready`. Leon's words (Dec 12): "I want to make sure they're all up to standard." The bar is Shimizu's own recent sites: `ambros.`, `current.`, `gbc.` and `puzzle.shimizu-technology.com`. Full-page screenshots are in `design-refs/reference/`.

Working features and Lighthouse scores are the floor, not the bar. A concept can have both and still read as a generic template.

## 1. Art direction comes before code

`prospects/<slug>/art-direction.md`, written from the dossier before any build:
- **Their material:** the photos, logos, badges, vehicles, storefronts and products they publish, with URLs. Say which shot carries the hero.
- **Palette:** 4–6 colors sampled from their logo, signage, trucks or products, with hex values and where each one is used.
- **Type:** a display face with character that fits their world, a text face, and a mono or accent face if the content calls for it. Self-hosted. Never the default Inter/system look.
- **Signature moment:** one, from their real story or work (a route, a timeline, a menu, a map, a catalog interaction). What it looks like still, and with reduced motion.
- **Closest reference:** which of the four sites it should sit beside, and why.
- **Their own system:** the device that makes it theirs (temperature zones and case labels for a distributor, for example).
- **No usable photos?** Say so. Plan a typographic or illustrated direction from their logo and colors, and note "a 20-minute photo visit would lift this" for Leon. Never use stock photos posing as theirs.

## 2. Template tells (any one fails the concept)

- A blue or purple gradient hero with no photo
- Rows of identical rounded cards as the main layout device
- Icons in circles as feature tiles
- Gimmick pills or badges ("No hold music", "Fast!", "Trusted")
- Default Inter or system type throughout
- Generic stock icons standing in for the business's own imagery
- Every section on the same white or gray background
- Copy that could describe any business ("Quality you can trust", "Your one-stop shop")
- Placeholder or lorem text, or invented facts, people, prices, specials or reviews
- A generic opening with interchangeable copy, imagery or actions. A familiar navigation pattern or font is fine.

## 3. Rubric (a reviewer from another model family scores each 1–5; pass = every line 4 or better)

| # | Line | A 5 looks like |
|---|---|---|
| 1 | Imagery | Their own photos lead and are cropped with intent. Logos and badges are used well. Nothing looks borrowed. |
| 2 | Typography | A distinct display face and a real hierarchy. Numbers and labels have their own voice. Reads well at 390px. |
| 3 | Palette and brand fit | Colors clearly come from their brand and world, used with restraint. You'd know whose site it is with the logo covered. |
| 4 | Layout rhythm | Editorial: varied section grounds (photo band, dark, paper), rules and whitespace instead of card grids. |
| 5 | Signature moment | One memorable, smooth moment from their real story. The still version is a complete page. |
| 6 | Their system | A device specific to their business runs through the site (zones, case labels, routes, a menu). |
| 7 | Copy | Specific, true, short, in plain English. Written for their buyers, not for search engines. |
| 8 | Phone polish | Feels native: no input zoom, 44px targets, safe areas, a thumb-reachable main action, no horizontal scroll. |
| 9 | Speed and accessibility | Lighthouse mobile ≥ 95 performance, 100 accessibility, ≥ 95 best practices, with the images in. |
| 10 | Side by side | Placed beside the four references, it belongs in the same portfolio. |
| 11 | Business fit | With the logo covered, a new visitor can explain what the company does, point to something specific to it and complete the primary task. Compare against the closest concept. Document what you deliberately reused and why. |

## Before a new build

Present three genuinely different directions. Each needs phone and desktop openings, a second section, a usable example interaction and a still alternative. Identify the real asset, the buyer question and how the layout answers it. Keep the selection and private materials outside this repo. Wait for Leon to select one before building the full site. A revision that restores a selected design can reuse that selection.

## 4. The gate

1. The builder self-checks against this page and the references and iterates before opening the PR.
2. The lead runs `design-board` (the concept's phone and desktop screenshots beside the four references) and sends a reviewer from another model family the board, this standard and the art direction. The reviewer returns a score per line plus the fixes, citing the screenshot.
3. Under 4 on any line → fix and re-review. After 2 failed rounds, don't deploy: put it in front of Leon as "not ready" with the board and what's missing.
4. Pass → deploy, and put the board in the pitch packet so Leon sees the design when he chooses Go or Skip.
5. Leon's Go is also design approval. Design calls he makes are recorded privately with the run notes, not in this public repo.
