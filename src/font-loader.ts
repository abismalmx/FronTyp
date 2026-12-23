import { arrayBufferToBase64 } from "obsidian";
import type { AdapterLike, FontRecord } from "./types";
import { FontError } from "./types";

export class FontLoader {
  private documents = new Map<Document, Map<string, FontFace[]>>();
  private broken = new Set<string>();
  private adapter: AdapterLike;
  private cacheRoot: string;

  constructor(adapter: AdapterLike, cacheRoot: string, defaultDocument: Document) {
    this.adapter = adapter;
    this.cacheRoot = cacheRoot;
    this.documents.set(defaultDocument, new Map());
  }

  registerDocument(doc: Document): boolean {
    if (this.documents.has(doc)) return false;
    this.documents.set(doc, new Map());
    return true;
  }

  knownDocuments(): Document[] {
    return [...this.documents.keys()];
  }

  async load(record: FontRecord): Promise<void> {
    const binaries = new Map<string, ArrayBuffer>();
    for (const face of record.faces) {
      if (!binaries.has(face.file)) {
        binaries.set(
          face.file,
          await this.adapter.readBinary(`${this.cacheRoot}/${record.id}/${face.file}`)
        );
      }
    }
    let loadedAny = false;
    for (const [doc, fonts] of this.documents) {
      if (fonts.has(record.id)) continue;
      const faces: FontFace[] = [];
      for (const face of record.faces) {
        const binary = binaries.get(face.file);
        if (!binary) continue;
        try {
          const source = `url(data:font/woff2;base64,${arrayBufferToBase64(binary)}) format("woff2")`;
          const fontFace = new FontFace(record.family, source, {
            style: face.style,
            weight: face.weight,
            unicodeRange: face.unicodeRange,
            display: "swap",
          });
          await fontFace.load();
          doc.fonts.add(fontFace);
          faces.push(fontFace);
        } catch (error) {
          console.error(`FronTyp: could not load ${record.family} ${face.style} ${face.weight}`, error);
        }
      }
      if (faces.length > 0) {
        fonts.set(record.id, faces);
        loadedAny = true;
      }
    }
    if (!loadedAny && !this.isLoaded(record.id)) {
      this.broken.add(record.id);
      throw new FontError("load-failed", record.family);
    }
    this.broken.delete(record.id);
  }

  unload(id: string): void {
    for (const [doc, fonts] of this.documents) {
      const faces = fonts.get(id);
      if (!faces) continue;
      for (const face of faces) {
        try {
          doc.fonts.delete(face);
        } catch {
          // The face may already be absent from this document.
        }
      }
      fonts.delete(id);
    }
    this.broken.delete(id);
  }

  isLoaded(id: string): boolean {
    for (const fonts of this.documents.values()) {
      const faces = fonts.get(id);
      if (faces && faces.length > 0) return true;
    }
    return false;
  }

  isBroken(id: string): boolean {
    return this.broken.has(id);
  }

  unloadAll(): void {
    const ids = new Set<string>();
    for (const fonts of this.documents.values()) {
      for (const id of fonts.keys()) ids.add(id);
    }
    for (const id of ids) this.unload(id);
  }

  async loadIntoNewDocuments(docs: Document[], records: FontRecord[]): Promise<void> {
    for (const doc of docs) {
      if (!this.registerDocument(doc)) continue;
      for (const record of records) {
        try {
          await this.load(record);
        } catch (error) {
          console.error(`FronTyp: could not load ${record.family} into a new window`, error);
        }
      }
    }
  }
}
