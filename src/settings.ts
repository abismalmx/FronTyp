import { Notice, PluginSettingTab, Setting } from "obsidian";
import type { App, Plugin } from "obsidian";
import type { FontRecord, LanguagePreference, PluginContext, Role } from "./types";
import { FontError, MIN_NOTE_FONT_SIZE, MAX_NOTE_FONT_SIZE } from "./types";
import { t, tPlural, formatBytes, formatDate, weightName } from "./i18n";
import type { TKey } from "./i18n";
import { cssQuote } from "./css";
import { CatalogPickerModal, ConfirmModal } from "./picker";
import logoUrl from "./logo.png";

function summarizeWeights(record: FontRecord): string {
  const parts: string[] = [];
  for (const face of record.faces) {
    const label = face.weight.includes(" ")
      ? face.weight.replace(" ", "–")
      : `${face.weight} ${weightName(Number(face.weight))}`;
    parts.push(face.style === "italic" ? `${label} ${t("style.italic")}` : label);
  }
  return [...new Set(parts)].join(" · ");
}

export class FronTypSettingTab extends PluginSettingTab {
  private ctx: PluginContext;
  private plugin: Plugin;
  private renderVersion = 0;

  constructor(app: App, plugin: Plugin, ctx: PluginContext) {
    super(app, plugin);
    this.ctx = ctx;
    this.plugin = plugin;
  }

  override display(): void {
    void this.render();
  }

  private async render(): Promise<void> {
    const version = ++this.renderVersion;
    const { containerEl } = this;
    containerEl.empty();
    containerEl.addClass("frontyp-settings");
    this.renderHeader(containerEl);
    this.renderRole(containerEl, "text");
    this.renderNoteSize(containerEl);
    this.renderRole(containerEl, "interface");
    this.renderResetAll(containerEl);
    await this.renderDownloaded(containerEl, version);
    if (version !== this.renderVersion) return;
    this.renderPerNote(containerEl);
    this.renderAbout(containerEl);
    this.renderLanguage(containerEl);
  }

  private renderHeader(containerEl: HTMLElement): void {
    const hero = containerEl.createDiv({ cls: "frontyp-hero" });
    hero.createEl("img", {
      cls: "frontyp-hero-logo",
      attr: { src: logoUrl, alt: "" },
    });
    const body = hero.createDiv({ cls: "frontyp-hero-body" });
    new Setting(body)
      .setName(this.plugin.manifest.name)
      .setHeading()
      .setClass("frontyp-hero-title");
    body.createDiv({
      cls: "frontyp-hero-desc",
      text: t("plugin.description"),
    });
    body.createSpan({
      cls: "frontyp-hero-author",
      text: t("plugin.by", { author: this.plugin.manifest.author || "abismalmx" }),
    });
  }

  private renderRole(containerEl: HTMLElement, role: Role): void {
    const id = role === "text" ? this.ctx.settings.textFontId : this.ctx.settings.interfaceFontId;
    const record = id ? this.ctx.cache.get(id) : undefined;
    const setting = new Setting(containerEl).setName(
      t(role === "text" ? "role.text.name" : "role.interface.name")
    );
    setting.descEl.createDiv({
      text: t(role === "text" ? "role.text.desc" : "role.interface.desc"),
    });
    if (id && record) {
      setting.descEl.createDiv({ cls: "frontyp-current", text: t("role.current", { family: record.family }) });
      setting.descEl.createDiv({ text: t("weights.downloaded", { weights: summarizeWeights(record) }) });
      const specimen = setting.descEl.createDiv({
        cls: "frontyp-specimen",
        text: t(role === "text" ? "sample.text" : "sample.interface"),
      });
      if (this.ctx.loader.isLoaded(record.id)) {
        specimen.setCssStyles({ fontFamily: cssQuote(record.family) });
      }
    } else if (id) {
      setting.descEl.createDiv({ cls: "frontyp-missing", text: t("role.missing") });
      setting.descEl.createDiv({ text: t("role.missingHint") });
    } else {
      setting.descEl.createDiv({ cls: "frontyp-current", text: t("role.current", { family: t("role.default") }) });
    }
    setting.addButton((button) =>
      button
        .setButtonText(t("action.choose"))
        .setCta()
        .onClick(() => this.openPicker(role))
    );
    setting.addButton((button) =>
      button
        .setButtonText(t("action.reset"))
        .setDisabled(!id)
        .onClick(() => {
          void this.ctx.resetRole(role).catch((error) => this.ctx.notifyError(error));
        })
    );
    if (id && !record) {
      setting.addButton((button) =>
        button.setButtonText(t("action.download")).onClick(() => this.openPickerForId({ kind: "role", role }, id))
      );
    }
  }

  private renderNoteSize(containerEl: HTMLElement): void {
    const setting = new Setting(containerEl)
      .setName(t("noteSize.name"))
      .setDesc(t("noteSize.desc"));
    const nativeSize = Number.parseFloat(
      containerEl.ownerDocument.defaultView?.getComputedStyle(containerEl.ownerDocument.body)
        .getPropertyValue("--font-text-size") ?? ""
    ) || 16;
    const initial = this.ctx.settings.noteFontSize ?? Math.min(
      MAX_NOTE_FONT_SIZE, Math.max(MIN_NOTE_FONT_SIZE, Math.round(nativeSize))
    );
    const value = setting.descEl.createDiv({
      text: this.ctx.settings.noteFontSize === null ? t("noteSize.default") : `${initial} px`,
      attr: { "aria-live": "polite" },
    });
    setting.addSlider((slider) => slider
      .setLimits(MIN_NOTE_FONT_SIZE, MAX_NOTE_FONT_SIZE, 1)
      .setValue(initial)
      .setDynamicTooltip()
      .onChange((size) => {
        value.setText(`${size} px`);
        void this.ctx.setNoteFontSize(size).catch((error) => this.ctx.notifyError(error));
      })
    );
    setting.addButton((button) => button
      .setButtonText(t("action.reset"))
      .onClick(() => {
        void this.ctx.setNoteFontSize(null)
          .then(() => this.display())
          .catch((error) => this.ctx.notifyError(error));
      })
    );
  }

  private renderResetAll(containerEl: HTMLElement): void {
    const setting = new Setting(containerEl).setDesc(t("resetAll.body"));
    setting.addButton((button) =>
      button.setButtonText(t("action.resetAll")).onClick(() => {
        new ConfirmModal(this.app, {
          title: t("resetAll.title"),
          body: [t("resetAll.body")],
          checkboxLabel: t("resetAll.cleanReferences"),
          checked: false,
          confirmLabel: t("resetAll.confirm"),
          onConfirm: (clean) => {
            void this.ctx.resetAll(clean).catch((error) => this.ctx.notifyError(error));
          },
        }).open();
      })
    );
  }

  private async renderDownloaded(containerEl: HTMLElement, version: number): Promise<void> {
    new Setting(containerEl).setName(t("section.downloaded")).setHeading();
    const records = this.ctx.cache.all();
    if (records.length === 0) {
      containerEl.createDiv({ cls: "frontyp-empty", text: t("cache.empty") });
      return;
    }
    const total = await this.ctx.cache.totalBytes();
    if (version !== this.renderVersion) return;
    containerEl.createDiv({
      cls: "frontyp-cache-summary",
      text: `${tPlural("cache.count", records.length)} · ${t("cache.total", { size: formatBytes(total) })}`,
    });
    for (const record of records) {
      if (version !== this.renderVersion) return;
      const size = await this.ctx.cache.sizeOf(record.id);
      if (version !== this.renderVersion) return;
      this.renderFontRow(containerEl, record, size);
    }
    const actions = containerEl.createDiv({ cls: "frontyp-actions" });
    const clear = actions.createEl("button", { cls: "mod-warning", text: t("action.clearCache") });
    clear.addEventListener("click", () => this.confirmClearCache(records.length, total));
  }

  private renderFontRow(containerEl: HTMLElement, record: FontRecord, size: number): void {
    const row = containerEl.createDiv({ cls: "frontyp-font-row" });
    const head = row.createDiv({ cls: "frontyp-font-head" });
    const name = head.createSpan({ cls: "frontyp-font-name", text: record.family });
    if (this.ctx.loader.isLoaded(record.id)) {
      name.setCssStyles({ fontFamily: cssQuote(record.family) });
    }
    head.createSpan({ cls: "frontyp-badge", text: t(`category.${record.category}` as TKey) });
    if (this.ctx.settings.textFontId === record.id || this.ctx.settings.interfaceFontId === record.id) {
      head.createSpan({ cls: "frontyp-badge frontyp-badge-active", text: t("role.inUse") });
    }
    row.createDiv({
      cls: "frontyp-font-meta",
      text: `${summarizeWeights(record)} · ${formatBytes(size)} · ${t("font.downloadedAt", { date: formatDate(record.downloadedAt) })}`,
    });
    const actions = row.createDiv({ cls: "frontyp-actions" });
    const useText = actions.createEl("button", { text: t("action.useText") });
    useText.addEventListener("click", () => {
      void this.ctx
        .applyRole("text", record.id)
        .then(() => new Notice(t("notice.applied", { family: record.family, target: t("target.text") })))
        .catch((error) => this.ctx.notifyError(error));
    });
    const useInterface = actions.createEl("button", { text: t("action.useInterface") });
    useInterface.addEventListener("click", () => {
      void this.ctx
        .applyRole("interface", record.id)
        .then(() => new Notice(t("notice.applied", { family: record.family, target: t("target.interface") })))
        .catch((error) => this.ctx.notifyError(error));
    });
    const addStyles = actions.createEl("button", { text: t("action.addStyles") });
    addStyles.addEventListener("click", () => this.openPickerForId({ kind: "cache" }, record.id));
    const remove = actions.createEl("button", { cls: "mod-warning", text: t("action.delete") });
    remove.addEventListener("click", () => this.confirmDelete(record, size));
  }

  private confirmDelete(record: FontRecord, size: number): void {
    const roles: string[] = [];
    if (this.ctx.settings.textFontId === record.id) roles.push(t("target.text"));
    if (this.ctx.settings.interfaceFontId === record.id) roles.push(t("target.interface"));
    const count = this.ctx.notes.countReferences(record.family);
    const body: string[] = [];
    if (roles.length > 0) {
      body.push(t("delete.consequenceRole", { roles: roles.join(` ${t("conj.and")} `) }));
    }
    body.push(count > 0 ? tPlural("delete.consequenceNotes", count) : t("delete.consequenceNotesZero"));
    body.push(t("delete.consequenceFiles", { size: formatBytes(size) }));
    new ConfirmModal(this.app, {
      title: t("delete.title", { family: record.family }),
      body,
      checkboxLabel: count > 0 ? t("delete.cleanReferences") : undefined,
      checked: true,
      confirmLabel: t("action.confirmDelete"),
      destructive: true,
      onConfirm: (clean) => {
        void this.ctx.deleteFont(record.id, clean && count > 0).catch((error) => this.ctx.notifyError(error));
      },
    }).open();
  }

  private confirmClearCache(count: number, total: number): void {
    new ConfirmModal(this.app, {
      title: t("clearCache.title"),
      body: [tPlural("clearCache.body", count, { size: formatBytes(total) })],
      checkboxLabel: t("clearCache.cleanReferences"),
      checked: true,
      confirmLabel: t("clearCache.confirm"),
      destructive: true,
      onConfirm: (clean) => {
        void this.ctx.clearCache(clean).catch((error) => this.ctx.notifyError(error));
      },
    }).open();
  }

  private openPicker(role: Role): void {
    if (!this.ctx.catalog) {
      new Notice(t("notice.catalogError"), 10000);
      return;
    }
    new CatalogPickerModal(this.app, this.ctx, { kind: "role", role }).open();
  }

  private openPickerForId(target: { kind: "role"; role: Role } | { kind: "cache" }, id: string): void {
    const font = this.ctx.catalog?.get(id);
    if (!font) {
      this.ctx.notifyError(new FontError(this.ctx.catalog ? "invalid-record" : "catalog-invalid", id));
      return;
    }
    new CatalogPickerModal(this.app, this.ctx, target, font).open();
  }

  private renderPerNote(containerEl: HTMLElement): void {
    new Setting(containerEl).setName(t("section.perNote")).setHeading();
    containerEl.createDiv({
      cls: "frontyp-howto",
      text: t("perNote.howto", { assign: `FronTyp: ${t("command.assign")}` }),
    });
    containerEl.createDiv({ text: t("perNote.example") });
    const example = containerEl.createEl("pre", { cls: "frontyp-example" });
    example.setText('frontyp-font: "Lora"');
    containerEl.createDiv({
      cls: "frontyp-howto",
      text: t("perNote.removeHint", { remove: `FronTyp: ${t("command.remove")}` }),
    });
  }

  private renderAbout(containerEl: HTMLElement): void {
    new Setting(containerEl).setName(t("section.about")).setHeading();
    const about = containerEl.createDiv({ cls: "frontyp-about" });
    about.createDiv({ text: t("about.version", { version: this.plugin.manifest.version }) });
    if (this.ctx.catalog) {
      about.createDiv({
        text: t("about.catalog", {
          count: this.ctx.catalog.size,
          date: formatDate(this.ctx.catalog.generatedAt),
        }),
      });
    }
    about.createDiv({ text: t("cache.path", { path: this.ctx.cache.root }) });
    about.createDiv({ text: t("about.privacy") });
    about.createDiv({ text: t("about.attribution") });
    const links = about.createDiv({ cls: "frontyp-actions" });
    const google = links.createEl("a", {
      cls: "frontyp-link",
      text: t("about.googleFonts"),
      href: "https://fonts.google.com/",
    });
    google.setAttribute("target", "_blank");
    google.setAttribute("rel", "noopener");
    const fontsource = links.createEl("a", {
      cls: "frontyp-link",
      text: t("about.fontsource"),
      href: "https://fontsource.org/",
    });
    fontsource.setAttribute("target", "_blank");
    fontsource.setAttribute("rel", "noopener");
  }

  private renderLanguage(containerEl: HTMLElement): void {
    new Setting(containerEl).setName(t("section.language")).setHeading();
    const setting = new Setting(containerEl)
      .setName(t("language.name"))
      .setDesc(t("language.desc"));
    setting.addDropdown((dropdown) =>
      dropdown
        .addOptions({
          auto: t("language.auto"),
          en: t("language.en"),
          es: t("language.es"),
        })
        .setValue(this.ctx.settings.language)
        .onChange((value) => {
          void this.ctx
            .setLanguage(value as LanguagePreference)
            .catch((error) => this.ctx.notifyError(error));
        })
    );
  }
}
