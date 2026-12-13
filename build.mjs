import * as esbuild from "esbuild-wasm";
import fs from "node:fs";
import path from "node:path";

const DIST = path.resolve("dist");
const ASSETS = path.join(DIST, "assets");
fs.mkdirSync(ASSETS, { recursive: true });

await esbuild.build({
  entryPoints: ["src/main.jsx"],
  bundle: true,
  minify: true,
  sourcemap: false,
  format: "esm",
  jsx: "automatic",
  target: ["es2020"],
  outdir: ASSETS,
  entryNames: "app",
  loader: { ".js": "jsx", ".jsx": "jsx", ".css": "css" }
});

const rawHtml = fs.readFileSync("index.html", "utf8");
const prodHtml = rawHtml
  .replace(
    '<script type="module" src="/src/main.jsx"></script>',
    '<link rel="stylesheet" href="./assets/app.css">\n  <script type="module" src="./assets/app.js"></script>'
  );

fs.writeFileSync(path.join(DIST, "index.html"), prodHtml, "utf8");
console.log("Built CYBERSEVA React bundle into dist/");
