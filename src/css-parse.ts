export interface RawFace {
  family: string;
  style: string;
  weight: string;
  subset: string;
  unicodeRange?: string;
  url: string;
}

const FACE_BLOCK_RE = /(?:\/\*\s*([a-zA-Z0-9-]+)\s*\*\/\s*)?@font-face\s*\{([^}]*)\}/g;
const WEIGHT_RE = /^\d{3}(?:\s+\d{3})?$/;

function declaration(body: string, prop: string): string | null {
  const re = new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`, "i");
  const match = re.exec(body);
  return match ? match[1].trim() : null;
}

function unquote(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length >= 2) {
    const first = trimmed[0];
    const last = trimmed[trimmed.length - 1];
    if ((first === "'" && last === "'") || (first === '"' && last === '"')) {
      return trimmed.slice(1, -1);
    }
  }
  return trimmed;
}

export function isAllowedFontUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname === "fonts.gstatic.com" &&
      parsed.pathname.endsWith(".woff2")
    );
  } catch {
    return false;
  }
}

function woff2Url(src: string | null): string | null {
  if (!src) return null;
  const re = /url\(\s*(['"]?)(https:\/\/[^'")\s]+)\1\s*\)/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(src)) !== null) {
    if (isAllowedFontUrl(match[2])) return match[2];
  }
  return null;
}

export function parseFontFaces(css: string): RawFace[] {
  const normalized = css.replace(/\r\n?/g, "\n");
  const faces: RawFace[] = [];
  const seen = new Set<string>();
  FACE_BLOCK_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = FACE_BLOCK_RE.exec(normalized)) !== null) {
    const subset = match[1] ?? "";
    const body = match[2];
    const familyRaw = declaration(body, "font-family");
    const url = woff2Url(declaration(body, "src"));
    if (!familyRaw || !url) continue;
    const family = unquote(familyRaw);
    if (family.length === 0) continue;
    const style = declaration(body, "font-style") ?? "normal";
    if (style !== "normal" && style !== "italic") continue;
    const weight = declaration(body, "font-weight") ?? "400";
    if (!WEIGHT_RE.test(weight)) continue;
    if (seen.has(url)) continue;
    seen.add(url);
    faces.push({
      family,
      style,
      weight,
      subset,
      unicodeRange: declaration(body, "unicode-range") ?? undefined,
      url,
    });
  }
  return faces;
}

export function selectSubsetFaces(faces: RawFace[], defSubset: string): RawFace[] {
  const latin = faces.filter((face) => face.subset === "latin" || face.subset === "latin-ext");
  if (latin.length > 0) return latin;
  if (defSubset) {
    const fallback = faces.filter((face) => face.subset === defSubset);
    if (fallback.length > 0) return fallback;
  }
  return [];
}
