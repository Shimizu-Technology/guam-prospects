import postcss from "postcss";

// @screen-layout uses the same conditions twice. On screen they match the
// snapshot in index.html. In print the browser evaluates them on the paper.
function attribute(condition) {
  if (condition === "(min-aspect-ratio: 1)") return "[data-wide-screen]";
  if (condition === "(max-height: 31em)") return "[data-short-screen]";
  const shape = condition.match(/^\(orientation: (landscape|portrait)\)$/);
  if (shape) return `[data-shape="${shape[1]}"]`;
  const size = condition.match(/^\((min|max)-(width|height): (\d+)px\)$/);
  if (!size) throw new Error(`Unsupported @screen-layout condition: ${condition}`);
  const [, bound, dimension, value] = size;
  return `[data-${bound}-${dimension[0]}~="${value}"]`;
}

const screenLayout = {
  postcssPlugin: "screen-layout",
  AtRule: {
    "screen-layout"(rule) {
      const choices = postcss.list.comma(rule.params);
      const selectors = choices.map((choice) => choice.split(/\s+and\s+/).map(attribute).join(""));
      const nested = rule.parent.type === "rule";
      const screen = postcss.atRule({ name: "media", params: "screen" });
      const match = postcss.rule({ selector: `:where(${selectors.join(", ")})${nested ? " &" : ""}` });
      const print = rule.clone({ name: "media", params: choices.map((choice) => `print and ${choice}`).join(", ") });
      match.append(rule.nodes);
      screen.append(match);
      rule.replaceWith(screen, print);
    },
  },
};

export default { plugins: [screenLayout] };
