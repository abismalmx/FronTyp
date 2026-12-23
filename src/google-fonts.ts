import { requestUrl } from "obsidian";
import type {
  CatalogFont,
  FontFaceData,
  FontRecord,
  FontStyle,
  ParsedFace,
  ParsedFont,
  RequestFn,
  WeightSelection,
} from "./types";
import { FontError } from "./types";
import type { FontErrorCode } from "./types";
import { parseFontFaces, selectSubsetFaces, isAllowedFontUrl } from "./css-parse";

export const MAX_FONT_FILE_BYTES = 5 * 1024 * 1024;
const CSS2_BASE = "https://fonts.googleapis.com/css2";
const MODERN_UA =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const FILE_RE = /^[a-z0-9._-]+$/;

export function buildCssUrl(font: CatalogFont, selection: WeightSelection): string[] {
  const familyParam = encodeURIComponent(font.family).replace(/%20/g, "+");
  const urls: string[] = [];
  for (const style of ["normal", "italic"] as const) {
    const weights = selection[style];
    if (!weights || weights.length === 0) continue;
    const sorted = [...new Set(weights)].sort((a, b) => a - b);
    const styleIndex = style === "normal" ? 0 : 1;
    const isRange = font.variable && sorted.length > 1;
    const tuples = isRange
      ? `${styleIndex},${sorted[0]}..${sorted[sorted.length - 1]}`
      : sorted.map((weight) => `${styleIndex},${weight}`).join(";");
    urls.push(`${CSS2_BASE}?family=${familyParam}:ital,wght@${tuples}&display=swap`);
  }
  return urls;
}

export function hasWoff2Signature(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 4) return false;
  const view = new Uint8Array(buffer, 0, 4);
  return view[0] === 0x77 && view[1] === 0x4f && view[2] === 0x46 && view[3] === 0x32;
}

export function weightKey(weight: string): string {
  return weight.trim().replace(/\s+/g, "_");
}

export function faceFileName(face: { subset: string; style: string; weight: string }): string {
  return `${face.subset}-${face.style}-${weightKey(face.weight)}.woff2`;
}

export class GoogleFontsService {
  private fetcher: RequestFn;

  constructor(fetcher: RequestFn = requestUrl) {
    this.fetcher = fetcher;
  }

  buildCssUrl(font: CatalogFont, selection: WeightSelection): string[] {
    return buildCssUrl(font, selection);
  }

  async fetchAndParse(font: CatalogFont, selection: WeightSelection): Promise<ParsedFont> {
    const urls = buildCssUrl(font, selection);
    if (urls.length === 0) throw new FontError("no-weights", font.family);
    const collected: ParsedFace[] = [];
    const failedUrls: string[] = [];
    let firstFailure: FontErrorCode = "invalid-css";
    for (const url of urls) {
      let css: string;
      try {
        css = await this.fetchCss(url);
      } catch {
        failedUrls.push(url);
        if (failedUrls.length === 1) firstFailure = "network";
        continue;
      }
      const parsed = parseFontFaces(css);
      if (parsed.length === 0) {
        failedUrls.push(url);
        if (failedUrls.length === 1) firstFailure = "invalid-css";
        continue;
      }
      const selected = selectSubsetFaces(parsed, font.defSubset);
      if (selected.length === 0) {
        failedUrls.push(url);
        if (failedUrls.length === 1) firstFailure = "incompatible-subset";
        continue;
      }
      for (const raw of selected) {
        collected.push({
          family: raw.family,
          style: raw.style as FontStyle,
          weight: raw.weight,
          subset: raw.subset,
          unicodeRange: raw.unicodeRange,
          url: raw.url,
        });
      }
    }
    if (collected.length === 0) {
      throw new FontError(firstFailure, font.family);
    }
    const seen = new Set<string>();
    const faces: ParsedFace[] = [];
    for (const face of collected) {
      if (seen.has(face.url)) continue;
      seen.add(face.url);
      faces.push(face);
    }
    return { faces, sourceUrls: urls, failedUrls };
  }

  private async fetchCss(url: string): Promise<string> {
    let response;
    try {
      response = await this.fetcher({ url, headers: { "User-Agent": MODERN_UA } });
    } catch {
      response = await this.fetcher({ url });
    }
    if (response.status !== 200) throw new FontError("network", `HTTP ${response.status}`);
    return response.text;
  }

  async downloadBinary(url: string): Promise<ArrayBuffer> {
    if (!isAllowedFontUrl(url)) throw new FontError("invalid-url", url);
    const response = await this.fetcher({ url });
    if (response.status !== 200) throw new FontError("network", `HTTP ${response.status}`);
    const buffer = response.arrayBuffer;
    if (buffer.byteLength > MAX_FONT_FILE_BYTES) throw new FontError("file-too-large", url);
    if (!hasWoff2Signature(buffer)) throw new FontError("invalid-file", url);
    return buffer;
  }
}

export interface DownloadHooks {
  onProgress?: (done: number, total: number) => void;
  isCancelled?: () => boolean;
}

export interface DownloadResult {
  record: FontRecord;
  binaries: Map<string, ArrayBuffer>;
  failedUrls: string[];
}

export async function downloadFont(
  service: GoogleFontsService,
  font: CatalogFont,
  selection: WeightSelection,
  existing: FontRecord | null,
  hooks: DownloadHooks = {}
): Promise<DownloadResult> {
  const parsed = await service.fetchAndParse(font, selection);
  const existingKeys = new Set(
    (existing?.faces ?? []).map((face) => `${face.subset}|${face.style}|${face.weight}`)
  );
  const urlToFile = new Map<string, string>();
  const newFaces: FontFaceData[] = [];
  for (const face of parsed.faces) {
    const key = `${face.subset}|${face.style}|${face.weight}`;
    if (existingKeys.has(key)) continue;
    const file = faceFileName(face);
    if (!FILE_RE.test(file)) throw new FontError("invalid-file", file);
    urlToFile.set(face.url, file);
    newFaces.push({
      file,
      subset: face.subset,
      style: face.style,
      weight: face.weight,
      unicodeRange: face.unicodeRange,
    });
  }
  const urls = [...urlToFile.keys()];
  const binaries = new Map<string, ArrayBuffer>();
  let done = 0;
  hooks.onProgress?.(done, urls.length);
  for (const url of urls) {
    if (hooks.isCancelled?.()) throw new FontError("cancelled", font.family);
    const buffer = await service.downloadBinary(url);
    if (hooks.isCancelled?.()) throw new FontError("cancelled", font.family);
    binaries.set(urlToFile.get(url) as string, buffer);
    done++;
    hooks.onProgress?.(done, urls.length);
  }
  if (hooks.isCancelled?.()) throw new FontError("cancelled", font.family);
  const faces = [...(existing?.faces ?? []), ...newFaces];
  if (faces.length === 0) throw new FontError("invalid-css", font.family);
  const record: FontRecord = {
    version: 1,
    id: font.id,
    family: font.family,
    category: font.category,
    license: font.license,
    sourceUrl: parsed.sourceUrls.join(" "),
    downloadedAt: new Date().toISOString(),
    faces,
  };
  return { record, binaries, failedUrls: parsed.failedUrls };
}
