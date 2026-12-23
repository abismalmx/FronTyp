import type { TFile } from "obsidian";
import { FontError } from "./types";
import { isSafeFamilyName } from "./css";

export const FRONTMATTER_KEY = "frontyp-font";

export interface NoteFontDeps {
  metadataCache: {
    getFileCache(file: TFile): { frontmatter?: Record<string, unknown> } | null;
  };
  fileManager: {
    processFrontMatter(file: TFile, fn: (frontmatter: Record<string, unknown>) => void): Promise<void>;
  };
  getMarkdownFiles(): TFile[];
}

export class NoteFontService {
  private deps: NoteFontDeps;

  constructor(deps: NoteFontDeps) {
    this.deps = deps;
  }

  getFamily(file: TFile): string | null {
    const cache = this.deps.metadataCache.getFileCache(file);
    const value = cache?.frontmatter?.[FRONTMATTER_KEY];
    if (typeof value !== "string") return null;
    const trimmed = value.trim();
    if (!isSafeFamilyName(trimmed)) return null;
    return trimmed;
  }

  async setFamily(file: TFile, family: string): Promise<void> {
    if (!isSafeFamilyName(family)) throw new FontError("invalid-family", family);
    try {
      await this.deps.fileManager.processFrontMatter(file, (frontmatter) => {
        frontmatter[FRONTMATTER_KEY] = family;
      });
    } catch {
      throw new FontError("frontmatter-failed", file.path);
    }
  }

  async clearFamily(file: TFile): Promise<void> {
    try {
      await this.deps.fileManager.processFrontMatter(file, (frontmatter) => {
        delete frontmatter[FRONTMATTER_KEY];
      });
    } catch {
      throw new FontError("frontmatter-failed", file.path);
    }
  }

  getReferencingFiles(family: string): TFile[] {
    return this.deps.getMarkdownFiles().filter((file) => this.getFamily(file) === family);
  }

  countReferences(family: string): number {
    return this.getReferencingFiles(family).length;
  }

  async clearReferences(family: string): Promise<number> {
    const files = this.getReferencingFiles(family);
    let cleared = 0;
    for (const file of files) {
      await this.clearFamily(file);
      cleared++;
    }
    return cleared;
  }

  getAllReferencingFiles(): TFile[] {
    return this.deps.getMarkdownFiles().filter((file) => this.getFamily(file) !== null);
  }

  async clearAllReferences(): Promise<number> {
    const files = this.getAllReferencingFiles();
    let cleared = 0;
    for (const file of files) {
      await this.clearFamily(file);
      cleared++;
    }
    return cleared;
  }
}
