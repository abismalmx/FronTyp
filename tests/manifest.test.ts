import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { dictionaries } from "../src/i18n";

const manifest = JSON.parse(
  readFileSync(new URL("../manifest.json", import.meta.url), "utf8")
) as { description?: string; version?: string };

describe("marketplace metadata", () => {
  it("does not mention Obsidian in the manifest description", () => {
    expect(manifest.description ?? "").not.toMatch(/obsidian/i);
  });

  it("keeps every localized plugin description free of the Obsidian name", () => {
    for (const locale of ["en", "es"] as const) {
      expect(dictionaries[locale]["plugin.description"]).not.toMatch(/obsidian/i);
    }
  });
});
