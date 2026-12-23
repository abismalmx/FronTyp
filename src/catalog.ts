import catalogJson from "./catalog.json";
import type { Catalog, CatalogFont, FontCategory } from "./types";
import { FontError } from "./types";
import { isSafeFamilyName } from "./css";

export const CATEGORIES: FontCategory[] = [
  "sans-serif",
  "serif",
  "display",
  "handwriting",
  "monospace",
];

const ID_RE = /^[a-z0-9-]+$/;
const STYLES = new Set(["normal", "italic"]);

function validateCatalog(data: unknown): Catalog {
  if (typeof data !== "object" || data === null) throw new FontError("catalog-invalid");
  const catalog = data as Record<string, unknown>;
  if (typeof catalog.version !== "number") throw new FontError("catalog-invalid");
  if (typeof catalog.generatedAt !== "string") throw new FontError("catalog-invalid");
  if (!Array.isArray(catalog.fonts) || catalog.fonts.length === 0) {
    throw new FontError("catalog-invalid");
  }
  const fonts: CatalogFont[] = [];
  const ids = new Set<string>();
  for (const entry of catalog.fonts) {
    if (typeof entry !== "object" || entry === null) throw new FontError("catalog-invalid");
    const font = entry as Record<string, unknown>;
    if (typeof font.id !== "string" || !ID_RE.test(font.id) || ids.has(font.id)) {
      throw new FontError("catalog-invalid", String(font.id));
    }
    if (typeof font.family !== "string" || !isSafeFamilyName(font.family)) {
      throw new FontError("catalog-invalid", font.id);
    }
    if (!CATEGORIES.includes(font.category as FontCategory)) {
      throw new FontError("catalog-invalid", font.id);
    }
    if (!Array.isArray(font.subsets) || font.subsets.some((s: unknown) => typeof s !== "string")) {
      throw new FontError("catalog-invalid", font.id);
    }
    const subsets = font.subsets as string[];
    if (!subsets.includes("latin") && !subsets.includes("latin-ext")) {
      throw new FontError("catalog-invalid", font.id);
    }
    if (!Array.isArray(font.weights) || font.weights.length === 0 || font.weights.some((w: unknown) => typeof w !== "number")) {
      throw new FontError("catalog-invalid", font.id);
    }
    if (!Array.isArray(font.styles) || font.styles.length === 0 || font.styles.some((s: unknown) => typeof s !== "string" || !STYLES.has(s))) {
      throw new FontError("catalog-invalid", font.id);
    }
    if (typeof font.variable !== "boolean") throw new FontError("catalog-invalid", font.id);
    if (typeof font.license !== "string") throw new FontError("catalog-invalid", font.id);
    if (typeof font.defSubset !== "string") throw new FontError("catalog-invalid", font.id);
    ids.add(font.id);
    fonts.push({
      id: font.id,
      family: font.family,
      category: font.category as FontCategory,
      subsets,
      weights: font.weights as number[],
      styles: font.styles as CatalogFont["styles"],
      variable: font.variable,
      license: font.license,
      defSubset: font.defSubset,
      lastModified: typeof font.lastModified === "string" ? font.lastModified : undefined,
    });
  }
  return { version: catalog.version, generatedAt: catalog.generatedAt, fonts };
}

export class CatalogService {
  readonly generatedAt: string;
  readonly fonts: CatalogFont[];
  private byId = new Map<string, CatalogFont>();
  private byFamily = new Map<string, CatalogFont>();

  constructor(data: unknown = catalogJson) {
    const catalog = validateCatalog(data);
    this.generatedAt = catalog.generatedAt;
    this.fonts = catalog.fonts;
    for (const font of this.fonts) {
      this.byId.set(font.id, font);
      this.byFamily.set(font.family.toLowerCase(), font);
    }
  }

  get size(): number {
    return this.fonts.length;
  }

  search(query: string, category?: string): CatalogFont[] {
    const q = query.trim().toLowerCase();
    return this.fonts.filter((font) => {
      if (category && category !== "all" && font.category !== category) return false;
      if (q && !font.family.toLowerCase().includes(q)) return false;
      return true;
    });
  }

  get(id: string): CatalogFont | undefined {
    return this.byId.get(id);
  }

  findByFamily(family: string): CatalogFont | undefined {
    return this.byFamily.get(family.toLowerCase());
  }
}
