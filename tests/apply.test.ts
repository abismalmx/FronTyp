// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { applyGlobalOverride, captureOriginalOverrides, FontApplier } from "../src/apply";
import { FONT_INTERFACE_OVERRIDE, FONT_TEXT, FONT_TEXT_OVERRIDE } from "../src/css";
import { validateNoteFontSize } from "../src/types";

let body: HTMLElement;

beforeEach(() => {
  document.body.style.cssText = "";
  document.body.innerHTML = "";
  body = document.body;
});

function makeView(): { contentEl: HTMLElement } {
  const contentEl = document.createElement("div");
  body.appendChild(contentEl);
  return { contentEl };
}

describe("captureOriginalOverrides", () => {
  it("returns null when no inline values exist", () => {
    expect(captureOriginalOverrides(body)).toEqual({ text: null, interface: null });
  });

  it("captures existing inline values and priority", () => {
    body.style.setProperty(FONT_TEXT_OVERRIDE, '"Arial"', "important");
    body.style.setProperty(FONT_INTERFACE_OVERRIDE, '"Inter"');
    expect(captureOriginalOverrides(body)).toEqual({
      text: { value: '"Arial"', priority: "important" },
      interface: { value: '"Inter"', priority: "" },
    });
  });
});

describe("FontApplier global roles", () => {
  it("restores the captured value and priority when a mirrored role is reset", () => {
    body.style.setProperty(FONT_TEXT_OVERRIDE, '"Original Text"', "important");
    const original = captureOriginalOverrides(body).text;
    applyGlobalOverride(body, FONT_TEXT_OVERRIDE, "Lora", original);
    expect(body.style.getPropertyValue(FONT_TEXT_OVERRIDE)).toBe('"Lora"');
    applyGlobalOverride(body, FONT_TEXT_OVERRIDE, null, original);
    expect(body.style.getPropertyValue(FONT_TEXT_OVERRIDE)).toBe('"Original Text"');
    expect(body.style.getPropertyPriority(FONT_TEXT_OVERRIDE)).toBe("important");
  });

  it("does not apply anything on construction", () => {
    new FontApplier(body);
    expect(body.style.getPropertyValue(FONT_TEXT_OVERRIDE)).toBe("");
    expect(body.style.getPropertyValue(FONT_INTERFACE_OVERRIDE)).toBe("");
  });

  it("sets the quoted family on body for each role independently", () => {
    const applier = new FontApplier(body);
    applier.applyGlobal("text", "Lora");
    applier.applyGlobal("interface", "Inter");
    expect(body.style.getPropertyValue(FONT_TEXT_OVERRIDE)).toBe('"Lora"');
    expect(body.style.getPropertyValue(FONT_INTERFACE_OVERRIDE)).toBe('"Inter"');
  });

  it("restores the original inline value when resetting a role", () => {
    body.style.setProperty(FONT_TEXT_OVERRIDE, '"Original Text"');
    body.style.setProperty(FONT_INTERFACE_OVERRIDE, '"Original UI"', "important");
    const applier = new FontApplier(body);
    applier.applyGlobal("text", "Lora");
    applier.applyGlobal("interface", "Inter");
    applier.applyGlobal("text", null);
    applier.applyGlobal("interface", null);
    expect(body.style.getPropertyValue(FONT_TEXT_OVERRIDE)).toBe('"Original Text"');
    expect(body.style.getPropertyValue(FONT_INTERFACE_OVERRIDE)).toBe('"Original UI"');
    expect(body.style.getPropertyPriority(FONT_INTERFACE_OVERRIDE)).toBe("important");
  });

  it("removes the property when there was no original value", () => {
    const applier = new FontApplier(body);
    applier.applyGlobal("text", "Lora");
    applier.restoreRole("text");
    expect(body.style.getPropertyValue(FONT_TEXT_OVERRIDE)).toBe("");
  });

  it("restoreAll resets both roles", () => {
    const applier = new FontApplier(body);
    applier.applyGlobal("text", "Lora");
    applier.applyGlobal("interface", "Inter");
    applier.restoreAll();
    expect(body.style.getPropertyValue(FONT_TEXT_OVERRIDE)).toBe("");
    expect(body.style.getPropertyValue(FONT_INTERFACE_OVERRIDE)).toBe("");
  });

  it("never touches theme or default font variables", () => {
    body.style.setProperty("--font-default", '"Default"');
    body.style.setProperty("--default-font", '"Default"');
    body.style.setProperty("--font-text-theme", '"Theme"');
    const applier = new FontApplier(body);
    applier.applyGlobal("text", "Lora");
    applier.applyGlobal("interface", "Inter");
    applier.restoreAll();
    expect(body.style.getPropertyValue("--font-default")).toBe('"Default"');
    expect(body.style.getPropertyValue("--default-font")).toBe('"Default"');
    expect(body.style.getPropertyValue("--font-text-theme")).toBe('"Theme"');
  });
});

describe("FontApplier per-note", () => {
  it("sets the full --font-text composite on the note container", () => {
    const applier = new FontApplier(body);
    const view = makeView();
    applier.applyNote(view, "Lora", null);
    expect(view.contentEl.style.getPropertyValue(FONT_TEXT)).toBe(
      '"Lora", var(--font-text-theme), var(--font-default)'
    );
    expect(view.contentEl.style.getPropertyValue(FONT_TEXT_OVERRIDE)).toBe("");
  });

  it("includes the global text family in the composite when present", () => {
    const applier = new FontApplier(body);
    const view = makeView();
    applier.applyGlobal("text", "Inter");
    applier.applyNote(view, "Lora", "Inter");
    expect(view.contentEl.style.getPropertyValue(FONT_TEXT)).toBe(
      '"Lora", "Inter", var(--font-text-theme), var(--font-default)'
    );
  });

  it("removes the composite when the note font is cleared", () => {
    const applier = new FontApplier(body);
    const view = makeView();
    applier.applyNote(view, "Lora", null);
    applier.applyNote(view, null, null);
    expect(view.contentEl.style.getPropertyValue(FONT_TEXT)).toBe("");
    applier.applyNote(view, "Lora", null);
    applier.removeNote(view);
    expect(view.contentEl.style.getPropertyValue(FONT_TEXT)).toBe("");
  });

  it("does not leak the note font to other containers or body", () => {
    const applier = new FontApplier(body);
    const viewA = makeView();
    const viewB = makeView();
    applier.applyNote(viewA, "Lora", null);
    expect(viewB.contentEl.style.getPropertyValue(FONT_TEXT)).toBe("");
    expect(body.style.getPropertyValue(FONT_TEXT)).toBe("");
    expect(body.style.getPropertyValue(FONT_TEXT_OVERRIDE)).toBe("");
  });
});

describe("note font size", () => {
  it("supports smaller and larger sizes independently of the note font", () => {
    const applier = new FontApplier(body);
    const view = makeView();
    const other = makeView();
    applier.applyNote(view, "Lora", null);
    for (const size of [8, 24, 48]) {
      applier.applyNoteSize(view, size);
      expect(view.contentEl.style.getPropertyValue("--frontyp-note-size")).toBe(`${size}px`);
      expect(view.contentEl.classList.contains("frontyp-note-size")).toBe(true);
    }
    applier.removeNote(view);
    expect(view.contentEl.style.getPropertyValue("--frontyp-note-size")).toBe("48px");
    expect(other.contentEl.style.getPropertyValue("--frontyp-note-size")).toBe("");
    expect(body.style.getPropertyValue("--frontyp-note-size")).toBe("");
  });

  it("cleans up on reset without changing native size or the note font", () => {
    const applier = new FontApplier(body);
    const view = makeView();
    view.contentEl.style.setProperty("--font-text-size", "19px");
    applier.applyNote(view, "Lora", null);
    applier.applyNoteSize(view, 32);
    applier.applyNoteSize(view, null);
    expect(view.contentEl.classList.contains("frontyp-note-size")).toBe(false);
    expect(view.contentEl.style.getPropertyValue("--frontyp-note-size")).toBe("");
    expect(view.contentEl.style.getPropertyValue("--font-text-size")).toBe("19px");
    expect(view.contentEl.style.getPropertyValue(FONT_TEXT)).toContain('"Lora"');
  });

  it("uses the native size for missing or invalid saved values", () => {
    for (const size of [undefined, null, "24", 0, -12, 49, NaN, Infinity]) {
      expect(validateNoteFontSize(size)).toBeNull();
    }
    expect(validateNoteFontSize(18.4)).toBe(18);
  });
});
