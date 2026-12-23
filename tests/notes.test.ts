import { describe, expect, it } from "vitest";
import type { TFile } from "obsidian";
import { FRONTMATTER_KEY, NoteFontService } from "../src/notes";
import type { NoteFontDeps } from "../src/notes";
import { FontError } from "../src/types";

function fakeFile(path: string): TFile {
  return { path, basename: path, name: path, extension: "md" } as unknown as TFile;
}

interface FakeState {
  frontmatter: Map<string, Record<string, unknown>>;
  files: TFile[];
  failWrites: boolean;
}

function makeDeps(state: FakeState): NoteFontDeps {
  return {
    metadataCache: {
      getFileCache(file: TFile) {
        const frontmatter = state.frontmatter.get(file.path);
        return frontmatter ? { frontmatter } : null;
      },
    },
    fileManager: {
      async processFrontMatter(file: TFile, fn: (frontmatter: Record<string, unknown>) => void) {
        if (state.failWrites) throw new Error("locked");
        const current = state.frontmatter.get(file.path) ?? {};
        fn(current);
        state.frontmatter.set(file.path, current);
      },
    },
    getMarkdownFiles: () => state.files,
  };
}

function makeState(): FakeState {
  const files = [fakeFile("a.md"), fakeFile("b.md"), fakeFile("c.md")];
  return {
    frontmatter: new Map([
      ["a.md", { title: "A", [FRONTMATTER_KEY]: "Lora", tags: ["x"] }],
      ["b.md", { title: "B" }],
      ["c.md", { [FRONTMATTER_KEY]: "Inter" }],
    ]),
    files,
    failWrites: false,
  };
}

describe("NoteFontService.getFamily", () => {
  it("reads the frontmatter key", () => {
    const state = makeState();
    const service = new NoteFontService(makeDeps(state));
    expect(service.getFamily(state.files[0])).toBe("Lora");
    expect(service.getFamily(state.files[1])).toBeNull();
  });

  it("trims whitespace", () => {
    const state = makeState();
    state.frontmatter.set("b.md", { [FRONTMATTER_KEY]: "  Lora  " });
    const service = new NoteFontService(makeDeps(state));
    expect(service.getFamily(state.files[1])).toBe("Lora");
  });

  it("ignores invalid values without breaking", () => {
    const state = makeState();
    const service = new NoteFontService(makeDeps(state));
    for (const value of [42, true, null, "", "   ", { family: "Lora" }, ["Lora"]]) {
      state.frontmatter.set("b.md", { [FRONTMATTER_KEY]: value });
      expect(service.getFamily(state.files[1])).toBeNull();
    }
    state.frontmatter.set("b.md", { [FRONTMATTER_KEY]: "Bad" + String.fromCharCode(0) });
    expect(service.getFamily(state.files[1])).toBeNull();
  });
});

describe("NoteFontService.setFamily / clearFamily", () => {
  it("sets the key preserving other frontmatter", async () => {
    const state = makeState();
    const service = new NoteFontService(makeDeps(state));
    await service.setFamily(state.files[1], "Lora");
    expect(state.frontmatter.get("b.md")).toEqual({ title: "B", [FRONTMATTER_KEY]: "Lora" });
    expect(state.frontmatter.get("a.md")).toEqual({ title: "A", [FRONTMATTER_KEY]: "Lora", tags: ["x"] });
  });

  it("never touches cssclasses", async () => {
    const state = makeState();
    state.frontmatter.set("b.md", { cssclasses: ["wide"] });
    const service = new NoteFontService(makeDeps(state));
    await service.setFamily(state.files[1], "Lora");
    await service.clearFamily(state.files[1]);
    expect(state.frontmatter.get("b.md")).toEqual({ cssclasses: ["wide"] });
  });

  it("clears only the frontyp-font key", async () => {
    const state = makeState();
    const service = new NoteFontService(makeDeps(state));
    await service.clearFamily(state.files[0]);
    expect(state.frontmatter.get("a.md")).toEqual({ title: "A", tags: ["x"] });
  });

  it("rejects unsafe family names", async () => {
    const state = makeState();
    const service = new NoteFontService(makeDeps(state));
    await expect(service.setFamily(state.files[1], "")).rejects.toMatchObject({ code: "invalid-family" });
    await expect(
      service.setFamily(state.files[1], "Bad" + String.fromCharCode(10))
    ).rejects.toBeInstanceOf(FontError);
  });

  it("maps write failures to frontmatter-failed", async () => {
    const state = makeState();
    state.failWrites = true;
    const service = new NoteFontService(makeDeps(state));
    await expect(service.setFamily(state.files[1], "Lora")).rejects.toMatchObject({ code: "frontmatter-failed" });
    await expect(service.clearFamily(state.files[0])).rejects.toMatchObject({ code: "frontmatter-failed" });
  });
});

describe("NoteFontService references", () => {
  it("counts and lists references per family", () => {
    const state = makeState();
    const service = new NoteFontService(makeDeps(state));
    expect(service.countReferences("Lora")).toBe(1);
    expect(service.countReferences("Inter")).toBe(1);
    expect(service.countReferences("Absent")).toBe(0);
    expect(service.getReferencingFiles("Lora").map((file) => file.path)).toEqual(["a.md"]);
  });

  it("clears references for one family only", async () => {
    const state = makeState();
    const service = new NoteFontService(makeDeps(state));
    expect(await service.clearReferences("Lora")).toBe(1);
    expect(state.frontmatter.get("a.md")).toEqual({ title: "A", tags: ["x"] });
    expect(state.frontmatter.get("c.md")).toEqual({ [FRONTMATTER_KEY]: "Inter" });
  });

  it("clears all references", async () => {
    const state = makeState();
    const service = new NoteFontService(makeDeps(state));
    expect(await service.clearAllReferences()).toBe(2);
    expect(service.countReferences("Lora")).toBe(0);
    expect(service.countReferences("Inter")).toBe(0);
    expect(state.frontmatter.get("a.md")).toEqual({ title: "A", tags: ["x"] });
  });
});
