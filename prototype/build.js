const fs = require("node:fs");
const read = (p) => fs.readFileSync(p, "utf8").replace(/ +$/gm, "");
const modules = "node_modules/";
const fonts = ["dm-sans"];
const face = fonts
  .map(
    (f, i) =>
      "@font-face{font-family:" +
      ["DM"][i] +
      ";font-weight:100 900;src:url(data:font/woff2;base64," +
      fs
        .readFileSync(
          modules +
            "@fontsource-variable/" +
            f +
            "/files/" +
            f +
            "-latin-wght-normal.woff2",
        )
        .toString("base64") +
      ")}",
  )
  .join("");
const credits = [
  "lucide-static",
  ...fonts.map((f) => "@fontsource-variable/" + f),
]
  .map((m) => read(modules + m + "/LICENSE"))
  .join("\n");
const symbols = read("icons.txt")
  .trim()
  .split(/\s+/)
  .map(
    (name) =>
      '<symbol id="i-' +
      name +
      '" viewBox="0 0 24 24">' +
      read(modules + "lucide-static/icons/" + name + ".svg")
        .split(/<svg[^>]*>/)[1]
        .split("</svg>")[0] +
      "</symbol>",
  )
  .join("");
const design = require("./compile");
const sharp = require("sharp");
async function bundle() {
  const art = await Promise.all(
    ["runner", "botanical"].map(async (asset) => {
      const image = await sharp("../mobile/art/" + asset + ".png")
        .webp({ quality: 88 })
        .toBuffer();
      return (
        "--" +
        asset +
        ":url(data:image/webp;base64," +
        image.toString("base64") +
        ");"
      );
    }),
  );
  const vars =
    ":root{" +
    art.join("") +
    Object.entries({ ...design.colors, ...design.geometry })
      .map(
        ([k, v]) =>
          "--" + k + ":" + v + (typeof v === "number" ? "px" : "") + ";",
      )
      .join("") +
    "}";
  fs.mkdirSync("public", { recursive: true });
  fs.writeFileSync(
    "public/index.html",
    read("page.html")
      .replace("/*CSS*/", () => face + vars + read("style.css"))
      .replace("<!--ICONS-->", () => symbols)
      .replace(
        "/*SCRIPT*/",
        () => "const design=" + JSON.stringify(design) + ";" + read("app.js"),
      )
      .replace(
        "<!--CREDITS-->",
        () => '<script type="text/plain">' + credits + "</script>",
      ),
  );
}
bundle();
