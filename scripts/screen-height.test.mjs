import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import postcss from "postcss";

// Only these controls follow the visible viewport. Match individual declarations
// and Tailwind utilities so another rule in the same file can't slip through.
const live = new Map([
  // The inquiry dialog and its message box must fit above the keyboard.
  ["kit/kit.css", [".kit-panel max-height: 92dvh", ".kit-field textarea max-height: 40vh"]],
  // Menu backdrop and scrollable menu.
  ["sites/american-bakery/theme.css", ["& .ab-scrim height: 100vh"]],
  ["sites/pdc-wholesale/theme.css", [".menu max-height: 100dvh"]],
  // Growing search fields need a limit while the keyboard is open.
  ["sites/archway/theme.css", ["textarea max-height: 34vh"]],
  ["sites/idi/theme.css", ['[data-site="idi"] :is(.bake, .find) textarea max-height: 34svh']],
  ["sites/pacific-produce/theme.css", ["& .search-box max-height: 40svh"]],
  ["sites/pepsi-guam/theme.css", [".pg-search textarea[data-open] max-height: max(164px, round(down, 55svh, 24px) + 20px)"]],
  ["sites/spe/theme.css", ["& textarea max-height: 40vh"]],
  ["sites/triple-j-five-star/theme.css", [".fs-find textarea max-height: 30vh"]],
  // Distributor navigation and request sheets scroll independently of the page.
  ["templates/distributor/frames/TopBarFrame.tsx", ["max-h-[calc(100dvh-var(--hdr))]"]],
  ["templates/distributor/frames/DockFrame.tsx", ["h-[100dvh]", "lg:max-h-[min(78dvh,760px)]", "max-h-[92dvh]", "lg:max-h-[calc(100dvh-8rem)]"]],
  ["templates/distributor/components/PriceRequestSheet.tsx", ["max-h-[90dvh]"]],
  ["templates/distributor/components/SheetRequestSheet.tsx", ["max-h-[90dvh]"]],
]);

const unit = /\d[lsd]?vh\b/i;
const query = /\b(?:min-|max-)?(?:height|aspect-ratio|orientation)\b/i;

test("page layout uses the opening screen height", () => {
  const failures = [];
  for (const file of globSync("**/*.{css,ts,tsx,js,jsx}", { cwd: "src" })) {
    const source = readFileSync(`src/${file}`, "utf8");
    const allow = live.get(file) ?? [];
    const fail = (line, code) => failures.push(`${file}:${line}  ${code}`);
    if (file.endsWith(".css")) {
      const css = postcss.parse(source);
      css.walkAtRules("media", (rule) => {
        // Only the active search strip makes room for the on-screen keyboard.
        if (file === "sites/pacific-produce/theme.css" && rule.nodes.every((node) =>
          node.type === "rule" && ['[data-site="pacific-produce"].is-searching', '[data-site="pacific-produce"].is-searching .list-top'].includes(node.selector)
        )) return;
        if (query.test(rule.params)) fail(rule.source.start.line, rule.params);
      });
      css.walkDecls((decl) => {
        if (!unit.test(decl.value)) return;
        if (file === "index.css" && decl.prop === "--screen-h" && decl.value === "100svh") return;
        const rule = `${decl.parent.selector} ${decl.prop}: ${decl.value}`;
        if (!allow.includes(rule)) fail(decl.source.start.line, rule);
      });
    } else {
      source.split("\n").forEach((line, i) => {
        for (const token of line.split(/[\s"'`]+/)) {
          if ((unit.test(token) || /\b(?:h|size)-(?:screen|[lsd]vh)\b/.test(token)) && !allow.includes(token)) fail(i + 1, token);
        }
      });
    }
  }
  assert.deepEqual(failures, []);
});

function screen(touch, width, height) {
  const root = {
    clientWidth: width,
    dataset: {},
    style: { setProperty(name, value) { this[name] = value; } },
    toggleAttribute(name, value) { this[name] = value; },
  };
  const context = {
    navigator: { maxTouchPoints: 0 },
    document: {
      documentElement: root,
      addEventListener(event, fn) { this[event] = fn; },
    },
    innerWidth: width,
    innerHeight: height,
    matchMedia: (query) => ({ matches: query === "(pointer: coarse)" ? touch : context.innerHeight <= 31 * 16 }),
    addEventListener: (event, fn) => { context[event] = fn; },
  };
  const script = readFileSync("index.html", "utf8").match(/<script id="screen-height">([\s\S]*?)<\/script>/);
  vm.runInNewContext(script[1], context);
  return {
    root,
    resize(w, h, event = "resize", visibleWidth = w) {
      root.clientWidth = w;
      context.innerWidth = visibleWidth;
      context.innerHeight = h;
      if (event === "visibilitychange") context.document.visibilitychange();
      else context[event]();
    },
  };
}

test("touch keeps the opening layout in either direction until rotation", () => {
  for (const [lo, hi] of [[664, 745], [860, 768]]) {
    const { root, resize } = screen(true, 440, lo);
    assert.equal(root.style["--screen-h"], lo + "px");
    const before = JSON.stringify(root);
    resize(440, hi);
    assert.equal(JSON.stringify(root), before);
    resize(956, 440);
    assert.equal(root.style["--screen-h"], "440px");
    assert.equal(root.dataset.shape, "landscape");
    resize(440, lo);
    assert.equal(JSON.stringify(root), before);
  }
});

test("pinch zoom keeps the layout width and its breakpoints", () => {
  const { root, resize } = screen(true, 440, 768);
  const before = JSON.stringify(root);
  resize(440, 385, "resize", 220);
  resize(440, 430, "resize", 220);
  assert.equal(JSON.stringify(root), before);
  resize(956, 440, "resize", 478);
  assert.ok(root.dataset.minW.split(" ").includes("900"));
  assert.equal(root.style["--screen-h"], "440px");
});

test("a hidden page waits for a usable viewport and remeasures on Back after rotation", () => {
  for (const event of ["resize", "pageshow", "visibilitychange"]) {
    for (const [w, h] of [[0, 768], [440, 0], [440, 199]]) {
      const { root, resize } = screen(true, w, h);
      assert.equal(root.style["--screen-h"], undefined);
      assert.deepEqual(root.dataset, {});
      resize(440, 768, event);
      assert.equal(root.style["--screen-h"], "768px");
      resize(956, 0, "visibilitychange");
      assert.equal(root.style["--screen-h"], "768px");
      resize(956, 440, "pageshow");
      assert.equal(root.dataset.shape, "landscape");
      assert.equal(root.style["--screen-h"], "440px");
      resize(956, 380, "pageshow");
      assert.equal(root.style["--screen-h"], "440px");
    }
  }
});

test("desktop height changes still update layout and every CSS breakpoint is registered", () => {
  const { root, resize } = screen(false, 1280, 800);
  resize(1280, 700);
  assert.equal(root.style["--screen-h"], "700px");
  assert.ok(root.dataset.maxH.split(" ").includes("740"));
  for (const file of globSync("src/**/*.css")) {
    const css = readFileSync(file, "utf8");
    for (const [, bound, dimension, value] of css.matchAll(/data-(min|max)-(w|h)~="(\d+)"/g)) {
      const key = bound + dimension.toUpperCase();
      resize(+value, +value);
      assert.ok(root.dataset[key].split(" ").includes(value), `${file}: missing ${key} ${value}`);
    }
  }
});
