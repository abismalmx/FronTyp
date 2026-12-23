import { FontError } from "./types";

export const FONT_TEXT_OVERRIDE = "--font-text-override";
export const FONT_INTERFACE_OVERRIDE = "--font-interface-override";
export const FONT_TEXT = "--font-text";

export function hasControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code < 32 || code === 127) return true;
  }
  return false;
}

export function isSafeFamilyName(family: string): boolean {
  return typeof family === "string" && family.trim().length > 0 && !hasControlChars(family);
}

export function cssQuote(family: string): string {
  if (!isSafeFamilyName(family)) {
    throw new FontError("invalid-family", family);
  }
  const escaped = family.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  return `"${escaped}"`;
}

export function noteTextStack(noteFamily: string, globalTextFamily: string | null): string {
  const parts = [cssQuote(noteFamily)];
  if (globalTextFamily) {
    parts.push(cssQuote(globalTextFamily));
  }
  parts.push("var(--font-text-theme)", "var(--font-default)");
  return parts.join(", ");
}
