import { Modal, SuggestModal } from "obsidian";
import type { App, TFile } from "obsidian";
import type {
  CatalogFont,
  DownloadTarget,
  FontStyle,
  PluginContext,
  WeightSelection,
} from "./types";
import { CATEGORIES } from "./catalog";
import { t, tPlural, weightName } from "./i18n";
import type { TKey } from "./i18n";
import { cssQuote } from "./css";
import { FontPreviewService } from "./preview";
import type { PreviewFace } from "./preview";

const RESULT_CHUNK = 100;
const SEARCH_SENTINEL = "__frontyp_search__";

function coversWeight(faceWeight: string, weight: number): boolean {
  const parts = faceWeight.split(" ").map(Number);
  if (parts.length === 2) return weight >= parts[0] && weight <= parts[1];
  return parts[0] === weight;
}

function googleSpecimenUrl(family: string): string {
  return `https://fonts.google.com/specimen/${encodeURIComponent(family).replace(/%20/g, "+")}`;
}

function categoryLabel(category: string): string {
  return t(`category.${category}` as TKey);
}

function styleLabel(style: FontStyle): string {
  return t(style === "normal" ? "style.normal" : "style.italic");
}

export class CatalogPickerModal extends Modal {
  private ctx: PluginContext;
  private target: DownloadTarget;
  private preselected: CatalogFont | null;
  private query = "";
  private category = "all";
  private rendered = RESULT_CHUNK;
  private styleSelection: { normal: boolean; italic: boolean } = { normal: false, italic: false };
  private font: CatalogFont | null = null;
  private resultsEl: HTMLElement | null = null;
  private downloadButton: HTMLButtonElement | null = null;
  private hintEl: HTMLElement | null = null;
  private preview: FontPreviewService | null = null;
  private observer: IntersectionObserver | null = null;
  private searchTimer: number | null = null;

  constructor(app: App, ctx: PluginContext, target: DownloadTarget, preselected?: CatalogFont) {
    super(app);
    this.ctx = ctx;
    this.target = target;
    this.preselected = preselected ?? null;
  }

  override onOpen(): void {
    this.contentEl.addClass("frontyp-modal");
    this.modalEl.addClass("frontyp-modal-shell");
    if (!this.ctx.catalog) {
      this.setTitle(t("picker.title"));
      this.contentEl.createDiv({ cls: "frontyp-empty", text: t("notice.catalogError") });
      return;
    }
    this.preview = new FontPreviewService(this.ctx, this.contentEl.ownerDocument);
    if (this.preselected) {
      this.showStyles(this.preselected);
    } else {
      this.showSearch();
    }
  }

  override onClose(): void {
    this.observer?.disconnect();
    this.observer = null;
    if (this.searchTimer !== null) {
      window.clearTimeout(this.searchTimer);
      this.searchTimer = null;
    }
    this.preview?.clear();
    this.preview = null;
    this.contentEl.empty();
    this.resultsEl = null;
    this.downloadButton = null;
    this.hintEl = null;
  }

  private showSearch(): void {
    this.font = null;
    this.setTitle(t("picker.title"));
    this.contentEl.empty();
    const search = this.contentEl.createEl("input", {
      cls: "frontyp-search",
      type: "search",
      placeholder: t("picker.searchPlaceholder"),
    });
    search.setAttribute("aria-label", t("picker.searchLabel"));
    search.value = this.query;
    search.addEventListener("input", () => {
      this.query = search.value;
      if (this.searchTimer !== null) window.clearTimeout(this.searchTimer);
      this.searchTimer = window.setTimeout(() => {
        this.searchTimer = null;
        this.rendered = RESULT_CHUNK;
        this.renderResults();
      }, 140);
    });
    const chips = this.contentEl.createDiv({ cls: "frontyp-chips frontyp-category-chips" });
    chips.setAttribute("role", "group");
    chips.setAttribute("aria-label", t("picker.categoryLabel"));
    const chipEls: Array<{ category: string; el: HTMLButtonElement }> = [];
    for (const category of ["all", ...CATEGORIES]) {
      const chip = chips.createEl("button", {
        cls: "frontyp-chip",
        text: categoryLabel(category),
      });
      chip.setAttribute("aria-pressed", String(category === this.category));
      chip.addEventListener("click", () => {
        this.category = category;
        this.rendered = RESULT_CHUNK;
        for (const entry of chipEls) {
          entry.el.setAttribute("aria-pressed", String(entry.category === category));
        }
        this.renderResults();
      });
      chipEls.push({ category, el: chip });
    }
    this.resultsEl = this.contentEl.createDiv({ cls: "frontyp-results" });
    this.resultsEl.setAttribute("aria-label", t("aria.searchResults"));
    this.renderResults();
    search.focus();
  }

  private renderResults(): void {
    const catalog = this.ctx.catalog;
    if (!catalog || !this.resultsEl) return;
    this.observer?.disconnect();
    this.observer = null;
    const matches = catalog.search(this.query, this.category);
    this.resultsEl.empty();
    this.resultsEl.createDiv({
      cls: "frontyp-count",
      text: tPlural("picker.resultsCount", matches.length),
    });
    if (matches.length === 0) {
      this.resultsEl.createDiv({ cls: "frontyp-empty", text: t("picker.empty") });
      this.resultsEl.createDiv({ cls: "frontyp-empty-hint", text: t("picker.emptyHint") });
      return;
    }
    this.observer = this.createPreviewObserver();
    for (const font of matches.slice(0, this.rendered)) {
      const row = this.resultsEl.createEl("button", { cls: "frontyp-result" });
      row.dataset.fontId = font.id;
      const name = row.createSpan({ cls: "frontyp-result-name", text: font.family });
      row.createSpan({
        cls: "frontyp-result-meta",
        text: `${categoryLabel(font.category)} · ${tPlural("font.weightsCount", font.weights.length)}`,
      });
      const known = this.preview?.peek(font) ?? null;
      if (known) {
        this.stylePreview(name, known);
      } else {
        this.observer?.observe(row);
      }
      row.addEventListener("click", () => this.showStyles(font));
    }
    if (matches.length > this.rendered) {
      const more = this.resultsEl.createEl("button", {
        cls: "frontyp-more",
        text: t("action.showMore"),
      });
      more.addEventListener("click", () => {
        this.rendered += RESULT_CHUNK;
        this.renderResults();
      });
    }
  }

  private createPreviewObserver(): IntersectionObserver | null {
    if (!this.resultsEl || !this.preview || typeof IntersectionObserver === "undefined") return null;
    return new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const row = entry.target as HTMLElement;
          this.observer?.unobserve(row);
          const id = row.dataset.fontId;
          const font = id ? this.ctx.catalog?.get(id) : undefined;
          const name = row.querySelector<HTMLElement>(".frontyp-result-name");
          if (!font || !name) continue;
          void this.preview?.ensure(font).then((preview) => {
            if (!preview || !name.isConnected) return;
            this.stylePreview(name, preview);
          });
        }
      },
      { root: this.resultsEl, rootMargin: "120px 0px" }
    );
  }

  private stylePreview(element: HTMLElement, preview: PreviewFace): void {
    element.style.fontFamily = cssQuote(preview.family);
    element.style.fontStyle = preview.style;
    element.style.fontWeight = "400";
  }

  private showStyles(font: CatalogFont): void {
    this.font = font;
    this.styleSelection = { normal: false, italic: false };
    if (this.searchTimer !== null) {
      window.clearTimeout(this.searchTimer);
      this.searchTimer = null;
    }
    this.observer?.disconnect();
    this.observer = null;
    this.resultsEl = null;
    this.setTitle(t("styles.title", { family: font.family }));
    this.contentEl.empty();
    const body = this.contentEl.createDiv({ cls: "frontyp-detail-body" });
    const back = body.createEl("button", { cls: "frontyp-back", text: t("action.back") });
    back.addEventListener("click", () => this.showSearch());
    const card = body.createDiv({ cls: "frontyp-preview-card" });
    const previewTitle = card.createDiv({ cls: "frontyp-preview-title", text: font.family });
    const previewSample = card.createDiv({ cls: "frontyp-preview-sample", text: t("preview.sample") });
    const previewStatus = card.createDiv({ cls: "frontyp-preview-status", text: t("preview.loading") });
    previewStatus.setAttribute("aria-live", "polite");
    const knownPreview = this.preview?.peek(font) ?? null;
    if (knownPreview) {
      this.stylePreview(previewTitle, knownPreview);
      this.stylePreview(previewSample, knownPreview);
      previewStatus.remove();
    } else if (this.preview) {
      void this.preview.ensure(font).then((preview) => {
        if (!card.isConnected) return;
        if (!preview) {
          previewStatus.setText(t("preview.unavailable"));
          return;
        }
        this.stylePreview(previewTitle, preview);
        this.stylePreview(previewSample, preview);
        previewStatus.remove();
      });
    } else {
      previewStatus.setText(t("preview.unavailable"));
    }
    const meta = body.createEl("dl", { cls: "frontyp-detail-meta" });
    const addMeta = (label: string, value: string) => {
      meta.createEl("dt", { text: label });
      meta.createEl("dd", { text: value });
    };
    addMeta(t("label.category"), categoryLabel(font.category));
    addMeta(t("label.styles"), font.styles.map(styleLabel).join(", "));
    addMeta(
      t("label.weights"),
      font.weights.map((weight) => `${weight} ${weightName(weight)}`).join(", ")
    );
    if (font.license) addMeta(t("label.license"), font.license);
    if (font.variable) addMeta(t("label.variable"), t("font.variable"));
    const link = body.createEl("a", {
      cls: "frontyp-link",
      text: t("font.viewOnGoogle"),
      href: googleSpecimenUrl(font.family),
    });
    link.setAttribute("target", "_blank");
    link.setAttribute("rel", "noopener");
    const existing = this.ctx.cache.get(font.id);
    const group = body.createDiv({ cls: "frontyp-chips frontyp-style-chips" });
    for (const style of ["normal", "italic"] as const) {
      if (!font.styles.includes(style)) continue;
      const label = styleLabel(style);
      const cached = font.weights.every(
        (weight) =>
          existing?.faces.some((face) => face.style === style && coversWeight(face.weight, weight)) ?? false
      );
      const chip = group.createEl("button", { cls: "frontyp-chip frontyp-weight", text: label });
      if (cached) {
        chip.addClass("frontyp-chip-cached");
        chip.disabled = true;
        chip.setText(`${label} · ${t("styles.cached")}`);
        chip.setAttribute("aria-label", `${label} — ${t("styles.cached")}`);
      } else {
        chip.setAttribute("aria-pressed", "false");
        chip.setAttribute("aria-label", label);
        chip.addEventListener("click", () => {
          this.styleSelection[style] = !this.styleSelection[style];
          chip.setAttribute("aria-pressed", String(this.styleSelection[style]));
          this.updateDownloadButton();
        });
      }
    }
    const footer = this.contentEl.createDiv({ cls: "frontyp-detail-footer" });
    this.hintEl = footer.createDiv({ cls: "frontyp-helper", text: t("styles.noneSelected") });
    const actions = footer.createDiv({ cls: "frontyp-actions" });
    this.downloadButton = actions.createEl("button", { cls: "mod-cta", text: t("action.download") });
    this.downloadButton.addEventListener("click", () => {
      if (!this.font) return;
      const selection: WeightSelection = {
        normal: this.styleSelection.normal ? [...this.font.weights] : [],
        italic: this.styleSelection.italic ? [...this.font.weights] : [],
      };
      const font = this.font;
      this.close();
      this.ctx.startDownload(font, selection, this.target);
    });
    const cancel = actions.createEl("button", { text: t("action.cancel") });
    cancel.addEventListener("click", () => this.close());
    this.updateDownloadButton();
  }

  private updateDownloadButton(): void {
    if (!this.downloadButton) return;
    const count = (this.styleSelection.normal ? 1 : 0) + (this.styleSelection.italic ? 1 : 0);
    this.downloadButton.disabled = count === 0 || this.ctx.isDownloading();
    this.downloadButton.setText(t("action.download"));
    if (this.hintEl) {
      this.hintEl.setText(count === 0 ? t("styles.noneSelected") : t("notice.busy"));
      this.hintEl.style.display = count === 0 || this.ctx.isDownloading() ? "" : "none";
    }
  }
}

export class DownloadProgressModal extends Modal {
  private family: string;
  private onCancel: () => void;
  private finished = false;
  private countEl: HTMLElement | null = null;
  private fillEl: HTMLElement | null = null;
  private barEl: HTMLElement | null = null;

  constructor(app: App, family: string, onCancel: () => void) {
    super(app);
    this.family = family;
    this.onCancel = onCancel;
  }

  override onOpen(): void {
    this.contentEl.addClass("frontyp-modal");
    this.setTitle(t("progress.title", { family: this.family }));
    this.countEl = this.contentEl.createDiv({ cls: "frontyp-progress-count", text: t("progress.preparing") });
    this.barEl = this.contentEl.createDiv({ cls: "frontyp-progress-track" });
    this.barEl.setAttribute("role", "progressbar");
    this.barEl.setAttribute("aria-label", t("progress.aria"));
    this.barEl.setAttribute("aria-valuemin", "0");
    this.barEl.setAttribute("aria-valuemax", "100");
    this.barEl.setAttribute("aria-valuenow", "0");
    this.fillEl = this.barEl.createDiv({ cls: "frontyp-progress-fill" });
    const actions = this.contentEl.createDiv({ cls: "frontyp-actions" });
    const cancel = actions.createEl("button", { text: t("action.cancel") });
    cancel.addEventListener("click", () => this.onCancel());
  }

  update(done: number, total: number): void {
    if (!this.countEl || !this.fillEl || !this.barEl) return;
    this.countEl.setText(t("progress.count", { done, total }));
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    this.fillEl.style.width = `${pct}%`;
    this.barEl.setAttribute("aria-valuenow", String(pct));
  }

  complete(): void {
    this.finished = true;
    this.close();
  }

  override onClose(): void {
    if (!this.finished) this.onCancel();
    this.contentEl.empty();
    this.countEl = null;
    this.fillEl = null;
    this.barEl = null;
  }
}

export interface ConfirmOptions {
  title: string;
  body: string[];
  checkboxLabel?: string;
  checked?: boolean;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: (checked: boolean) => void;
}

export class ConfirmModal extends Modal {
  private options: ConfirmOptions;

  constructor(app: App, options: ConfirmOptions) {
    super(app);
    this.options = options;
  }

  override onOpen(): void {
    this.contentEl.addClass("frontyp-modal");
    this.setTitle(this.options.title);
    for (const line of this.options.body) {
      this.contentEl.createDiv({ cls: "frontyp-confirm-line", text: line });
    }
    let checkbox: HTMLInputElement | null = null;
    if (this.options.checkboxLabel) {
      const label = this.contentEl.createEl("label", { cls: "frontyp-checkbox" });
      checkbox = label.createEl("input", { type: "checkbox" });
      checkbox.checked = this.options.checked ?? true;
      label.createSpan({ text: this.options.checkboxLabel });
    }
    const actions = this.contentEl.createDiv({ cls: "frontyp-actions frontyp-footer" });
    const cancel = actions.createEl("button", { text: t("action.cancel") });
    cancel.addEventListener("click", () => this.close());
    const confirm = actions.createEl("button", {
      cls: this.options.destructive ? "mod-warning" : "mod-cta",
      text: this.options.confirmLabel,
    });
    confirm.addEventListener("click", () => {
      const checked = checkbox?.checked ?? false;
      this.close();
      this.options.onConfirm(checked);
    });
    if (this.options.destructive) {
      cancel.focus();
    } else {
      confirm.focus();
    }
  }

  override onClose(): void {
    this.contentEl.empty();
  }
}

export class NoteFontSuggestModal extends SuggestModal<string> {
  private ctx: PluginContext;
  private file: TFile;

  constructor(app: App, ctx: PluginContext, file: TFile) {
    super(app);
    this.ctx = ctx;
    this.file = file;
    this.setPlaceholder(t("notePicker.placeholder"));
    this.emptyStateText = t("notePicker.empty");
  }

  getSuggestions(query: string): string[] {
    const q = query.trim().toLowerCase();
    const families = this.ctx.cache
      .all()
      .filter((record) => !q || record.family.toLowerCase().includes(q))
      .map((record) => record.family);
    return [...families, SEARCH_SENTINEL];
  }

  renderSuggestion(value: string, el: HTMLElement): void {
    el.addClass("frontyp-suggestion");
    if (value === SEARCH_SENTINEL) {
      el.createDiv({ cls: "frontyp-suggest-search", text: t("notePicker.search") });
      return;
    }
    el.createDiv({ text: value });
    const record = this.ctx.cache.getByFamily(value);
    if (record) {
      el.createDiv({ cls: "frontyp-result-meta", text: categoryLabel(record.category) });
    }
  }

  onChooseSuggestion(value: string): void {
    if (value === SEARCH_SENTINEL) {
      new CatalogPickerModal(this.app, this.ctx, { kind: "note", file: this.file }).open();
      return;
    }
    void this.ctx.assignNoteFont(this.file, value).catch((error) => this.ctx.notifyError(error));
  }
}
