import fs from "fs";
import path from "path";
import process from "process";

const API_URL = "https://api.fontsource.org/v1/fonts";
const OUT_PATH = path.join("src", "catalog.json");
const CATEGORIES = new Set(["sans-serif", "serif", "display", "handwriting", "monospace"]);
const STYLES = new Set(["normal", "italic"]);
const ID_RE = /^[a-z0-9-]+$/;
const MIN_ENTRIES = 1000;

function hasControlChars(value) {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code < 32 || code === 127) return true;
  }
  return false;
}

function licenseOf(entry) {
  if (typeof entry.license === "string") return entry.license;
  if (entry.license && typeof entry.license.type === "string") return entry.license.type;
  return "";
}

async function main() {
  const response = await fetch(API_URL, { headers: { Accept: "application/json" } });
  if (!response.ok) {
    console.error(`Fontsource API responded with status ${response.status}. Re-run when the service is reachable.`);
    process.exit(1);
  }
  const raw = await response.json();
  if (!Array.isArray(raw)) {
    console.error("Fontsource API returned an unexpected payload (expected an array).");
    process.exit(1);
  }

  const fonts = [];
  for (const entry of raw) {
    if (!entry || entry.type !== "google") continue;
    if (entry.category === "icons" || !CATEGORIES.has(entry.category)) continue;
    const subsets = Array.isArray(entry.subsets) ? entry.subsets.filter((s) => typeof s === "string") : [];
    if (!subsets.includes("latin") && !subsets.includes("latin-ext")) continue;
    if (typeof entry.id !== "string" || !ID_RE.test(entry.id)) continue;
    if (typeof entry.family !== "string" || entry.family.length === 0 || hasControlChars(entry.family)) continue;
    const weights = [...new Set((Array.isArray(entry.weights) ? entry.weights : []).map(Number).filter((n) => Number.isInteger(n) && n >= 100 && n <= 900))].sort((a, b) => a - b);
    const styles = [...new Set((Array.isArray(entry.styles) ? entry.styles : []).filter((s) => STYLES.has(s)))].sort();
    if (weights.length === 0 || styles.length === 0) continue;
    const font = {
      id: entry.id,
      family: entry.family,
      category: entry.category,
      subsets,
      weights,
      styles,
      variable: Boolean(entry.variable),
      license: licenseOf(entry),
      defSubset: typeof entry.defSubset === "string" && entry.defSubset.length > 0 ? entry.defSubset : "latin",
    };
    if (typeof entry.lastModified === "string") font.lastModified = entry.lastModified;
    fonts.push(font);
  }

  fonts.sort((a, b) => a.family.localeCompare(b.family, "en"));

  const ids = new Set();
  const families = new Set();
  for (const font of fonts) {
    if (ids.has(font.id)) {
      console.error(`Duplicate catalog id: ${font.id}`);
      process.exit(1);
    }
    if (families.has(font.family)) {
      console.error(`Duplicate catalog family: ${font.family}`);
      process.exit(1);
    }
    ids.add(font.id);
    families.add(font.family);
  }
  if (fonts.length < MIN_ENTRIES) {
    console.error(`Catalog validation failed: ${fonts.length} entries, expected at least ${MIN_ENTRIES}.`);
    process.exit(1);
  }

  const catalog = { version: 1, generatedAt: new Date().toISOString(), fonts };
  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(catalog));
  console.log(`Wrote ${fonts.length} fonts to ${OUT_PATH} (${(fs.statSync(OUT_PATH).size / 1024).toFixed(0)} KB)`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
