import * as esbuild from "esbuild-wasm";
import crypto from "node:crypto";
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

const jsPath = path.join(DIST_ASSETS, "app.js");
const cssPath = path.join(DIST_ASSETS, "app.css");

// Mirror built assets to ./assets so branch-based GitHub Pages (main / root) also works
fs.copyFileSync(jsPath, path.join(ROOT_ASSETS, "app.js"));
fs.copyFileSync(cssPath, path.join(ROOT_ASSETS, "app.css"));

// Compute content-derived cache-busting hash
const hash = crypto
  .createHash("sha256")
  .update(fs.readFileSync(jsPath))
  .update(fs.readFileSync(cssPath))
  .digest("hex")
  .slice(0, 8);

const templatePath = fs.existsSync("src/index.html") ? "src/index.html" : "index.html";
const rawHtml = fs.readFileSync(templatePath, "utf8");
const prodHtml = rawHtml.replace(
  '<script type="module" src="/src/main.jsx"></script>',
  `<link rel="stylesheet" href="./assets/app.css?v=${hash}">\n  <script type="module" src="./assets/app.js?v=${hash}"></script>`
);

fs.writeFileSync(path.join(DIST, "index.html"), prodHtml, "utf8");
fs.writeFileSync(path.resolve("index.html"), prodHtml, "utf8");
fs.writeFileSync(path.join(DIST, ".nojekyll"), "", "utf8");
fs.writeFileSync(path.resolve(".nojekyll"), "", "utf8");

console.log(`Built CYBERSEVA React bundle into dist/ and root ./assets/ (v=${hash})`);
