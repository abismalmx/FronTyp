import { describe, expect, it } from "vitest";
import type { CatalogFont, FontRecord, RequestFn, WeightSelection } from "../src/types";
import {
  buildCssUrl,
  downloadFont,
  faceFileName,
  GoogleFontsService,
  hasWoff2Signature,
  MAX_FONT_FILE_BYTES,
} from "../src/google-fonts";
import { isAllowedFontUrl, parseFontFaces, selectSubsetFaces } from "../src/css-parse";

function catalogFont(overrides: Partial<CatalogFont> = {}): CatalogFont {
  return {
    id: "lora",
    family: "Lora",
    category: "serif",
    subsets: ["latin", "latin-ext", "cyrillic"],
    weights: [400, 500, 600, 700],
    styles: ["normal", "italic"],
    variable: false,
    license: "OFL-1.1",
    defSubset: "latin",
    ...overrides,
  };
}

function selection(normal: number[], italic: number[] = []): WeightSelection {
  return { normal, italic };
}

const STATIC_CSS = `/* cyrillic */
@font-face {
  font-family: 'Lora';
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url(https://fonts.gstatic.com/s/lora/v37/cyrillic-400.woff2) format('woff2');
  unicode-range: U+0400-045F;
}
/* latin-ext */
@font-face {
  font-family: 'Lora';
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url(https://fonts.gstatic.com/s/lora/v37/latin-ext-400.woff2) format('woff2');
  unicode-range: U+0100-024F;
}
/* latin */
@font-face {
  font-family: 'Lora';
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url(https://fonts.gstatic.com/s/lora/v37/latin-400.woff2) format('woff2');
  unicode-range: U+0000-00FF;
}
`;

const STATIC_700_CSS = `/* latin-ext */
@font-face {
  font-family: 'Lora';
  font-style: normal;
  font-weight: 700;
  font-display: swap;
  src: url(https://fonts.gstatic.com/s/lora/v37/latin-ext-700.woff2) format('woff2');
  unicode-range: U+0100-024F;
}
/* latin */
@font-face {
  font-family: 'Lora';
  font-style: normal;
  font-weight: 700;
  font-display: swap;
  src: url(https://fonts.gstatic.com/s/lora/v37/latin-700.woff2) format('woff2');
  unicode-range: U+0000-00FF;
}
`;

const VARIABLE_CSS = `/* latin */
@font-face {
  font-family: 'Inter';
  font-style: normal;
  font-weight: 400 700;
  font-display: swap;
  src: url(https://fonts.gstatic.com/s/inter/v20/latin-variable.woff2) format('woff2');
  unicode-range: U+0000-00FF;
}
`;

const ITALIC_CSS = `/* latin */
@font-face {
  font-family: 'Lora';
  font-style: italic;
  font-weight: 400;
  font-display: swap;
  src: url(https://fonts.gstatic.com/s/lora/v37/latin-italic-400.woff2) format('woff2');
  unicode-range: U+0000-00FF;
}
`;

const TTF_CSS = `/* latin */
@font-face {
  font-family: 'Lora';
  font-style: normal;
  font-weight: 400;
  src: url(https://fonts.gstatic.com/s/lora/v37/latin-400.ttf) format('truetype');
}
`;

const BAD_HOST_CSS = `/* latin */
@font-face {
  font-family: 'Lora';
  font-style: normal;
  font-weight: 400;
  src: url(https://evil.example.com/latin-400.woff2) format('woff2');
}
`;

const HTTP_CSS = `/* latin */
@font-face {
  font-family: 'Lora';
  font-style: normal;
  font-weight: 400;
  src: url(http://fonts.gstatic.com/s/lora/v37/latin-400.woff2) format('woff2');
}
`;

const MALFORMED_CSS = `/* latin */
@font-face {
  font-family: 'Lora';
  font-style: normal;
  font-weight: 400;
}
/* latin */
@font-face {
  font-family: '';
  font-style: normal;
  font-weight: 400;
  src: url(https://fonts.gstatic.com/s/lora/v37/empty-family.woff2) format('woff2');
}
/* latin */
@font-face {
  font-family: 'Lora';
  font-style: oblique;
  font-weight: 400;
  src: url(https://fonts.gstatic.com/s/lora/v37/oblique.woff2) format('woff2');
}
/* latin */
@font-face {
  font-family: 'Lora';
  font-style: normal;
  font-weight: bold;
  src: url(https://fonts.gstatic.com/s/lora/v37/bold-keyword.woff2) format('woff2');
}
/* latin */
@font-face {
  font-family: 'Lora';
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url(https://fonts.gstatic.com/s/lora/v37/valid.woff2) format('woff2');
  unicode-range: U+0000-00FF;
}
`;

const DEDUP_CSS = `/* latin */
@font-face {
  font-family: 'Lora';
  font-style: normal;
  font-weight: 400;
  src: url(https://fonts.gstatic.com/s/lora/v37/same.woff2) format('woff2');
}
/* latin-ext */
@font-face {
  font-family: 'Lora';
  font-style: normal;
  font-weight: 400;
  src: url(https://fonts.gstatic.com/s/lora/v37/same.woff2) format('woff2');
}
`;

const CYRILLIC_ONLY_CSS = `/* cyrillic */
@font-face {
  font-family: 'Lora';
  font-style: normal;
  font-weight: 400;
  src: url(https://fonts.gstatic.com/s/lora/v37/cyrillic-400.woff2) format('woff2');
}
`;

function woff2Buffer(extraBytes = 8): ArrayBuffer {
  const bytes = new Uint8Array(4 + extraBytes);
  bytes.set([0x77, 0x4f, 0x46, 0x32]);
  return bytes.buffer;
}

type RouteResponse = { status?: number; text?: string; arrayBuffer?: ArrayBuffer };
type Route = RouteResponse | ((params: { url: string; headers?: Record<string, string> }) => RouteResponse);

function fakeFetcher(routes: Record<string, Route>): RequestFn {
  return async (params) => {
    const route = routes[params.url];
    if (!route) throw new Error(`Unexpected URL in test: ${params.url}`);
    const result = typeof route === "function" ? route(params) : route;
    return {
      status: result.status ?? 200,
      headers: {},
      text: result.text ?? "",
      arrayBuffer: result.arrayBuffer ?? new ArrayBuffer(0),
    };
  };
}

describe("buildCssUrl", () => {
  it("builds one URL per selected style with full ital,wght tuples (static)", () => {
    const urls = buildCssUrl(catalogFont(), selection([400, 700]));
    expect(urls).toEqual([
      "https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,700&display=swap",
    ]);
  });

  it("uses a range for variable fonts with several weights", () => {
    const urls = buildCssUrl(catalogFont({ id: "inter", family: "Inter", variable: true }), selection([400, 700]));
    expect(urls).toEqual([
      "https://fonts.googleapis.com/css2?family=Inter:ital,wght@0,400..700&display=swap",
    ]);
  });

  it("uses a single weight for variable fonts with one weight", () => {
    const urls = buildCssUrl(catalogFont({ variable: true }), selection([500]));
    expect(urls).toEqual([
      "https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,500&display=swap",
    ]);
  });

  it("builds the italic request with style index 1", () => {
    const urls = buildCssUrl(catalogFont(), selection([], [400]));
    expect(urls).toEqual([
      "https://fonts.googleapis.com/css2?family=Lora:ital,wght@1,400&display=swap",
    ]);
  });

  it("builds two requests when both styles are selected", () => {
    const urls = buildCssUrl(catalogFont(), selection([400], [400, 700]));
    expect(urls).toHaveLength(2);
    expect(urls[0]).toContain("ital,wght@0,400");
    expect(urls[1]).toContain("ital,wght@1,400;1,700");
  });

  it("encodes spaces as plus signs", () => {
    const urls = buildCssUrl(catalogFont({ family: "Times New Roman" }), selection([400]));
    expect(urls[0]).toContain("family=Times+New+Roman:");
  });

  it("sorts and deduplicates weights", () => {
    const urls = buildCssUrl(catalogFont(), selection([700, 400, 400]));
    expect(urls[0]).toContain("ital,wght@0,400;0,700");
  });

  it("returns no URLs for an empty selection", () => {
    expect(buildCssUrl(catalogFont(), selection([], []))).toEqual([]);
  });
});

describe("parseFontFaces", () => {
  it("parses static faces with subset comments", () => {
    const faces = parseFontFaces(STATIC_CSS);
    expect(faces).toHaveLength(3);
    expect(faces.map((face) => face.subset)).toEqual(["cyrillic", "latin-ext", "latin"]);
    expect(faces[2]).toMatchObject({
      family: "Lora",
      style: "normal",
      weight: "400",
      url: "https://fonts.gstatic.com/s/lora/v37/latin-400.woff2",
      unicodeRange: "U+0000-00FF",
    });
  });

  it("parses variable weight ranges", () => {
    const faces = parseFontFaces(VARIABLE_CSS);
    expect(faces).toHaveLength(1);
    expect(faces[0].weight).toBe("400 700");
  });

  it("parses italic faces", () => {
    const faces = parseFontFaces(ITALIC_CSS);
    expect(faces[0].style).toBe("italic");
  });

  it("normalizes CRLF line endings", () => {
    const faces = parseFontFaces(STATIC_CSS.replace(/\n/g, "\r\n"));
    expect(faces).toHaveLength(3);
  });

  it("rejects TTF-only responses", () => {
    expect(parseFontFaces(TTF_CSS)).toEqual([]);
  });

  it("rejects foreign hosts", () => {
    expect(parseFontFaces(BAD_HOST_CSS)).toEqual([]);
  });

  it("rejects plain HTTP", () => {
    expect(parseFontFaces(HTTP_CSS)).toEqual([]);
  });

  it("rejects malformed blocks but keeps valid ones", () => {
    const faces = parseFontFaces(MALFORMED_CSS);
    expect(faces).toHaveLength(1);
    expect(faces[0].url).toContain("valid.woff2");
  });

  it("deduplicates faces by URL", () => {
    expect(parseFontFaces(DEDUP_CSS)).toHaveLength(1);
  });

  it("returns nothing for empty or unrelated CSS", () => {
    expect(parseFontFaces("")).toEqual([]);
    expect(parseFontFaces("body { color: red; }")).toEqual([]);
  });
});

describe("selectSubsetFaces", () => {
  it("keeps latin and latin-ext only", () => {
    const selected = selectSubsetFaces(parseFontFaces(STATIC_CSS), "latin");
    expect(selected.map((face) => face.subset)).toEqual(["latin-ext", "latin"]);
  });

  it("falls back to defSubset when no latin faces exist", () => {
    const faces = parseFontFaces(CYRILLIC_ONLY_CSS);
    expect(selectSubsetFaces(faces, "latin")).toEqual([]);
    expect(selectSubsetFaces(faces, "cyrillic")).toHaveLength(1);
  });

  it("returns nothing when no subset matches", () => {
    const faces = parseFontFaces(CYRILLIC_ONLY_CSS);
    expect(selectSubsetFaces(faces, "")).toEqual([]);
  });
});

describe("isAllowedFontUrl", () => {
  it("accepts https fonts.gstatic.com woff2 URLs", () => {
    expect(isAllowedFontUrl("https://fonts.gstatic.com/s/lora/v37/latin-400.woff2")).toBe(true);
  });

  it("rejects other hosts, protocols and extensions", () => {
    expect(isAllowedFontUrl("https://evil.example.com/a.woff2")).toBe(false);
    expect(isAllowedFontUrl("http://fonts.gstatic.com/a.woff2")).toBe(false);
    expect(isAllowedFontUrl("https://fonts.gstatic.com/a.ttf")).toBe(false);
    expect(isAllowedFontUrl("https://fonts.googleapis.com/css2?family=Lora")).toBe(false);
    expect(isAllowedFontUrl("not a url")).toBe(false);
  });
});

describe("hasWoff2Signature", () => {
  it("accepts the wOF2 signature", () => {
    expect(hasWoff2Signature(woff2Buffer())).toBe(true);
  });

  it("rejects wrong or short buffers", () => {
    expect(hasWoff2Signature(new Uint8Array([0, 0, 0, 0]).buffer)).toBe(false);
    expect(hasWoff2Signature(new Uint8Array([0x77, 0x4f, 0x46]).buffer)).toBe(false);
    expect(hasWoff2Signature(new ArrayBuffer(0))).toBe(false);
  });
});

describe("faceFileName", () => {
  it("generates safe deterministic names", () => {
    expect(faceFileName({ subset: "latin", style: "normal", weight: "400" })).toBe("latin-normal-400.woff2");
    expect(faceFileName({ subset: "latin-ext", style: "italic", weight: "400 700" })).toBe("latin-ext-italic-400_700.woff2");
  });
});

describe("GoogleFontsService.downloadBinary", () => {
  const url = "https://fonts.gstatic.com/s/lora/v37/latin-400.woff2";

  it("downloads and returns a valid WOFF2", async () => {
    const buffer = woff2Buffer();
    const service = new GoogleFontsService(fakeFetcher({ [url]: { arrayBuffer: buffer } }));
    expect(await service.downloadBinary(url)).toBe(buffer);
  });

  it("rejects disallowed URLs before any request", async () => {
    const service = new GoogleFontsService(fakeFetcher({}));
    await expect(service.downloadBinary("https://evil.example.com/a.woff2")).rejects.toMatchObject({ code: "invalid-url" });
  });

  it("rejects files over the safety limit", async () => {
    const service = new GoogleFontsService(fakeFetcher({ [url]: { arrayBuffer: new ArrayBuffer(MAX_FONT_FILE_BYTES + 1) } }));
    await expect(service.downloadBinary(url)).rejects.toMatchObject({ code: "file-too-large" });
  });

  it("rejects invalid signatures", async () => {
    const service = new GoogleFontsService(fakeFetcher({ [url]: { arrayBuffer: new Uint8Array([1, 2, 3, 4]).buffer } }));
    await expect(service.downloadBinary(url)).rejects.toMatchObject({ code: "invalid-file" });
  });

  it("maps HTTP errors to network failures", async () => {
    const service = new GoogleFontsService(fakeFetcher({ [url]: { status: 404 } }));
    await expect(service.downloadBinary(url)).rejects.toMatchObject({ code: "network" });
  });
});

describe("GoogleFontsService.fetchAndParse", () => {
  it("returns latin faces for a static selection", async () => {
    const font = catalogFont();
    const url = buildCssUrl(font, selection([400]))[0];
    const service = new GoogleFontsService(fakeFetcher({ [url]: { text: STATIC_CSS } }));
    const parsed = await service.fetchAndParse(font, selection([400]));
    expect(parsed.faces.map((face) => face.subset)).toEqual(["latin-ext", "latin"]);
    expect(parsed.failedUrls).toEqual([]);
    expect(parsed.sourceUrls).toEqual([url]);
  });

  it("continues with the other style when one request fails", async () => {
    const font = catalogFont();
    const urls = buildCssUrl(font, selection([400], [400]));
    const service = new GoogleFontsService(fakeFetcher({
      [urls[0]]: { text: STATIC_CSS },
      [urls[1]]: () => { throw new Error("offline"); },
    }));
    const parsed = await service.fetchAndParse(font, selection([400], [400]));
    expect(parsed.faces.length).toBeGreaterThan(0);
    expect(parsed.failedUrls).toEqual([urls[1]]);
  });

  it("fails with network when every request fails", async () => {
    const font = catalogFont();
    const service = new GoogleFontsService(fakeFetcher({}));
    await expect(service.fetchAndParse(font, selection([400]))).rejects.toMatchObject({ code: "network" });
  });

  it("fails with invalid-css when the response has no WOFF2", async () => {
    const font = catalogFont();
    const url = buildCssUrl(font, selection([400]))[0];
    const service = new GoogleFontsService(fakeFetcher({ [url]: { text: TTF_CSS } }));
    await expect(service.fetchAndParse(font, selection([400]))).rejects.toMatchObject({ code: "invalid-css" });
  });

  it("fails with incompatible-subset when no latin coverage exists", async () => {
    const font = catalogFont();
    const url = buildCssUrl(font, selection([400]))[0];
    const service = new GoogleFontsService(fakeFetcher({ [url]: { text: CYRILLIC_ONLY_CSS } }));
    await expect(service.fetchAndParse(font, selection([400]))).rejects.toMatchObject({ code: "incompatible-subset" });
  });

  it("retries without the User-Agent header when the first attempt is rejected", async () => {
    const font = catalogFont();
    const calls: Array<Record<string, string> | undefined> = [];
    const service = new GoogleFontsService(async (params) => {
      calls.push(params.headers);
      if (params.headers?.["User-Agent"]) throw new Error("header rejected");
      return { status: 200, headers: {}, text: STATIC_CSS, arrayBuffer: new ArrayBuffer(0) };
    });
    const parsed = await service.fetchAndParse(font, selection([400]));
    expect(parsed.faces).toHaveLength(2);
    expect(calls).toHaveLength(2);
    expect(calls[0]?.["User-Agent"]).toBeTruthy();
    expect(calls[1]?.["User-Agent"]).toBeUndefined();
  });

  it("rejects an empty selection", async () => {
    const service = new GoogleFontsService(fakeFetcher({}));
    await expect(service.fetchAndParse(catalogFont(), selection([], []))).rejects.toMatchObject({ code: "no-weights" });
  });
});

describe("downloadFont", () => {
  function routesFor(font: CatalogFont, weights: number[]): Record<string, Route> {
    const cssUrl = buildCssUrl(font, selection(weights))[0];
    const css = weights.map((weight) =>
      weight === 400 ? STATIC_CSS : STATIC_700_CSS
    ).join("\n");
    const routes: Record<string, Route> = { [cssUrl]: { text: css } };
    for (const weight of weights) {
      for (const subset of ["latin", "latin-ext"]) {
        routes[`https://fonts.gstatic.com/s/lora/v37/${subset}-${weight}.woff2`] = { arrayBuffer: woff2Buffer() };
      }
    }
    return routes;
  }

  it("downloads all selected faces and builds the record", async () => {
    const font = catalogFont();
    const service = new GoogleFontsService(fakeFetcher(routesFor(font, [400, 700])));
    const progress: Array<[number, number]> = [];
    const result = await downloadFont(service, font, selection([400, 700]), null, {
      onProgress: (done, total) => progress.push([done, total]),
    });
    expect(result.record.id).toBe("lora");
    expect(result.record.family).toBe("Lora");
    expect(result.record.faces).toHaveLength(4);
    expect(result.binaries.size).toBe(4);
    expect(result.record.faces.map((face) => face.file)).toContain("latin-normal-700.woff2");
    expect(progress[0]).toEqual([0, 4]);
    expect(progress[progress.length - 1]).toEqual([4, 4]);
    expect(result.record.sourceUrl).toContain("fonts.googleapis.com");
    expect(result.record.downloadedAt).toBeTruthy();
  });

  it("skips faces already present in the existing record (add weights)", async () => {
    const font = catalogFont();
    const existing: FontRecord = {
      version: 1,
      id: "lora",
      family: "Lora",
      category: "serif",
      license: "OFL-1.1",
      sourceUrl: "https://fonts.googleapis.com/css2?family=Lora",
      downloadedAt: "2026-01-01T00:00:00.000Z",
      faces: [
        { file: "latin-normal-400.woff2", subset: "latin", style: "normal", weight: "400" },
      ],
    };
    const service = new GoogleFontsService(fakeFetcher(routesFor(font, [400, 700])));
    const result = await downloadFont(service, font, selection([400, 700]), existing);
    expect(result.binaries.size).toBe(3);
    expect(result.record.faces).toHaveLength(4);
    expect(result.record.faces[0].file).toBe("latin-normal-400.woff2");
  });

  it("uses one variable-range file when the font is variable", async () => {
    const font = catalogFont({ id: "inter", family: "Inter", variable: true });
    const cssUrl = buildCssUrl(font, selection([400, 700]))[0];
    const service = new GoogleFontsService(fakeFetcher({
      [cssUrl]: { text: VARIABLE_CSS },
      "https://fonts.gstatic.com/s/inter/v20/latin-variable.woff2": { arrayBuffer: woff2Buffer() },
    }));
    const result = await downloadFont(service, font, selection([400, 700]), null);
    expect(result.binaries.size).toBe(1);
    expect(result.record.faces[0].file).toBe("latin-normal-400_700.woff2");
    expect(result.record.faces[0].weight).toBe("400 700");
  });

  it("stops after the in-flight request when cancelled", async () => {
    const font = catalogFont();
    const service = new GoogleFontsService(fakeFetcher(routesFor(font, [400, 700])));
    let calls = 0;
    await expect(
      downloadFont(service, font, selection([400, 700]), null, {
        isCancelled: () => calls++ >= 1,
      })
    ).rejects.toMatchObject({ code: "cancelled" });
  });

  it("reports partial style failures without failing the download", async () => {
    const font = catalogFont();
    const urls = buildCssUrl(font, selection([400], [400]));
    const routes: Record<string, Route> = {
      [urls[0]]: { text: STATIC_CSS },
      [urls[1]]: { status: 500 },
      "https://fonts.gstatic.com/s/lora/v37/latin-400.woff2": { arrayBuffer: woff2Buffer() },
      "https://fonts.gstatic.com/s/lora/v37/latin-ext-400.woff2": { arrayBuffer: woff2Buffer() },
    };
    const service = new GoogleFontsService(fakeFetcher(routes));
    const result = await downloadFont(service, font, selection([400], [400]), null);
    expect(result.failedUrls).toEqual([urls[1]]);
    expect(result.record.faces).toHaveLength(2);
  });
});
