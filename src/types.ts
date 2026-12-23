import type { App, TFile } from "obsidian";
import type { CatalogService } from "./catalog";
import type { CacheService } from "./cache";
import type { FontLoader } from "./font-loader";
import type { FontApplier } from "./apply";
import type { NoteFontService } from "./notes";
import type { GoogleFontsService } from "./google-fonts";

export type FontCategory = "sans-serif" | "serif" | "display" | "handwriting" | "monospace";
export type FontStyle = "normal" | "italic";
export type Role = "text" | "interface";
export type LanguagePreference = "auto" | "en" | "es";

export interface CatalogFont {
  id: string;
  family: string;
  category: FontCategory;
  subsets: string[];
  weights: number[];
  styles: FontStyle[];
  variable: boolean;
  license: string;
  defSubset: string;
  lastModified?: string;
}

export interface Catalog {
  version: number;
  generatedAt: string;
  fonts: CatalogFont[];
}

export interface FontFaceData {
  file: string;
  subset: string;
  style: FontStyle;
  weight: string;
  unicodeRange?: string;
}

export interface FontRecord {
  version: 1;
  id: string;
  family: string;
  category: string;
  license: string;
  sourceUrl: string;
  downloadedAt: string;
  faces: FontFaceData[];
}

export interface FronTypSettings {
  version: 1;
  textFontId: string | null;
  interfaceFontId: string | null;
  noteFontSize: number | null;
  language: LanguagePreference;
}

export const DEFAULT_SETTINGS: FronTypSettings = {
  version: 1,
  textFontId: null,
  interfaceFontId: null,
  noteFontSize: null,
  language: "auto",
};

export const MIN_NOTE_FONT_SIZE = 8;
export const MAX_NOTE_FONT_SIZE = 48;

export function validateNoteFontSize(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) &&
    value >= MIN_NOTE_FONT_SIZE && value <= MAX_NOTE_FONT_SIZE
    ? Math.round(value)
    : null;
}

export function validateLanguage(value: unknown): LanguagePreference {
  return value === "en" || value === "es" || value === "auto" ? value : "auto";
}

export interface WeightSelection {
  normal: number[];
  italic: number[];
}

export interface ParsedFace {
  family: string;
  style: FontStyle;
  weight: string;
  subset: string;
  unicodeRange?: string;
  url: string;
}

export interface ParsedFont {
  faces: ParsedFace[];
  sourceUrls: string[];
  failedUrls: string[];
}

export interface FileStats {
  type: "file" | "folder";
  size: number;
  ctime: number;
  mtime: number;
}

export interface AdapterLike {
  exists(path: string): Promise<boolean>;
  mkdir(path: string): Promise<void>;
  read(path: string): Promise<string>;
  write(path: string, data: string): Promise<void>;
  readBinary(path: string): Promise<ArrayBuffer>;
  writeBinary(path: string, data: ArrayBuffer): Promise<void>;
  remove(path: string): Promise<void>;
  rename(oldPath: string, newPath: string): Promise<void>;
  rmdir(path: string, recursive: boolean): Promise<void>;
  stat(path: string): Promise<FileStats | null>;
  list(path: string): Promise<{ files: string[]; folders: string[] }>;
}

export interface RequestFn {
  (params: {
    url: string;
    method?: string;
    headers?: Record<string, string>;
    throw?: boolean;
  }): Promise<{
    status: number;
    headers: Record<string, string>;
    arrayBuffer: ArrayBuffer;
    text: string;
  }>;
}

export type FontErrorCode =
  | "network"
  | "no-weights"
  | "invalid-css"
  | "incompatible-subset"
  | "invalid-url"
  | "invalid-file"
  | "file-too-large"
  | "write-failed"
  | "cancelled"
  | "busy"
  | "load-failed"
  | "invalid-family"
  | "invalid-record"
  | "frontmatter-failed"
  | "catalog-invalid";

export class FontError extends Error {
  readonly code: FontErrorCode;
  readonly detail?: string;

  constructor(code: FontErrorCode, detail?: string) {
    super(detail ? `${code}: ${detail}` : code);
    this.name = "FontError";
    this.code = code;
    this.detail = detail;
  }
}

export type DownloadTarget =
  | { kind: "role"; role: Role }
  | { kind: "note"; file: TFile }
  | { kind: "cache" };

export interface PluginContext {
  app: App;
  catalog: CatalogService | null;
  cache: CacheService;
  loader: FontLoader;
  applier: FontApplier;
  notes: NoteFontService;
  google: GoogleFontsService;
  settings: FronTypSettings;
  saveSettings(): Promise<void>;
  refreshSettings(): void;
  setLanguage(language: LanguagePreference): Promise<void>;
  isDownloading(): boolean;
  startDownload(font: CatalogFont, selection: WeightSelection, target: DownloadTarget): void;
  applyRole(role: Role, id: string | null, silent?: boolean): Promise<void>;
  resetRole(role: Role): Promise<void>;
  setNoteFontSize(size: number | null): Promise<void>;
  deleteFont(id: string, cleanReferences: boolean): Promise<void>;
  clearCache(cleanReferences: boolean): Promise<void>;
  resetAll(cleanReferences: boolean): Promise<void>;
  assignNoteFont(file: TFile, family: string): Promise<void>;
  removeNoteFont(file: TFile): Promise<void>;
  notifyError(error: unknown): void;
}
