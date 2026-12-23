import { describe, expect, it, beforeEach } from "vitest";
import {
  detectLocale,
  dictionaries,
  formatBytes,
  formatDate,
  getLocale,
  localeFromLanguage,
  setLocale,
  t,
  tPlural,
  weightName,
} from "../src/i18n";
import type { TKey } from "../src/i18n";

const enKeys = Object.keys(dictionaries.en).sort();
const esKeys = Object.keys(dictionaries.es).sort();

function placeholders(value: string): string[] {
  return [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
}

describe("i18n parity", () => {
  it("has the same keys in ES and EN", () => {
    expect(esKeys).toEqual(enKeys);
  });

  it("has no empty values", () => {
    for (const locale of ["es", "en"] as const) {
      for (const key of enKeys) {
        expect(dictionaries[locale][key as TKey].trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("has the same placeholders per key in both locales", () => {
    for (const key of enKeys) {
      expect(placeholders(dictionaries.es[key as TKey])).toEqual(
        placeholders(dictionaries.en[key as TKey])
      );
    }
  });

  it("keeps plural pairs complete", () => {
    for (const key of enKeys) {
      if (key.endsWith(".one")) {
        expect(enKeys).toContain(key.replace(/\.one$/, ".other"));
      }
    }
  });
});

describe("locale detection", () => {
  it("maps language codes to locales", () => {
    expect(localeFromLanguage("es")).toBe("es");
    expect(localeFromLanguage("es-ES")).toBe("es");
    expect(localeFromLanguage("ES")).toBe("es");
    expect(localeFromLanguage("en")).toBe("en");
    expect(localeFromLanguage("en-US")).toBe("en");
    expect(localeFromLanguage("fr")).toBe("en");
    expect(localeFromLanguage(null)).toBe("en");
    expect(localeFromLanguage(undefined)).toBe("en");
    expect(localeFromLanguage("")).toBe("en");
  });
});

describe("language preference", () => {
  it("honors an explicit choice over Obsidian's language", () => {
    expect(detectLocale("en", "es")).toBe("en");
    expect(detectLocale("es", "en")).toBe("es");
  });

  it("follows Obsidian's language in automatic mode", () => {
    expect(detectLocale("auto", "es")).toBe("es");
    expect(detectLocale("auto", "es-MX")).toBe("es");
    expect(detectLocale("auto", "en")).toBe("en");
    expect(detectLocale("auto", "fr")).toBe("en");
  });
});

describe("t()", () => {
  beforeEach(() => setLocale("en"));

  it("interpolates variables", () => {
    expect(t("role.current", { family: "Lora" })).toBe("Current font: Lora");
  });

  it("leaves unknown placeholders intact", () => {
    expect(t("role.current", {})).toBe("Current font: {family}");
  });

  it("switches locale", () => {
    setLocale("es");
    expect(t("role.current", { family: "Lora" })).toBe("Fuente actual: Lora");
    expect(getLocale()).toBe("es");
    setLocale("en");
  });

  it("selects plural forms", () => {
    expect(tPlural("cache.count", 1)).toBe("1 font");
    expect(tPlural("cache.count", 3)).toBe("3 fonts");
    setLocale("es");
    expect(tPlural("cache.count", 1)).toBe("1 fuente");
    expect(tPlural("cache.count", 3)).toBe("3 fuentes");
    setLocale("en");
  });
});

describe("weightName", () => {
  it("names standard weights in both locales", () => {
    setLocale("en");
    expect(weightName(400)).toBe("Regular");
    expect(weightName(700)).toBe("Bold");
    setLocale("es");
    expect(weightName(400)).toBe("Normal");
    expect(weightName(700)).toBe("Negrita");
    expect(weightName(900)).toBe("Ultranegrita");
    setLocale("en");
  });

  it("falls back to the number for unknown weights", () => {
    expect(weightName(450)).toBe("450");
  });
});

describe("formatting", () => {
  beforeEach(() => setLocale("en"));

  it("formats bytes with units", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2 KB");
    expect(formatBytes(5 * 1024 * 1024)).toBe("5 MB");
  });

  it("formats ISO dates and passes through invalid ones", () => {
    expect(formatDate("2026-12-05T00:00:00.000Z")).toBeTruthy();
    expect(formatDate("not-a-date")).toBe("not-a-date");
  });
});
