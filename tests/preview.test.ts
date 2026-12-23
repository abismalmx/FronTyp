import { describe, expect, it } from "vitest";
import { pickPreviewFace, pickPreviewRequest } from "../src/preview";
import type { CatalogFont, ParsedFace } from "../src/types";

const base: CatalogFont = {
  id: "lora",
  family: "Lora",
  category: "serif",
  subsets: ["latin", "latin-ext"],
  weights: [400, 700],
  styles: ["normal", "italic"],
  variable: true,
  license: "OFL-1.1",
  defSubset: "latin",
};

function face(subset: string, style: "normal" | "italic" = "normal"): ParsedFace {
  return {
    family: "Lora",
    style,
    weight: "400",
    subset,
    url: `https://fonts.gstatic.com/${subset}.woff2`,
  };
}

describe("pickPreviewRequest", () => {
  it("prefers the normal style and weight 400", () => {
    expect(pickPreviewRequest(base)).toEqual({ style: "normal", weight: 400 });
  });

  it("falls back to the first style and weight", () => {
    expect(
      pickPreviewRequest({ ...base, styles: ["italic"], weights: [300, 700] })
    ).toEqual({ style: "italic", weight: 300 });
  });

  it("returns null when the font has no selectable style", () => {
    expect(pickPreviewRequest({ ...base, styles: [] })).toBeNull();
  });
});

describe("pickPreviewFace", () => {
  it("prefers the latin subset", () => {
    expect(
      pickPreviewFace([face("cyrillic"), face("latin-ext"), face("latin")])?.subset
    ).toBe("latin");
  });

  it("falls back to latin-ext and then the first face", () => {
    expect(pickPreviewFace([face("cyrillic"), face("latin-ext")])?.subset).toBe("latin-ext");
    expect(pickPreviewFace([face("cyrillic")])?.subset).toBe("cyrillic");
  });

  it("returns null when there are no faces", () => {
    expect(pickPreviewFace([])).toBeNull();
  });
});