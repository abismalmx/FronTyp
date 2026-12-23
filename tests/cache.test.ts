import { describe, expect, it } from "vitest";
import type { AdapterLike, FileStats, FontFaceData, FontRecord } from "../src/types";
import { FontError } from "../src/types";
import { CacheService, isValidRecord } from "../src/cache";

class MemoryAdapter implements AdapterLike {
  files = new Map<string, string | ArrayBuffer>();
  folders = new Set<string>();
  failWrite: ((path: string) => boolean) | null = null;
  failRename = false;

  async exists(path: string): Promise<boolean> {
    return this.files.has(path) || this.folders.has(path);
  }

  async mkdir(path: string): Promise<void> {
    this.folders.add(path);
    let parent = path.slice(0, path.lastIndexOf("/"));
    while (parent.length > 0) {
      this.folders.add(parent);
      parent = parent.slice(0, parent.lastIndexOf("/"));
    }
  }

  async read(path: string): Promise<string> {
    const value = this.files.get(path);
    if (typeof value !== "string") throw new Error(`Not found: ${path}`);
    return value;
  }

  async write(path: string, data: string): Promise<void> {
    if (this.failWrite?.(path)) throw new Error(`Disk full: ${path}`);
    this.files.set(path, data);
  }

  async readBinary(path: string): Promise<ArrayBuffer> {
    const value = this.files.get(path);
    if (!(value instanceof ArrayBuffer)) throw new Error(`Not found: ${path}`);
    return value;
  }

  async writeBinary(path: string, data: ArrayBuffer): Promise<void> {
    if (this.failWrite?.(path)) throw new Error(`Disk full: ${path}`);
    this.files.set(path, data);
  }

  async remove(path: string): Promise<void> {
    this.files.delete(path);
  }

  async rename(oldPath: string, newPath: string): Promise<void> {
    if (this.failRename) throw new Error("Rename failed");
    const value = this.files.get(oldPath);
    if (value === undefined) throw new Error(`Not found: ${oldPath}`);
    this.files.set(newPath, value);
    this.files.delete(oldPath);
  }

  async rmdir(path: string, recursive: boolean): Promise<void> {
    const children = [...this.files.keys(), ...this.folders].filter(
      (key) => key.startsWith(`${path}/`)
    );
    if (!recursive && children.length > 0) throw new Error("Directory not empty");
    for (const key of children) {
      this.files.delete(key);
      this.folders.delete(key);
    }
    this.folders.delete(path);
  }

  async stat(path: string): Promise<FileStats | null> {
    const value = this.files.get(path);
    if (value !== undefined) {
      return {
        type: "file",
        size: typeof value === "string" ? value.length : value.byteLength,
        ctime: 0,
        mtime: 0,
      };
    }
    if (this.folders.has(path)) return { type: "folder", size: 0, ctime: 0, mtime: 0 };
    return null;
  }

  async list(path: string): Promise<{ files: string[]; folders: string[] }> {
    const prefix = `${path}/`;
    const files: string[] = [];
    const folders: string[] = [];
    for (const key of this.files.keys()) {
      if (key.startsWith(prefix) && !key.slice(prefix.length).includes("/")) files.push(key);
    }
    for (const key of this.folders) {
      if (key.startsWith(prefix) && !key.slice(prefix.length).includes("/")) folders.push(key);
    }
    return { files, folders };
  }
}

function makeFaces(): FontFaceData[] {
  return [
    {
      file: "latin-normal-400.woff2",
      subset: "latin",
      style: "normal",
      weight: "400",
      unicodeRange: "U+0000-00FF",
    },
  ];
}

function makeRecord(id = "lora", family = "Lora"): FontRecord {
  return {
    version: 1,
    id,
    family,
    category: "serif",
    license: "OFL-1.1",
    sourceUrl: "https://fonts.googleapis.com/css2?family=Lora",
    downloadedAt: "2026-12-05T00:00:00.000Z",
    faces: makeFaces(),
  };
}

function binaries(): Map<string, ArrayBuffer> {
  return new Map([["latin-normal-400.woff2", new Uint8Array([0x77, 0x4f, 0x46, 0x32, 1, 2]).buffer]]);
}

const CONFIG_DIR = ".obsidian";
const ROOT = ".obsidian/fonts/frontyp";

describe("CacheService", () => {
  it("uses the vault config dir for the cache root", () => {
    const cache = new CacheService(new MemoryAdapter(), CONFIG_DIR);
    expect(cache.root).toBe(ROOT);
  });

  it("saves binaries and the manifest, then lists and gets the record", async () => {
    const adapter = new MemoryAdapter();
    const cache = new CacheService(adapter, CONFIG_DIR);
    const record = makeRecord();
    await cache.save(record, binaries());
    expect(await adapter.exists(`${ROOT}/lora/latin-normal-400.woff2`)).toBe(true);
    expect(await adapter.exists(`${ROOT}/lora/manifest.json`)).toBe(true);
    expect(cache.get("lora")).toEqual(record);
    expect(await cache.list()).toEqual([record]);
    expect(await adapter.exists(`${ROOT}/lora/latin-normal-400.woff2.tmp`)).toBe(false);
  });

  it("scans valid records and reports invalid directories", async () => {
    const adapter = new MemoryAdapter();
    const first = new CacheService(adapter, CONFIG_DIR);
    await first.save(makeRecord(), binaries());
    await first.save(makeRecord("inter", "Inter"), new Map([["latin-normal-400.woff2", new ArrayBuffer(4)]]));
    await adapter.mkdir(`${ROOT}/Bad_ID`);
    await adapter.write(`${ROOT}/Bad_ID/manifest.json`, "{}");
    await adapter.mkdir(`${ROOT}/broken`);
    await adapter.write(`${ROOT}/broken/manifest.json`, "{not json");
    await adapter.mkdir(`${ROOT}/missing-file`);
    await adapter.write(`${ROOT}/missing-file/manifest.json`, JSON.stringify(makeRecord("missing-file")));
    await adapter.mkdir(`${ROOT}/wrong-id`);
    await adapter.write(`${ROOT}/wrong-id/manifest.json`, JSON.stringify(makeRecord("other")));

    const cache = new CacheService(adapter, CONFIG_DIR);
    const invalid = await cache.scan();
    expect(invalid.sort()).toEqual(["Bad_ID", "broken", "missing-file", "wrong-id"]);
    expect((await cache.list()).map((record) => record.id)).toEqual(["inter", "lora"]);
  });

  it("returns an empty scan when the cache root does not exist", async () => {
    const cache = new CacheService(new MemoryAdapter(), CONFIG_DIR);
    expect(await cache.scan()).toEqual([]);
    expect(await cache.list()).toEqual([]);
    expect(await cache.totalBytes()).toBe(0);
  });

  it("rolls back new files when the manifest write fails and keeps the previous cache", async () => {
    const adapter = new MemoryAdapter();
    const cache = new CacheService(adapter, CONFIG_DIR);
    const original = makeRecord();
    await cache.save(original, binaries());
    const originalManifest = await adapter.read(`${ROOT}/lora/manifest.json`);

    adapter.failWrite = (path) => path.endsWith("manifest.json");
    const updated = makeRecord();
    updated.faces = [
      ...makeFaces(),
      { file: "latin-normal-700.woff2", subset: "latin", style: "normal", weight: "700" },
    ];
    const newBinaries = new Map([["latin-normal-700.woff2", new ArrayBuffer(6)]]);
    await expect(cache.save(updated, newBinaries)).rejects.toMatchObject({ code: "write-failed" });
    expect(await adapter.read(`${ROOT}/lora/manifest.json`)).toBe(originalManifest);
    expect(await adapter.exists(`${ROOT}/lora/latin-normal-400.woff2`)).toBe(true);
    expect(await adapter.exists(`${ROOT}/lora/latin-normal-700.woff2`)).toBe(false);
    expect(cache.get("lora")).toEqual(original);
  });

  it("cleans temporaries when rename fails", async () => {
    const adapter = new MemoryAdapter();
    const cache = new CacheService(adapter, CONFIG_DIR);
    adapter.failRename = true;
    await expect(cache.save(makeRecord(), binaries())).rejects.toMatchObject({ code: "write-failed" });
    const listing = await adapter.list(`${ROOT}/lora`);
    expect(listing.files.filter((file) => file.endsWith(".tmp"))).toEqual([]);
    expect(await adapter.exists(`${ROOT}/lora/manifest.json`)).toBe(false);
  });

  it("does not overwrite an existing binary file", async () => {
    const adapter = new MemoryAdapter();
    const cache = new CacheService(adapter, CONFIG_DIR);
    await adapter.mkdir(`${ROOT}/lora`);
    const oldContent = new Uint8Array([9, 9]).buffer;
    await adapter.writeBinary(`${ROOT}/lora/latin-normal-400.woff2`, oldContent);
    await cache.save(makeRecord(), binaries());
    expect(await adapter.readBinary(`${ROOT}/lora/latin-normal-400.woff2`)).toBe(oldContent);
  });

  it("prunes orphan files after a successful save", async () => {
    const adapter = new MemoryAdapter();
    const cache = new CacheService(adapter, CONFIG_DIR);
    await cache.save(makeRecord(), binaries());
    await adapter.writeBinary(`${ROOT}/lora/latin-normal-400_700.woff2`, new ArrayBuffer(4));
    const updated = makeRecord();
    await cache.save(updated, new Map());
    expect(await adapter.exists(`${ROOT}/lora/latin-normal-400_700.woff2`)).toBe(false);
    expect(await adapter.exists(`${ROOT}/lora/latin-normal-400.woff2`)).toBe(true);
    expect(await adapter.exists(`${ROOT}/lora/manifest.json`)).toBe(true);
  });

  it("deletes a font directory recursively", async () => {
    const adapter = new MemoryAdapter();
    const cache = new CacheService(adapter, CONFIG_DIR);
    await cache.save(makeRecord(), binaries());
    await cache.delete("lora");
    expect(cache.get("lora")).toBeUndefined();
    expect(await adapter.exists(`${ROOT}/lora`)).toBe(false);
    expect(await adapter.exists(`${ROOT}/lora/manifest.json`)).toBe(false);
    expect(await adapter.exists(`${ROOT}/lora/latin-normal-400.woff2`)).toBe(false);
  });

  it("rejects deleting invalid ids", async () => {
    const cache = new CacheService(new MemoryAdapter(), CONFIG_DIR);
    await expect(cache.delete("../evil")).rejects.toBeInstanceOf(FontError);
  });

  it("computes per-font and total sizes", async () => {
    const adapter = new MemoryAdapter();
    const cache = new CacheService(adapter, CONFIG_DIR);
    await cache.save(makeRecord(), binaries());
    const manifestSize = (await adapter.read(`${ROOT}/lora/manifest.json`)).length;
    expect(await cache.sizeOf("lora")).toBe(manifestSize + 6);
    expect(await cache.totalBytes()).toBe(manifestSize + 6);
    expect(await cache.sizeOf("absent")).toBe(0);
  });

  it("rejects invalid records", async () => {
    const cache = new CacheService(new MemoryAdapter(), CONFIG_DIR);
    const badId = makeRecord("Lora!");
    await expect(cache.save(badId, binaries())).rejects.toMatchObject({ code: "invalid-record" });
    const noFaces = { ...makeRecord(), faces: [] };
    await expect(cache.save(noFaces, binaries())).rejects.toMatchObject({ code: "invalid-record" });
    const badFile = makeRecord();
    badFile.faces = [{ ...makeFaces()[0], file: "../evil.woff2" }];
    await expect(cache.save(badFile, binaries())).rejects.toMatchObject({ code: "invalid-record" });
  });
});

describe("isValidRecord", () => {
  it("accepts a well-formed record", () => {
    expect(isValidRecord(makeRecord())).toBe(true);
  });

  it("rejects structural problems", () => {
    expect(isValidRecord(null)).toBe(false);
    expect(isValidRecord({})).toBe(false);
    expect(isValidRecord({ ...makeRecord(), version: 2 })).toBe(false);
    expect(isValidRecord({ ...makeRecord(), id: "bad id" })).toBe(false);
    expect(isValidRecord({ ...makeRecord(), family: "" })).toBe(false);
    expect(isValidRecord({ ...makeRecord(), family: "Bad" + String.fromCharCode(0) })).toBe(false);
    expect(isValidRecord({ ...makeRecord(), faces: [] })).toBe(false);
  });

  it("rejects invalid faces", () => {
    expect(isValidRecord({ ...makeRecord(), faces: [{ ...makeFaces()[0], weight: "bold" }] })).toBe(false);
    expect(isValidRecord({ ...makeRecord(), faces: [{ ...makeFaces()[0], weight: "400  700" }] })).toBe(false);
    expect(isValidRecord({ ...makeRecord(), faces: [{ ...makeFaces()[0], style: "oblique" }] })).toBe(false);
    expect(isValidRecord({ ...makeRecord(), faces: [{ ...makeFaces()[0], unicodeRange: 42 }] })).toBe(false);
    expect(isValidRecord({ ...makeRecord(), faces: [{ ...makeFaces()[0], file: "UPPER.woff2" }] })).toBe(false);
  });

  it("accepts variable weight ranges", () => {
    const record = makeRecord();
    record.faces = [{ ...makeFaces()[0], weight: "400 700" }];
    expect(isValidRecord(record)).toBe(true);
  });
});
