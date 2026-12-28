type Search = typeof import("./find");

let loaded: Search | undefined;
/** The search, once it's here. */
export const searching = () => loaded;
/** The search and its word lists come after the page. Asked for again after a failure, it tries again. */
export const loadSearch = () => import("./find").then((found) => (loaded = found));
