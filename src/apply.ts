import { validateNoteFontSize } from "./types";
import type { Role } from "./types";
import {
  cssQuote,
  noteTextStack,
  FONT_TEXT,
  FONT_TEXT_OVERRIDE,
  FONT_INTERFACE_OVERRIDE,
} from "./css";

export interface OriginalOverride {
  value: string;
  priority: string;
}

export interface OriginalOverrides {
  text: OriginalOverride | null;
  interface: OriginalOverride | null;
}

export interface NoteView {
  contentEl: HTMLElement;
}

export function captureOriginalOverrides(body: HTMLElement): OriginalOverrides {
  const read = (prop: string): OriginalOverride | null => {
    const value = body.style.getPropertyValue(prop);
    if (!value) return null;
    return { value, priority: body.style.getPropertyPriority(prop) };
  };
  return {
    text: read(FONT_TEXT_OVERRIDE),
    interface: read(FONT_INTERFACE_OVERRIDE),
  };
}

export function applyGlobalOverride(
  body: HTMLElement,
  prop: string,
  family: string | null,
  original: OriginalOverride | null
): void {
  if (family) {
    body.style.setProperty(prop, cssQuote(family));
  } else if (original) {
    body.style.setProperty(prop, original.value, original.priority);
  } else {
    body.style.removeProperty(prop);
  }
}

export class FontApplier {
  private body: HTMLElement;
  private original: OriginalOverrides;

  constructor(body: HTMLElement) {
    this.body = body;
    this.original = captureOriginalOverrides(body);
  }

  applyGlobal(role: Role, family: string | null): void {
    const prop = role === "text" ? FONT_TEXT_OVERRIDE : FONT_INTERFACE_OVERRIDE;
    const original = role === "text" ? this.original.text : this.original.interface;
    applyGlobalOverride(this.body, prop, family, original);
  }

  restoreRole(role: Role): void {
    const prop = role === "text" ? FONT_TEXT_OVERRIDE : FONT_INTERFACE_OVERRIDE;
    const original = role === "text" ? this.original.text : this.original.interface;
    if (original) {
      this.body.style.setProperty(prop, original.value, original.priority);
    } else {
      this.body.style.removeProperty(prop);
    }
  }

  applyNote(view: NoteView, family: string | null, globalTextFamily: string | null): void {
    if (family) {
      view.contentEl.style.setProperty(FONT_TEXT, noteTextStack(family, globalTextFamily));
    } else {
      this.removeNote(view);
    }
  }

  removeNote(view: NoteView): void {
    view.contentEl.style.removeProperty(FONT_TEXT);
  }

  applyNoteSize(view: NoteView, size: number | null): void {
    const validSize = validateNoteFontSize(size);
    if (validSize === null) {
      view.contentEl.classList.remove("frontyp-note-size");
      view.contentEl.style.removeProperty("--frontyp-note-size");
    } else {
      view.contentEl.style.setProperty("--frontyp-note-size", `${validSize}px`);
      view.contentEl.classList.add("frontyp-note-size");
    }
  }

  restoreAll(): void {
    this.restoreRole("text");
    this.restoreRole("interface");
  }
}
