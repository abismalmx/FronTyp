import { describe, expect, it } from "vitest";
import { cssQuote, hasControlChars, isSafeFamilyName, noteTextStack } from "../src/css";
import { FontError } from "../src/types";

describe("cssQuote", () => {
  it("quotes a simple family", () => {
    expect(cssQuote("Lora")).toBe('"Lora"');
  });

  it("keeps spaces inside the quotes", () => {
    expect(cssQuote("Times New Roman")).toBe('"Times New Roman"');
  });

  it("escapes double quotes", () => {
    expect(cssQuote('He said "hi"')).toBe('"He said \\"hi\\""');
  });

  it("escapes backslashes", () => {
    expect(cssQuote("a\\b")).toBe('"a\\\\b"');
  });

  it("escapes backslashes before quotes", () => {
    expect(cssQuote('a\\"b')).toBe('"a\\\\\\"b"');
  });

  it("rejects control characters", () => {
    for (const code of [0, 1, 10, 13, 31, 127]) {
      const family = "Bad" + String.fromCharCode(code) + "Name";
      expect(hasControlChars(family)).toBe(true);
      expect(isSafeFamilyName(family)).toBe(false);
      expect(() => cssQuote(family)).toThrow(FontError);
    }
  });

  it("rejects empty and whitespace-only families", () => {
    expect(() => cssQuote("")).toThrow(FontError);
    expect(() => cssQuote("   ")).toThrow(FontError);
    expect(isSafeFamilyName("")).toBe(false);
  });

  it("reports the invalid-family code", () => {
    try {
      cssQuote("");
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(FontError);
      expect((error as FontError).code).toBe("invalid-family");
    }
  });
});

describe("isSafeFamilyName", () => {
  it("accepts normal families", () => {
    expect(isSafeFamilyName("Lora")).toBe(true);
    expect(isSafeFamilyName("Noto Sans")).toBe(true);
    expect(isSafeFamilyName('Quote"Family')).toBe(true);
  });
});

describe("noteTextStack", () => {
  it("builds the full composite with a global text font", () => {
    expect(noteTextStack("Lora", "Inter")).toBe(
      '"Lora", "Inter", var(--font-text-theme), var(--font-default)'
    );
  });

  it("builds the composite without a global text font", () => {
    expect(noteTextStack("Lora", null)).toBe(
      '"Lora", var(--font-text-theme), var(--font-default)'
    );
  });

  it("escapes families with quotes and spaces", () => {
    expect(noteTextStack('He said "hi"', "Times New Roman")).toBe(
      '"He said \\"hi\\"", "Times New Roman", var(--font-text-theme), var(--font-default)'
    );
  });

  it("never sets theme or default variables as properties", () => {
    const stack = noteTextStack("Lora", null);
    expect(stack).toContain("var(--font-text-theme)");
    expect(stack).toContain("var(--font-default)");
    expect(stack.startsWith('"Lora"')).toBe(true);
  });
});
