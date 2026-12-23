import { MarkdownView, Notice, Plugin, debounce, getLanguage } from "obsidian";
import type { Debouncer, TFile } from "obsidian";
import { CatalogService } from "./catalog";
import { CacheService } from "./cache";
import { FontLoader } from "./font-loader";
import { FontApplier, captureOriginalOverrides, applyGlobalOverride } from "./apply";
import type { OriginalOverrides } from "./apply";
import { NoteFontService } from "./notes";
import { GoogleFontsService, downloadFont } from "./google-fonts";
import { FronTypSettingTab } from "./settings";
import { DownloadProgressModal, NoteFontSuggestModal } from "./picker";
import { DEFAULT_SETTINGS, FontError, validateLanguage, validateNoteFontSize } from "./types";
import type {
  CatalogFont,
  DownloadTarget,
  FronTypSettings,
  LanguagePreference,
  PluginContext,
  Role,
  WeightSelection,
} from "./types";
import { detectLocale, dictionaries, setLocale, t } from "./i18n";
import type { TKey } from "./i18n";
import { FONT_INTERFACE_OVERRIDE, FONT_TEXT_OVERRIDE } from "./css";

const ID_RE = /^[a-z0-9-]+$/;

function validateSettings(data: unknown): FronTypSettings {
  if (typeof data !== "object" || data === null) return { ...DEFAULT_SETTINGS };
  const raw = data as Record<string, unknown>;
  const id = (value: unknown): string | null =>
    typeof value === "string" && ID_RE.test(value) ? value : null;
  return {
    version: 1,
    textFontId: id(raw.textFontId),
    interfaceFontId: id(raw.interfaceFontId),
    noteFontSize: validateNoteFontSize(raw.noteFontSize),
    language: validateLanguage(raw.language),
  };
}

export default class FronTypPlugin extends Plugin implements PluginContext {
  override settings: FronTypSettings = { ...DEFAULT_SETTINGS };
  catalog: CatalogService | null = null;
  cache!: CacheService;
  loader!: FontLoader;
  applier!: FontApplier;
  notes!: NoteFontService;
  google: GoogleFontsService = new GoogleFontsService();

  private settingTab: FronTypSettingTab | null = null;
  private downloading = false;
  private cancelFlag = false;
  private missingNotices = new Set<string>();
  private popoutOriginals = new Map<Document, OriginalOverrides>();
  private debouncedReapply!: Debouncer<[], void>;
  private manifestObserver: MutationObserver | null = null;
  private manifestSyncTimer: number | null = null;

  override async onload(): Promise<void> {
    this.settings = validateSettings(await this.loadData());
    setLocale(detectLocale(this.settings.language, getLanguage()));
    this.applyLocalizedManifest();
    this.manifestObserver = new MutationObserver(() => this.scheduleManifestSync());
    this.manifestObserver.observe(document.body, { childList: true, subtree: true });

    try {
      this.catalog = new CatalogService();
    } catch {
      this.catalog = null;
      new Notice(t("notice.catalogError"), 10000);
    }

    this.cache = new CacheService(this.app.vault.adapter, this.app.vault.configDir);
    const invalid = await this.cache.scan();
    if (invalid.length > 0) {
      new Notice(t("notice.invalidCache", { ids: invalid.join(", ") }), 8000);
    }

    this.applier = new FontApplier(document.body);
    this.loader = new FontLoader(this.app.vault.adapter, this.cache.root, document);
    this.notes = new NoteFontService({
      metadataCache: this.app.metadataCache,
      fileManager: this.app.fileManager,
      getMarkdownFiles: () => this.app.vault.getMarkdownFiles(),
    });

    for (const record of this.cache.all()) {
      try {
        await this.loader.load(record);
      } catch (error) {
        this.notifyError(error);
      }
    }

    await this.applyRole("text", this.settings.textFontId, true);
    await this.applyRole("interface", this.settings.interfaceFontId, true);

    this.settingTab = new FronTypSettingTab(this.app, this, this);
    this.addSettingTab(this.settingTab);

    this.addCommand({
      id: "assign-note-font",
      name: t("command.assign"),
      checkCallback: (checking: boolean) => {
        const view = this.app.workspace.getActiveViewOfType(MarkdownView);
        if (!view?.file) return false;
        if (!checking) {
          new NoteFontSuggestModal(this.app, this, view.file).open();
        }
        return true;
      },
    });
    this.addCommand({
      id: "remove-note-font",
      name: t("command.remove"),
      checkCallback: (checking: boolean) => {
        const view = this.app.workspace.getActiveViewOfType(MarkdownView);
        if (!view?.file) return false;
        if (!checking) {
          void this.removeNoteFont(view.file).catch((error) => this.notifyError(error));
        }
        return true;
      },
    });

    this.debouncedReapply = debounce(() => {
      void this.syncDocuments().then(() => {
        this.mirrorGlobalsToPopouts();
        this.reapplyNoteFonts();
      });
    }, 200, true);
    this.registerEvent(this.app.workspace.on("file-open", () => this.debouncedReapply()));
    this.registerEvent(this.app.workspace.on("active-leaf-change", () => this.debouncedReapply()));
    this.registerEvent(this.app.workspace.on("layout-change", () => this.debouncedReapply()));
    this.registerEvent(this.app.metadataCache.on("changed", () => this.debouncedReapply()));

    await this.syncDocuments();
    this.mirrorGlobalsToPopouts();
    this.reapplyNoteFonts();
  }

  override onunload(): void {
    this.cancelFlag = true;
    this.debouncedReapply?.cancel();
    this.manifestObserver?.disconnect();
    this.manifestObserver = null;
    if (this.manifestSyncTimer !== null) {
      window.clearTimeout(this.manifestSyncTimer);
      this.manifestSyncTimer = null;
    }
    this.app.workspace.iterateAllLeaves((leaf) => {
      const view = leaf.view;
      if (view instanceof MarkdownView && view.contentEl) {
        this.applier.removeNote(view);
        this.applier.applyNoteSize(view, null);
      }
    });
    this.restorePopouts();
    this.loader.unloadAll();
    this.applier.restoreAll();
    this.missingNotices.clear();
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  refreshSettings(): void {
    this.settingTab?.display();
  }

  async setLanguage(language: LanguagePreference): Promise<void> {
    this.settings.language = validateLanguage(language);
    setLocale(detectLocale(this.settings.language, getLanguage()));
    this.applyLocalizedManifest();
    await this.saveSettings();
    this.refreshSettings();
  }

  private applyLocalizedManifest(): void {
    const description = t("plugin.description");
    this.manifest.description = description;
    const plugins = (this.app as unknown as {
      plugins?: { manifests?: Record<string, { description?: string } | undefined> };
    }).plugins;
    const registered = plugins?.manifests?.[this.manifest.id];
    if (registered && registered !== this.manifest) {
      registered.description = description;
    }
    this.syncVisibleManifestDescription();
  }

  private scheduleManifestSync(): void {
    if (this.manifestSyncTimer !== null) return;
    if (!document.querySelector(".modal.mod-settings, .mod-settings")) return;
    this.manifestSyncTimer = window.setTimeout(() => {
      this.manifestSyncTimer = null;
      this.syncVisibleManifestDescription();
    }, 100);
  }

  private syncVisibleManifestDescription(): void {
    const description = t("plugin.description");
    const known = new Set([
      dictionaries.en["plugin.description"],
      dictionaries.es["plugin.description"],
    ]);
    known.delete(description);
    const root = document.querySelector(".modal.mod-settings, .mod-settings") ?? document;
    root.querySelectorAll<HTMLElement>('[class*="desc"]').forEach((el) => {
      const text = el.textContent?.trim();
      if (text && known.has(text)) el.textContent = description;
    });
  }

  isDownloading(): boolean {
    return this.downloading;
  }

  startDownload(font: CatalogFont, selection: WeightSelection, target: DownloadTarget): void {
    if (this.downloading) {
      new Notice(t("notice.busy"));
      return;
    }
    this.downloading = true;
    this.cancelFlag = false;
    const progress = new DownloadProgressModal(this.app, font.family, () => {
      this.cancelFlag = true;
    });
    progress.open();
    void (async () => {
      try {
        const existing = this.cache.get(font.id) ?? null;
        const result = await downloadFont(this.google, font, selection, existing, {
          onProgress: (done, total) => progress.update(done, total),
          isCancelled: () => this.cancelFlag,
        });
        await this.cache.save(result.record, result.binaries);
        this.loader.unload(font.id);
        await this.loader.load(result.record);
        if (target.kind === "role") {
          await this.applyRole(target.role, font.id, true);
          new Notice(t("notice.applied", { family: font.family, target: this.targetLabel(target) }));
        } else if (target.kind === "note") {
          await this.assignNoteFont(target.file, font.family);
        } else {
          this.refreshSettings();
          new Notice(t("notice.downloaded", { family: font.family }));
        }
        if (result.failedUrls.length > 0) {
          new Notice(t("notice.partial"), 8000);
        }
        progress.complete();
      } catch (error) {
        progress.close();
        if (error instanceof FontError && error.code === "cancelled") {
          new Notice(t("notice.cancelled"));
        } else {
          this.notifyError(error);
        }
      } finally {
        this.downloading = false;
        this.cancelFlag = false;
      }
    })();
  }

  private targetLabel(target: DownloadTarget): string {
    if (target.kind === "role") {
      return target.role === "text" ? t("target.text") : t("target.interface");
    }
    return t("target.note");
  }

  async applyRole(role: Role, id: string | null, silent = false): Promise<void> {
    const record = id ? this.cache.get(id) : undefined;
    if (record && !this.loader.isLoaded(record.id)) {
      try {
        await this.loader.load(record);
      } catch (error) {
        this.notifyError(error);
      }
    }
    const family = record && this.loader.isLoaded(record.id) ? record.family : null;
    this.applier.applyGlobal(role, family);
    if (role === "text") {
      this.settings.textFontId = id;
    } else {
      this.settings.interfaceFontId = id;
    }
    await this.saveSettings();
    this.mirrorGlobalsToPopouts();
    this.reapplyNoteFonts();
    this.refreshSettings();
    if (!silent && !id) {
      new Notice(t("notice.reset"));
    }
  }

  async resetRole(role: Role): Promise<void> {
    await this.applyRole(role, null);
  }

  async setNoteFontSize(size: number | null): Promise<void> {
    this.settings.noteFontSize = validateNoteFontSize(size);
    this.reapplyNoteFonts();
    await this.saveSettings();
  }

  async deleteFont(id: string, cleanReferences: boolean): Promise<void> {
    const record = this.cache.get(id);
    if (!record) return;
    if (this.settings.textFontId === id) await this.applyRole("text", null, true);
    if (this.settings.interfaceFontId === id) await this.applyRole("interface", null, true);
    if (cleanReferences) {
      const cleared = await this.notes.clearReferences(record.family);
      if (cleared > 0) {
        new Notice(t("notice.referencesCleared", { count: cleared }));
      }
    }
    this.loader.unload(id);
    await this.cache.delete(id);
    this.reapplyNoteFonts();
    this.refreshSettings();
    new Notice(t("notice.deleted", { family: record.family }));
  }

  async clearCache(cleanReferences: boolean): Promise<void> {
    const records = this.cache.all();
    if (records.length === 0) return;
    if (this.settings.textFontId) await this.applyRole("text", null, true);
    if (this.settings.interfaceFontId) await this.applyRole("interface", null, true);
    if (cleanReferences) {
      const cleared = await this.notes.clearAllReferences();
      if (cleared > 0) {
        new Notice(t("notice.referencesCleared", { count: cleared }));
      }
    }
    this.loader.unloadAll();
    for (const record of records) {
      await this.cache.delete(record.id);
    }
    this.reapplyNoteFonts();
    this.refreshSettings();
    new Notice(t("notice.cacheCleared"));
  }

  async resetAll(cleanReferences: boolean): Promise<void> {
    await this.setNoteFontSize(null);
    await this.applyRole("text", null, true);
    await this.applyRole("interface", null, true);
    if (cleanReferences) {
      const cleared = await this.notes.clearAllReferences();
      if (cleared > 0) {
        new Notice(t("notice.referencesCleared", { count: cleared }));
      }
    }
    this.reapplyNoteFonts();
    this.refreshSettings();
    new Notice(t("notice.resetAll"));
  }

  async assignNoteFont(file: TFile, family: string): Promise<void> {
    await this.notes.setFamily(file, family);
    const globalText = this.globalTextFamily();
    this.app.workspace.iterateAllLeaves((leaf) => {
      const view = leaf.view;
      if (view instanceof MarkdownView && view.file?.path === file.path && view.contentEl) {
        this.applier.applyNote(view, family, globalText);
      }
    });
    new Notice(t("notice.noteAssigned"));
  }

  async removeNoteFont(file: TFile): Promise<void> {
    const had = this.notes.getFamily(file) !== null;
    await this.notes.clearFamily(file);
    this.app.workspace.iterateAllLeaves((leaf) => {
      const view = leaf.view;
      if (view instanceof MarkdownView && view.file?.path === file.path && view.contentEl) {
        this.applier.removeNote(view);
      }
    });
    new Notice(had ? t("notice.noteRemoved") : t("notice.noteNone"));
  }

  notifyError(error: unknown): void {
    if (error instanceof FontError) {
      new Notice(t(`error.${error.code}` as TKey, { family: error.detail ?? "" }), 10000);
    } else {
      new Notice(t("error.unknown"), 8000);
      console.error("FronTyp:", error);
    }
  }

  private globalTextFamily(): string | null {
    const id = this.settings.textFontId;
    if (!id) return null;
    const record = this.cache.get(id);
    return record && this.loader.isLoaded(id) ? record.family : null;
  }

  private globalInterfaceFamily(): string | null {
    const id = this.settings.interfaceFontId;
    if (!id) return null;
    const record = this.cache.get(id);
    return record && this.loader.isLoaded(id) ? record.family : null;
  }

  private reapplyNoteFonts(): void {
    const globalText = this.globalTextFamily();
    this.app.workspace.iterateAllLeaves((leaf) => {
      const view = leaf.view;
      if (!(view instanceof MarkdownView) || !view.contentEl) return;
      this.applier.applyNoteSize(view, this.settings.noteFontSize);
      const file = view.file;
      const family = file ? this.notes.getFamily(file) : null;
      if (!family) {
        this.applier.removeNote(view);
        return;
      }
      const record = this.cache.getByFamily(family);
      if (!record || !this.loader.isLoaded(record.id)) {
        this.applier.removeNote(view);
        this.missingFontNotice(family);
        return;
      }
      this.applier.applyNote(view, record.family, globalText);
    });
  }

  private missingFontNotice(family: string): void {
    if (this.missingNotices.has(family)) return;
    this.missingNotices.add(family);
    new Notice(t("note.missing", { family }), 8000);
  }

  private async syncDocuments(): Promise<void> {
    const docs = new Set<Document>([document]);
    this.app.workspace.iterateAllLeaves((leaf) => {
      const view = leaf.view;
      if (view instanceof MarkdownView && view.contentEl) {
        docs.add(view.contentEl.ownerDocument);
      }
    });
    await this.loader.loadIntoNewDocuments([...docs], this.cache.all());
  }

  private mirrorGlobalsToPopouts(): void {
    for (const doc of this.loader.knownDocuments()) {
      if (doc === document) continue;
      if (!this.popoutOriginals.has(doc)) {
        this.popoutOriginals.set(doc, captureOriginalOverrides(doc.body));
      }
      const text = this.globalTextFamily();
      const ui = this.globalInterfaceFamily();
      const original = this.popoutOriginals.get(doc);
      applyGlobalOverride(doc.body, FONT_TEXT_OVERRIDE, text, original?.text ?? null);
      applyGlobalOverride(doc.body, FONT_INTERFACE_OVERRIDE, ui, original?.interface ?? null);
    }
  }

  private restorePopouts(): void {
    for (const [doc, original] of this.popoutOriginals) {
      for (const role of ["text", "interface"] as const) {
        const prop = role === "text" ? FONT_TEXT_OVERRIDE : FONT_INTERFACE_OVERRIDE;
        const value = role === "text" ? original.text : original.interface;
        if (value) {
          doc.body.style.setProperty(prop, value.value, value.priority);
        } else {
          doc.body.style.removeProperty(prop);
        }
      }
    }
    this.popoutOriginals.clear();
  }
}
