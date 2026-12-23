import esbuild from "esbuild";
import process from "process";
import fs from "fs";
import path from "path";

const prod = process.argv[2] === "production";
const outDir = "dist";
const assets = ["manifest.json", "versions.json", "styles.css"];

function copyAssets() {
  fs.mkdirSync(outDir, { recursive: true });
  for (const asset of assets) {
    fs.copyFileSync(asset, path.join(outDir, asset));
  }
}

const context = await esbuild.context({
  entryPoints: ["src/main.ts"],
  bundle: true,
  external: ["obsidian", "electron"],
  format: "cjs",
  platform: "browser",
  loader: { ".png": "dataurl" },
  target: "es2020",
  logLevel: "info",
  sourcemap: prod ? false : "inline",
  treeShaking: true,
  outfile: path.join(outDir, "main.js"),
  minify: prod,
  plugins: [
    {
      name: "copy-assets",
      setup(build) {
        build.onEnd(copyAssets);
      },
    },
  ],
});

if (prod) {
  await context.rebuild();
  await context.dispose();
} else {
  await context.watch();
}
