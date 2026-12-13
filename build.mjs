import * as esbuild from "esbuild-wasm";
import fs from "node:fs";
import path from "node:path";

const DIST = path.resolve("dist");
const DIST_ASSETS = path.join(DIST, "assets");
const ROOT_ASSETS = path.resolve("assets");

fs.mkdirSync(DIST_ASSETS, { recursive: true });
fs.mkdirSync(ROOT_ASSETS, { recursive: true });

await esbuild.build({
  entryPoints: ["src/main.jsx"],
  bundle: true,
  minify: true,
  sourcemap: false,
  format: "esm",
  jsx: "automatic",
  target: ["es2020"],
  outdir: DIST_ASSETS,
  entryNames: "app",
  loader: { ".js": "jsx", ".jsx": "jsx", ".css": "css" }
});

// Mirror built assets to ./assets so branch-based GitHub Pages (main / root) also works
fs.copyFileSync(path.join(DIST_ASSETS, "app.js"), path.join(ROOT_ASSETS, "app.js"));
fs.copyFileSync(path.join(DIST_ASSETS, "app.css"), path.join(ROOT_ASSETS, "app.css"));

const templatePath = fs.existsSync("src/index.html") ? "src/index.html" : "index.html";
const rawHtml = fs.readFileSync(templatePath, "utf8");
const prodHtml = rawHtml.replace(
  '<script type="module" src="/src/main.jsx"></script>',
  '<link rel="stylesheet" href="./assets/app.css">\n  <script type="module" src="./assets/app.js"></script>'
);

fs.writeFileSync(path.join(DIST, "index.html"), prodHtml, "utf8");
fs.writeFileSync(path.resolve("index.html"), prodHtml, "utf8");
fs.writeFileSync(path.join(DIST, ".nojekyll"), "", "utf8");
fs.writeFileSync(path.resolve(".nojekyll"), "", "utf8");

console.log("Built CYBERSEVA React bundle into dist/ and root ./assets/");
