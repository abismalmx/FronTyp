import type { AdapterLike, FontFaceData, FontRecord } from "./types";
import { FontError } from "./types";
import { isSafeFamilyName } from "./css";

const ID_RE = /^[a-z0-9-]+$/;
const FILE_RE = /^[a-z0-9._-]+$/;
const WEIGHT_RE = /^\d{3}(?: \d{3})?$/;

export function isValidFace(value: unknown): value is FontFaceData {
  if (typeof value !== "object" || value === null) return false;
  const face = value as Record<string, unknown>;
  if (typeof face.file !== "string" || !FILE_RE.test(face.file)) return false;
  if (typeof face.subset !== "string" || face.subset.length === 0) return false;
  if (face.style !== "normal" && face.style !== "italic") return false;
  if (typeof face.weight !== "string" || !WEIGHT_RE.test(face.weight)) return false;
  if (face.unicodeRange !== undefined && typeof face.unicodeRange !== "string") return false;
  return true;
}

export function isValidRecord(value: unknown): value is FontRecord {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  if (record.version !== 1) return false;
  if (typeof record.id !== "string" || !ID_RE.test(record.id)) return false;
  if (typeof record.family !== "string" || !isSafeFamilyName(record.family)) return false;
  if (typeof record.category !== "string") return false;
  if (typeof record.license !== "string") return false;
  if (typeof record.sourceUrl !== "string") return false;
  if (typeof record.downloadedAt !== "string") return false;
  if (!Array.isArray(record.faces) || record.faces.length === 0) return false;
  return record.faces.every(isValidFace);
}

export class CacheService {
  readonly root: string;
  private adapter: AdapterLike;
  private records = new Map<string, FontRecord>();

  constructor(adapter: AdapterLike, configDir: string) {
    this.adapter = adapter;
    this.root = `${configDir}/fonts/frontyp`;
  }

  async scan(): Promise<string[]> {
    this.records.clear();
    const invalid: string[] = [];
    if (!(await this.adapter.exists(this.root))) return invalid;
    const listing = await this.adapter.list(this.root);
    for (const folder of listing.folders) {
      const id = folder.slice(this.root.length + 1);
      if (!ID_RE.test(id)) {
        invalid.push(id);
        continue;
      }
      const record = await this.readRecord(id);
      if (record) {
        this.records.set(id, record);
      } else {
        invalid.push(id);
      }
    }
    return invalid;
  }

  private async readRecord(id: string): Promise<FontRecord | null> {
    try {
      const dir = `${this.root}/${id}`;
      const manifestPath = `${dir}/manifest.json`;
      if (!(await this.adapter.exists(manifestPath))) return null;
      const raw: unknown = JSON.parse(await this.adapter.read(manifestPath));
      if (!isValidRecord(raw) || raw.id !== id) return null;
      for (const face of raw.faces) {
        if (!(await this.adapter.exists(`${dir}/${face.file}`))) return null;
      }
      return raw;
    } catch {
      return null;
    }
  }

  async list(): Promise<FontRecord[]> {
    return this.all();
  }

  all(): FontRecord[] {
    return [...this.records.values()].sort((a, b) => a.family.localeCompare(b.family));
  }

  get(id: string): FontRecord | undefined {
    return this.records.get(id);
  }

  getByFamily(family: string): FontRecord | undefined {
    for (const record of this.records.values()) {
      if (record.family === family) return record;
    }
    return undefined;
  }

  async save(record: FontRecord, binaries: Map<string, ArrayBuffer>): Promise<void> {
    const candidate: unknown = record;
    if (!isValidRecord(candidate)) throw new FontError("invalid-record", record.id);
    const dir = `${this.root}/${record.id}`;
    if (!(await this.adapter.exists(this.root))) await this.adapter.mkdir(this.root);
    if (!(await this.adapter.exists(dir))) await this.adapter.mkdir(dir);
    const written: string[] = [];
    try {
      for (const [file, data] of binaries) {
        if (!FILE_RE.test(file)) throw new FontError("invalid-record", file);
        const finalPath = `${dir}/${file}`;
        if (await this.adapter.exists(finalPath)) continue;
        const tmpPath = `${finalPath}.tmp`;
        await this.adapter.writeBinary(tmpPath, data);
        await this.adapter.rename(tmpPath, finalPath);
        written.push(finalPath);
      }
      await this.adapter.write(`${dir}/manifest.json`, JSON.stringify(record, null, 2));
    } catch (error) {
      for (const path of written) {
        try {
          await this.adapter.remove(path);
        } catch {
          // Keep the original write error; rollback is best effort.
        }
      }
      try {
        const listing = await this.adapter.list(dir);
        for (const file of listing.files) {
          if (file.endsWith(".tmp")) await this.adapter.remove(file);
        }
      } catch {
        // Keep the original write error if temporary-file cleanup also fails.
      }
      if (error instanceof FontError) throw error;
      throw new FontError("write-failed", record.id);
    }
    this.records.set(record.id, record);
    await this.pruneOrphans(dir, record);
  }

  private async pruneOrphans(dir: string, record: FontRecord): Promise<void> {
    try {
      const keep = new Set(record.faces.map((face) => `${dir}/${face.file}`));
      keep.add(`${dir}/manifest.json`);
      const listing = await this.adapter.list(dir);
      for (const file of listing.files) {
        if (!keep.has(file)) {
          try {
            await this.adapter.remove(file);
          } catch {
            // An undeletable orphan should not prevent other files from being pruned.
          }
        }
      }
    } catch {
      // Pruning is best effort; the saved manifest remains usable.
    }
  }

  async delete(id: string): Promise<void> {
    if (!ID_RE.test(id)) throw new FontError("invalid-record", id);
    const dir = `${this.root}/${id}`;
    if (await this.adapter.exists(dir)) await this.adapter.rmdir(dir, true);
    this.records.delete(id);
  }

  async sizeOf(id: string): Promise<number> {
    const dir = `${this.root}/${id}`;
    let total = 0;
    try {
      const listing = await this.adapter.list(dir);
      for (const file of listing.files) {
        const stat = await this.adapter.stat(file);
        if (stat && stat.type === "file") total += stat.size;
      }
    } catch {
      // Size reporting is best effort; treat unreadable cache data as zero bytes.
    }
    return total;
  }

  async totalBytes(): Promise<number> {
    let total = 0;
    for (const id of this.records.keys()) {
      total += await this.sizeOf(id);
    }
    return total;
  }
}
