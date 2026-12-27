const { createParser } = require("@openuidev/lang-core");
const fs = require("node:fs");
const component = (keys, type) => ({
  type: "object",
  properties: Object.fromEntries(
    keys
      .split(" ")
      .map((key) => [
        key,
        type === "array"
          ? { type, items: { type: "string" } }
          : type
            ? { type }
            : {},
      ]),
  ),
});
const parser = createParser(
  {
    $defs: {
      WellnessShell: component("colors geometry tabs stats"),
      Palette: component(
        "paper surface ink green dock peach mint orange lilac muted",
        "string",
      ),
      Shape: component("panel control gutter touch", "number"),
      Navigation: component("labels icons", "array"),
      Summary: component("items", "array"),
    },
  },
  "WellnessShell",
);
const { root, meta } = parser.parse(fs.readFileSync("kinwell.openui", "utf8"));
if (meta.errors.length || meta.incomplete || meta.unresolved.length)
  throw Error(JSON.stringify(meta));
const layout = Object.fromEntries(
  Object.entries(root.props).map(([key, node]) => [key, node.props]),
);
if (
  layout.tabs.labels.length !== layout.tabs.icons.length ||
  !Object.values(layout.colors).every((c) => /^#[0-9A-F]{6}$/.test(c))
)
  throw Error("Invalid design system");
fs.writeFileSync(
  "../mobile/design.json",
  JSON.stringify(layout, null, 2) + "\n",
);
module.exports = layout;
