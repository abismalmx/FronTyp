import { arrayBufferToBase64 } from "obsidian";
import type { CatalogFont, FontStyle, ParsedFace, PluginContext } from "./types";
import { cssQuote } from "./css";

export interface PreviewFace {
  family: string;
  style: FontStyle;
  owned: boolean;
}

export interface PreviewRequest {
  style: FontStyle;
  weight: number;
}

interface Entry {
  promise: Promise<PreviewFace | null>;
  result: PreviewFace | null;
}

let instanceCounter = 0;
const MAX_CONCURRENT = 3;

export function pickPreviewRequest(font: CatalogFont): PreviewRequest | null {
  if (font.styles.length === 0 || font.weights.length === 0) return null;
  const style: FontStyle = font.styles.includes("normal") ? "normal" : font.styles[0];
  const weight = font.weights.includes(400) ? 400 : font.weights[0];
  return { style, weight };
}

export function pickPreviewFace(faces: ParsedFace[]): ParsedFace | null {
  return (
    faces.find((face) => face.subset === "latin") ??
    faces.find((face) => face.subset === "latin-ext") ??
    faces[0] ??
    null
  );
}

export class FontPreviewService {
  private ctx: PluginContext;
  private doc: Document;
  private instance = ++instanceCounter;
  private entries = new Map<string, Entry>();
  private faces = new Map<string, FontFace[]>();
  private active = 0;
  private waiters: Array<() => void> = [];
  private generation = 0;
  private destroyed = false;

  constructor(ctx: PluginContext, doc: Document) {
    this.ctx = ctx;
    this.doc = doc;
  }

  peek(font: CatalogFont): PreviewFace | null {
    const real = this.realPreview(font);
    if (real) return real;
    return this.entries.get(font.id)?.result ?? null;
  }

  ensure(font: CatalogFont): Promise<PreviewFace | null> {
    const real = this.realPreview(font);
    if (real) return Promise.resolve(real);
    const existing = this.entries.get(font.id);
    if (existing) return existing.promise;
    const entry: Entry = { result: null, promise: Promise.resolve(null) };
    entry.promise = this.load(font)
      .then((result) => {
        entry.result = result;
        if (!result) this.entries.delete(font.id);
        return result;
      })
      .catch(() => {
        this.entries.delete(font.id);
        return null;
      });
    this.entries.set(font.id, entry);
    return entry.promise;
  }

  clear(): void {
    this.destroyed = true;
    this.generation++;
    for (const [id, faces] of this.faces) {
      for (const face of faces) {
        try {
          this.doc.fonts.delete(face);
        } catch {
          // The window can disappear before its FontFaceSet is cleaned up.
        }
      }
      this.faces.delete(id);
    }
    this.entries.clear();
  }

  private realPreview(font: CatalogFont): PreviewFace | null {
    const record = this.ctx.cache.get(font.id);
    if (!record) return null;
    try {
      if (!this.doc.fonts.check(`12px ${cssQuote(record.family)}`)) return null;
    } catch {
      return null;
    }
    const style: FontStyle = record.faces.some((face) => face.style === "normal")
      ? "normal"
      : "italic";
    return { family: record.family, style, owned: false };
  }

  private async load(font: CatalogFont): Promise<PreviewFace | null> {
    if (this.destroyed) return null;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return null;
    const request = pickPreviewRequest(font);
    if (!request) return null;
    const generation = this.generation;
    await this.acquire();
    try {
      if (this.destroyed || generation !== this.generation) return null;
      const parsed = await this.ctx.google.fetchAndParse(font, {
        normal: request.style === "normal" ? [request.weight] : [],
        italic: request.style === "italic" ? [request.weight] : [],
      });
      const face = pickPreviewFace(parsed.faces);
      if (!face) return null;
      const binary = await this.ctx.google.downloadBinary(face.url);
      if (this.destroyed || generation !== this.generation) return null;
      const family = `FronTypPreview_${font.id.replace(/-/g, "_")}_${this.instance}`;
      const preview = new FontFace(
        family,
        `url(data:font/woff2;base64,${arrayBufferToBase64(binary)}) format("woff2")`,
        {
          style: face.style,
          weight: face.weight,
          unicodeRange: face.unicodeRange,
          display: "swap",
        }
      );
      await preview.load();
      if (this.destroyed || generation !== this.generation) return null;
      this.doc.fonts.add(preview);
      const list = this.faces.get(font.id) ?? [];
      list.push(preview);
      this.faces.set(font.id, list);
      return { family, style: face.style, owned: true };
    } catch {
      return null;
    } finally {
      this.release();
    }
  }

  private async acquire(): Promise<void> {
    if (this.active < MAX_CONCURRENT) {
      this.active++;
      return;
    }
    await new Promise<void>((resolve) => this.waiters.push(resolve));
    this.active++;
  }

  private release(): void {
    this.active--;
    const next = this.waiters.shift();
    if (next) next();
  }
}