/**
 * Looks for a held concept's slug in the public build, for hygiene-check.mjs. `npm run hygiene` runs
 * held-names.test.mjs first.
 */

/** Slugs this short turn up inside ordinary words ("spe" in "special"), so in text they count as whole words. */
const SHORT = 4;

/**
 * Wordings in the shared kit's lists of brands and stores that are also a concept's slug. Only these
 * exact runs are let through; the same slug anywhere else in the file still counts.
 */
const KIT_WORDING = {
  foremost: ["red bull|foremost|meadow gold", "darigold foremost meadow gold", "|foremost|mobil|"],
};

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const wholeWord = (slug, text) => new RegExp(`(?<![A-Za-z0-9])${escape(slug)}(?![A-Za-z0-9])`).test(text);

/** Is a held slug in the text of a built file? */
export function slugInText(slug, text) {
  if (slug.length <= SHORT) return wholeWord(slug, text);
  const rest = (KIT_WORDING[slug] ?? []).reduce((left, wording) => left.replaceAll(wording, ""), text);
  return rest.includes(slug);
}

/**
 * Is a held slug anywhere in the path of a built file? Any run of letters counts, whatever the slug's
 * length. Only names we already know are set aside: the font packages in package.json and the released
 * sites' own source files, so Special Gothic and a "specialty.svg" aren't taken for "spe". A known name
 * that has the slug as a word of its own still counts.
 */
export function slugInPath(slug, file, knownNames = []) {
  const known = knownNames.filter((name) => name.includes(slug) && !wholeWord(slug, name));
  return known.reduce((left, name) => left.replaceAll(name, ""), file).includes(slug);
}

/** "special-gothic" for "@fontsource-variable/special-gothic". */
export function fontNamesFrom(manifest) {
  return Object.keys(manifest.dependencies ?? {})
    .filter((name) => /^@fontsource(-variable)?\//.test(name))
    .map((name) => name.split("/")[1]);
}
