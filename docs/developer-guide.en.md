# FronTyp — Developer guide (English)

## How to read this guide

Sections 1–4 orient you in the repository and how it runs. Sections 5–13 walk through every subsystem. Sections 14–20 cover security, platform, releases, tests, licensing, contributing and troubleshooting. `Monospace` marks paths, symbols and commands; **bold** marks UI labels or key conclusions. Every claim refers to a file in this repository.

## Table of contents

1. [Orientation](#1-orientation)
2. [Stack and repository anatomy](#2-stack-and-repository-anatomy)
3. [Build, run and test](#3-build-run-and-test)
4. [Runtime topology](#4-runtime-topology)
5. [Plugin service layer and API surface](#5-plugin-service-layer-and-api-surface)
6. [Data model](#6-data-model)
7. [Frontend and interface architecture](#7-frontend-and-interface-architecture)
8. [Core engine integration](#8-core-engine-integration)
9. [Secondary workflow subsystem](#9-secondary-workflow-subsystem)
10. [Integrations](#10-integrations)
11. [Networked subsystem internals](#11-networked-subsystem-internals)
12. [Background and maintenance subsystem](#12-background-and-maintenance-subsystem)
13. [Alternative runtime](#13-alternative-runtime)
14. [Security model](#14-security-model)
15. [Platform specifics](#15-platform-specifics)
16. [Release pipeline](#16-release-pipeline)
17. [Tests](#17-tests)
18. [Licensing and notices](#18-licensing-and-notices)
19. [Contributing](#19-contributing)
20. [Troubleshooting](#20-troubleshooting)

## 1. Orientation

FronTyp is a single-bundle Obsidian plugin written in strict TypeScript. `src/main.ts` exports `FronTypPlugin`, which composes a set of small services: `CatalogService` (bundled font search), `CacheService` (vault-side font storage), `FontLoader` (FontFace registration per document), `FontApplier` (CSS variable overrides), `NoteFontService` (frontmatter), `GoogleFontsService` (network download) and the settings/modal UI in `src/settings.ts` and `src/picker.ts`.

The plugin is **not** a desktop app, a server, an Electron integration or a system font installer. It runs entirely in Obsidian's renderer, uses only the `obsidian` API plus standard DOM/Web APIs, and has no runtime dependencies in `package.json` (all packages are development dependencies).

The recurring design bias is **mobile-first and offline-safe**: small DOM surface, 44 px touch targets, no `adoptedStyleSheets`, fonts cached inside the vault, strict validation of every path and URL, and atomic writes that keep the previous cache intact on failure.

## 2. Stack and repository anatomy

| Layer | Technology | Version / notes |
| --- | --- | --- |
| Language | TypeScript | `^6.0.3`, strict mode, `noImplicitOverride`, `noUnusedLocals`, `noUnusedParameters` |
| Runtime | Obsidian plugin API | `minAppVersion 1.5.0`; API types from `obsidian@^1.16.0` |
| Bundler | esbuild | `^0.28.2`; CJS output, browser platform, `.png` as data URL |
| Lint | ESLint + typescript-eslint | `^10.16.0` / `^8.74.0` |
| Tests | Vitest + happy-dom | `^5.1.2` / `^21.0.4`; `obsidian` aliased to a test mock |
| Catalog script | Node.js ESM | `fetch` against Fontsource API; build-time only |

```text
github/
├── manifest.json              Obsidian plugin manifest (id, name, version, minAppVersion, description, author)
├── versions.json              Obsidian version-to-minAppVersion map
├── package.json               Scripts, devDependencies, license field
├── package-lock.json          Reproducible dependency tree (npm ci)
├── tsconfig.json              Strict TypeScript config (src, tests, vitest config)
├── esbuild.config.mjs         Watch/dev and production bundle + copy of static assets to dist/
├── eslint.config.mjs          Flat ESLint config for TS and .mjs files
├── vitest.config.mts          Test include pattern and obsidian mock alias
├── styles.css                 Plugin styles built on Obsidian CSS variables
├── logo.png                   Source plugin logo
├── dist/                      Ready-to-install build output (main.js, manifest.json, styles.css, versions.json)
├── scripts/
│   └── build-catalog.mjs      Regenerates src/catalog.json from Fontsource (build-time only)
├── src/
│   ├── main.ts                Plugin entry: lifecycle, settings, commands, downloads, events, popouts
│   ├── types.ts               Shared types, defaults, FontError, PluginContext contract
│   ├── settings.ts            FronTypSettingTab: all settings sections and actions
│   ├── picker.ts              CatalogPickerModal, DownloadProgressModal, ConfirmModal, NoteFontSuggestModal
│   ├── preview.ts             FontPreviewService: on-demand FontFace previews in the picker
│   ├── catalog.ts             CatalogService: schema validation, search, lookup
│   ├── catalog.json           Bundled catalog (1,963 families, ~474 KB)
│   ├── google-fonts.ts        URL builder, CSS fetch, WOFF2 download, downloadFont orchestrator
│   ├── css-parse.ts           @font-face parser, subset selection, WOFF2 URL allow-list
│   ├── cache.ts               CacheService: scan, save with rollback, delete, size accounting
│   ├── font-loader.ts         FontLoader: per-document FontFace registration and unloading
│   ├── apply.ts               FontApplier, original override capture, popout-safe global override
│   ├── notes.ts               NoteFontService: frontyp-font frontmatter read/write/cleanup
│   ├── css.ts                 CSS escaping, family validation, --font-text stack builder
│   ├── i18n.ts                en/es dictionaries, locale detection, interpolation, plurals, formatting
│   ├── logo.png               Logo inlined into settings header by the build
│   └── assets.d.ts            Type declaration for .png imports
├── tests/
│   ├── mocks/obsidian.ts      Minimal Obsidian API mock for Vitest
│   ├── apply.test.ts          CSS overrides, popout restore, per-note stack, note size
│   ├── cache.test.ts          Cache validation, atomic save/rollback, scan, delete, sizes
│   ├── css.test.ts            CSS quoting, safety checks, composite stack
│   ├── google-fonts.test.ts   URL building, CSS parsing, allow-list, download orchestration
│   ├── i18n.test.ts           Dictionary parity, placeholders, plurals, locale detection
│   ├── notes.test.ts          Frontmatter set/clear, reference counting and cleanup
│   └── preview.test.ts        Preview request and face selection
└── docs/                      User and developer guides (EN/ES) and optimized assets
```

| Area | Runtime modules | UI / orchestration | Tests |
| --- | --- | --- | --- |
| Catalog and picker | `catalog.ts`, `preview.ts` | `picker.ts` | `preview.test.ts` |
| Download and network | `google-fonts.ts`, `css-parse.ts` | `main.ts` `startDownload` | `google-fonts.test.ts` |
| Storage | `cache.ts`, `font-loader.ts` | `main.ts` | `cache.test.ts` |
| Global roles and notes | `apply.ts`, `css.ts`, `notes.ts` | `main.ts`, `settings.ts` | `apply.test.ts`, `css.test.ts`, `notes.test.ts` |
| Settings, language, manifest description | `i18n.ts`, `types.ts` | `settings.ts`, `main.ts` | `i18n.test.ts` |

## 3. Build, run and test

Prerequisites: Node.js 18 or newer (global `fetch` is required by `scripts/build-catalog.mjs`) and npm. No system packages, native addons or platform SDKs are needed.

| Command | Effect |
| --- | --- |
| `npm ci` | Clean install from `package-lock.json` |
| `npm run dev` | esbuild watch mode; rebuilds `dist/main.js` with inline source map and copies assets on each rebuild |
| `npm run build` | `tsc --noEmit` then one production esbuild pass (minified, no source map) and asset copy |
| `npm run lint` | ESLint over the repository (ignores `dist`, `node_modules`, `coverage`) |
| `npm run typecheck` | Strict TypeScript check without emit |
| `npm run test` | `vitest run` over `tests/**/*.test.ts` |
| `npm run check` | Chained lint → typecheck → test → build; the release gate |
| `npm run catalog` | Regenerates `src/catalog.json` from Fontsource; needs network |

There is **no listening port** and no dev server. `esbuild.config.mjs` defines the entry `src/main.ts`, marks `obsidian` and `electron` as external, bundles to CommonJS for the browser platform at target `es2020`, inlines `.png` as data URLs, and copies `manifest.json`, `versions.json` and `styles.css` into `dist/`. `npm run dev` leaves the process running in watch mode.

Vitest uses the `node` environment, includes `tests/**/*.test.ts`, and aliases `obsidian` to `tests/mocks/obsidian.ts` (Notice, arrayBufferToBase64, requestUrl throw-stub, Platform, TAbstractFile, TFile, MarkdownView). DOM-dependent tests construct a `happy-dom` window and call `apply.ts` or `cache.ts` with its document or vault adapter.

## 4. Runtime topology

```text
+--------------------------------------------------------------+
| Obsidian renderer (desktop / Android WebView / iOS WebView) |
|                                                              |
|  FronTypPlugin (src/main.ts)                                 |
|    ├─ CatalogService ── src/catalog.json (bundled)           |
|    ├─ CacheService ──── vault adapter ── <configDir>/fonts/frontyp/<id>/ |
|    ├─ FontLoader ────── document.fonts (FontFace per document) |
|    ├─ FontApplier ───── document.body / note contentEl CSS vars |
|    ├─ NoteFontService ─ metadataCache + fileManager (frontmatter) |
|    ├─ GoogleFontsService ─ requestUrl (obsidian)             |
|    ├─ FronTypSettingTab ─ Settings → FronTyp                 |
|    └─ Modals ── CatalogPicker, DownloadProgress, Confirm, Suggest |
+--------------------------|-----------------------------------+
                           | HTTPS (requestUrl)
              +------------+-------------+
              | fonts.googleapis.com/css2|  CSS with @font-face
              | fonts.gstatic.com/*.woff2|  font binaries (<= 5 MB)
              +--------------------------+

Build-time only (Node.js):
  scripts/build-catalog.mjs ── https://api.fontsource.org/v1/fonts → src/catalog.json
```

The plugin operates on the main `document` plus each pop-out window's `Document`. `FontLoader` keeps a map of `Document → Map<fontId, FontFace[]>` so faces are added and removed from every known window; `FontApplier` writes inline CSS variables on each window's `body`. No background service, worker or IPC channel exists.

## 5. Plugin service layer and API surface

`FronTypPlugin` implements the `PluginContext` interface declared in `src/types.ts`, which is the internal API surface used by settings and modals:

| Member | Purpose |
| --- | --- |
| `catalog: CatalogService \| null` | Bundled catalog; `null` if validation fails at load |
| `cache: CacheService` | Scanned font records and vault cache operations |
| `loader: FontLoader` | FontFace loading/unloading per document |
| `applier: FontApplier` | Global and per-note CSS variable application |
| `notes: NoteFontService` | Frontmatter access and reference cleanup |
| `google: GoogleFontsService` | Network download service |
| `settings: FronTypSettings` | Persisted plugin settings |
| `saveSettings()` | Writes settings via `saveData` |
| `refreshSettings()` | Re-renders the open settings tab |
| `setLanguage(language)` | Validates, applies locale, localizes manifest description, saves, re-renders |
| `isDownloading()` | Blocks a second concurrent download |
| `startDownload(font, selection, target)` | Opens progress modal and runs the download pipeline |
| `applyRole(role, id, silent?)` | Applies a font to `text` or `interface`, persists, refreshes |
| `resetRole(role)` | `applyRole(role, null)` |
| `setNoteFontSize(size)` | Validates 8–48 or `null`, reapplies and saves |
| `deleteFont(id, cleanReferences)` | Resets roles using it, optionally cleans notes, deletes cache |
| `clearCache(cleanReferences)` | Resets both roles, optionally cleans all notes, deletes all fonts |
| `resetAll(cleanReferences)` | Resets note size and roles, optionally cleans notes |
| `assignNoteFont(file, family)` | Writes frontmatter and applies to matching open views |
| `removeNoteFont(file)` | Removes key and per-note override from matching views |
| `notifyError(error)` | Maps `FontError` code to a localized Notice; logs unknown errors |

Internal service contracts:

| Service | Key methods | Notes |
| --- | --- | --- |
| `CatalogService` | `search(query, category)`, `get(id)`, `findByFamily(family)`, `size`, `generatedAt` | Validates the whole catalog in the constructor; throws `FontError("catalog-invalid")` |
| `CacheService` | `scan()`, `all()`, `get`, `getByFamily`, `save`, `delete`, `sizeOf`, `totalBytes` | Root is `<configDir>/fonts/frontyp`; rolls back on failure |
| `FontLoader` | `load(record)`, `unload(id)`, `unloadAll()`, `isLoaded(id)`, `isBroken(id)`, `loadIntoNewDocuments` | Loads bytes from cache and registers FontFace objects |
| `FontApplier` | `applyGlobal(role, family)`, `restoreRole(role)`, `restoreAll()`, `applyNote`, `removeNote`, `applyNoteSize` | Captures original inline values at construction |
| `NoteFontService` | `getFamily`, `setFamily`, `clearFamily`, `countReferences`, `clearReferences`, `clearAllReferences` | Uses `processFrontMatter`; never touches `cssclasses` |
| `GoogleFontsService` | `buildCssUrl`, `fetchAndParse`, `downloadBinary`, plus `downloadFont` function | Injectable `RequestFn` for tests |

**Error contract:** failures are `FontError` instances with a `FontErrorCode` from `src/types.ts`: `network`, `no-weights`, `invalid-css`, `incompatible-subset`, `invalid-url`, `invalid-file`, `file-too-large`, `write-failed`, `cancelled`, `busy`, `load-failed`, `invalid-family`, `invalid-record`, `frontmatter-failed`, `catalog-invalid`. The UI renders `error.<code>` through `i18n.t()`; unknown errors produce `error.unknown` and are logged to the console.

## 6. Data model

### Catalog (`src/catalog.json`, schema `version: 1`)

```ts
interface Catalog { version: number; generatedAt: string; fonts: CatalogFont[] }
interface CatalogFont {
  id: string;            // ^[a-z0-9-]+$
  family: string;        // validated, CSS-safe
  category: "sans-serif" | "serif" | "display" | "handwriting" | "monospace";
  subsets: string[];     // must include latin or latin-ext
  weights: number[];     // integers 100..900
  styles: ("normal" | "italic")[];
  variable: boolean;
  license: string;       // e.g. OFL-1.1, Apache-2.0, UFL-1.0
  defSubset: string;
  lastModified?: string;
}
```

Current snapshot: 1,963 families generated `2026-12-05T17:30:11.733Z`; categories 722 sans-serif, 353 serif, 476 display, 360 handwriting, 52 monospace; 569 variable; licenses 1,923 OFL-1.1, 35 Apache-2.0, 5 UFL-1.0. `CatalogService` re-validates every entry at load and rejects duplicate IDs, bad categories, missing Latin subsets, invalid styles/weights or unsafe family names.

### Settings (`<configDir>/plugins/frontyp/data.json`, schema `version: 1`)

```ts
interface FronTypSettings {
  version: 1;
  textFontId: string | null;
  interfaceFontId: string | null;
  noteFontSize: number | null; // 8..48 or null = Obsidian default
  language: "auto" | "en" | "es";
}
```

`validateSettings()` in `src/main.ts` sanitizes loaded data: IDs must match `^[a-z0-9-]+$` or become `null`, sizes go through `validateNoteFontSize`, and languages through `validateLanguage` (unknown → `"auto"`). Missing fields fall back to `DEFAULT_SETTINGS`.

### Cached font record (`manifest.json` per font, schema `version: 1`)

```ts
interface FontRecord {
  version: 1;
  id: string;                 // folder name, ^[a-z0-9-]+$
  family: string; category: string; license: string;
  sourceUrl: string; downloadedAt: string;
  faces: Array<{
    file: string;             // ^[a-z0-9._-]+$, e.g. latin-normal-400.woff2
    subset: string; style: "normal" | "italic";
    weight: string;           // ^\d{3}( \d{3})?$ (e.g. "400" or "400 700")
    unicodeRange?: string;
  }>;
}
```

Validation lives in `isValidRecord` and `isValidFace` (`src/cache.ts`). Files are stored in `<root>/<id>/<file>`; the record is readable only if its `manifest.json` is valid and every listed face file exists.

### Note frontmatter

The only key written is `frontyp-font: "<Family>"` (`FRONTMATTER_KEY` in `src/notes.ts`). The value must pass `isSafeFamilyName`. All other keys, including `cssclasses`, are preserved by `processFrontMatter`.

### Extending safely

There are no migration runners yet; every persisted file carries `version`. To add a field, keep schema `version: 1` compatible by defaulting absent fields during validation, or bump the version and add an explicit migration step in `validateSettings` / `CacheService.scan` reading old records. Never trust on-disk values: validate regexes, ranges and family names before use. Update tests in `tests/cache.test.ts` or `tests/i18n.test.ts` when adding keys.

## 7. Frontend and interface architecture

Entry point `src/main.ts` loads settings, sets the locale, localizes the manifest description, scans the cache, loads cached fonts, applies roles, registers the settings tab and two commands, then wires workspace events through a 200 ms debounced reapply.

| UI surface | File / class | Behaviour |
| --- | --- | --- |
| Settings page | `settings.ts` `FronTypSettingTab` | Header hero with inlined logo; roles; note size slider; reset; downloaded list; per-note instructions; about; language dropdown at the bottom |
| Font picker | `picker.ts` `CatalogPickerModal` | Search with 140 ms debounce, category chips, incremental rendering in chunks of 100, on-demand previews via `IntersectionObserver`, detail view, style chips, download button disabled until selection |
| Download progress | `picker.ts` `DownloadProgressModal` | Progress count, percentage bar, cancel; closing early requests cancellation |
| Confirmations | `picker.ts` `ConfirmModal` | Destructive actions explain consequences and optionally remove frontmatter references |
| Per-note suggest | `picker.ts` `NoteFontSuggestModal` | Lists cached families plus a "Search Google Fonts…" sentinel that opens the picker |
| Previews | `preview.ts` `FontPreviewService` | Downloads a preview face for uncached families, caps concurrent requests at 3, registers temporary `FontFace` instances and clears them on close |

**State strategy:** persisted state is `settings` (data.json) and cached font records. Runtime state is held in `CatalogService` maps, `CacheService.records`, `FontLoader.documents` and `FontApplier.original`. `FronTypSettingTab.render()` increments `renderVersion` and aborts stale async renders while listing cache sizes. `setLanguage()` and role changes re-render the open tab.

**Styling:** `styles.css` uses only static CSS built on Obsidian variables (e.g. `--background-primary`, `--interactive-accent`, `--size-4-*`, `--radius-l`, `--font-ui-small`) with `.frontyp-*` classes. Responsive rules at `600px` and `480px` collapse the hero and make action buttons flexible. Focus-visible outlines are 2 px accent. `prefers-reduced-motion` disables the progress transition.

**i18n:** `src/i18n.ts` exports `dictionaries`, `detectLocale(preference, obsidianLanguage)`, `setLocale`, `getLocale`, `t`, `tPlural`, `weightName`, `formatBytes`, `formatDate`. `detectLocale` returns an explicit `en`/`es` choice, or in `auto` maps the Obsidian language (falling back to `localStorage.language` then `navigator.language`) to `es` if it starts with `es`, else `en`. `tPlural` uses `Intl.PluralRules`; dictionaries must keep identical keys and placeholders (tested).

## 8. Core engine integration

There is no third-party font engine. The rendering engine is the browser's `FontFace` API integrated through `FontLoader`:

- The plugin reads each WOFF2 file from the vault cache via `adapter.readBinary`, encodes it with `arrayBufferToBase64` and constructs `new FontFace(family, url(data:font/woff2;base64,...) format("woff2"), { style, weight, unicodeRange, display: "swap" })`.
- Loaded faces are added to each registered document's `document.fonts` set; `unload` deletes them; `unloadAll` runs on plugin unload.
- Global roles are applied by setting `--font-text-override` and `--font-interface-override` inline on `document.body`. Per-note fonts set the composite `--font-text` on the note's `contentEl` using `noteTextStack()`, which stacks note family → global text family → `var(--font-text-theme)` → `var(--font-default)`.

**Local guards:** `cssQuote()` escapes backslashes and double quotes and rejects control characters; `isSafeFamilyName()` rejects empty or control-character names; `FontApplier` snapshots original inline values and priorities so reset restores them exactly, including `!important` values.

**Obsidian API used:** `Plugin`, `PluginSettingTab`, `Setting`, `Modal`, `SuggestModal`, `Notice`, `debounce`, `getLanguage()`, `requestUrl`, `arrayBufferToBase64`, `MarkdownView`, `TFile` and types from the `obsidian` package. The bundle marks `obsidian` and `electron` external.

**Build-time asset handling:** `esbuild.config.mjs` loads `.png` with the `dataurl` loader; `src/settings.ts` imports `logoUrl from "./logo.png"` and renders it as `<img class="frontyp-hero-logo">`, so no separate image file is required at runtime.

## 9. Secondary workflow subsystem

Per-note fonts and note size are the second pillar, implemented across `src/notes.ts`, `src/apply.ts` and `src/main.ts`.

- **Read path:** `metadataCache.getFileCache(file).frontmatter["frontyp-font"]`; values are trimmed and validated with `isSafeFamilyName`; invalid values are ignored.
- **Write path:** `fileManager.processFrontMatter(file, fn)` sets or deletes only `frontyp-font`. Errors map to `FontError("frontmatter-failed")`. Unsafe family names throw `FontError("invalid-family")`.
- **Reference cleanup:** `countReferences(family)`, `getReferencingFiles(family)`, `clearReferences(family)` and `clearAllReferences()` scan Markdown files. These drive confirmation dialogs and optional cleanup on delete/clear/reset.
- **Note size bounds:** `MIN_NOTE_FONT_SIZE = 8`, `MAX_NOTE_FONT_SIZE = 48`; `validateNoteFontSize` rounds finite numbers inside the range and returns `null` otherwise. `applyNoteSize` adds `.frontyp-note-size` and sets `--frontyp-note-size` on the note view; `styles.css` maps it to `--font-text-size`, `--font-size` and `font-size` for reading and source views. Reset removes both class and property.
- **Application timing:** open views are reapplied on `file-open`, `active-leaf-change`, `layout-change` and `metadataCache` `changed` through a 200 ms debounce. If a referenced family is not cached/loaded, the per-note override is removed and a single notice per family per session is shown.
- **Pop-out windows:** `mirrorGlobalsToPopouts()` captures original inline overrides per `Document` on first sight, applies current global families through `applyGlobalOverride()`, and restores the snapshot on reset/unload. `syncDocuments()` loads cached fonts into newly discovered documents.

## 10. Integrations

| Endpoint | When | Purpose | Data sent / received |
| --- | --- | --- | --- |
| `https://fonts.googleapis.com/css2?family=...` | On font download or uncached preview | Obtain `@font-face` CSS with WOFF2 URLs | Query: family name, `ital,wght@…`, `display=swap`, optional mobile Chrome User-Agent; receives CSS |
| `https://fonts.gstatic.com/*.woff2` | Immediately after parsing CSS | Download font binaries | GET only; receives WOFF2 bytes (max 5 MB) |
| `https://api.fontsource.org/v1/fonts` | Only via `npm run catalog` at build time | Regenerate `src/catalog.json` | GET list of Fontsource font metadata |

There are **no credentials, API keys, cookies or OAuth flows**. Caching is local: CSS is not cached separately; font binaries and face metadata are stored in `<configDir>/fonts/frontyp/<id>/`. Previews fetched for picker rows live in memory (`FontPreviewService`) and are cleared when the modal closes.

## 11. Networked subsystem internals

The download pipeline is split between `src/google-fonts.ts` and `src/css-parse.ts`.

1. **Request building — `buildCssUrl(font, selection)`:** one URL per selected style. Family names are encoded (spaces → `+`). Static fonts emit `styleIndex,weight` tuples joined by `;`; variable fonts with more than one weight emit a range `styleIndex,min..max`. Normal uses style index 0, italic uses 1. Empty selection returns no URLs.
2. **CSS fetch — `fetchCss`:** requests the CSS with a modern Android Chrome User-Agent; if that request throws, retries once without a custom User-Agent. Non-200 responses map to `network`.
3. **CSS parsing — `parseFontFaces`:** normalizes CRLF, matches `@font-face` blocks with an optional subset comment (e.g. `/* latin */`), extracts `font-family`, `font-style`, `font-weight`, `unicode-range` and the first allowed `https://fonts.gstatic.com/...woff2` URL from `src`. Deduplicates by URL, rejects unsupported styles/weights, malformed blocks and foreign hosts. `selectSubsetFaces` keeps `latin` and `latin-ext`; falls back to `defSubset`; otherwise returns none.
4. **Binary download — `downloadBinary(url)`:** re-checks `isAllowedFontUrl` (HTTPS, host `fonts.gstatic.com`, path ending `.woff2`), fetches, rejects non-200, rejects buffers over `MAX_FONT_FILE_BYTES` (5 MB) and verifies the first four bytes are `wOF2`.
5. **Orchestration — `downloadFont(service, font, selection, existing, hooks)`:** skips faces already present in `existing` by `subset|style|weight` key, computes deterministic filenames `<subset>-<style>-<weight-with-underscores>.woff2`, downloads sequentially with progress hooks and cancellation checks before/after each request, merges with existing faces and builds a `version: 1` record. Failed style URLs are reported in `failedUrls` while other styles can still succeed.
6. **Storage — `CacheService.save`:** validates the record, creates directories, writes each new binary to `<file>.tmp` and renames it atomically, skips existing final files, writes `manifest.json` last, rolls back newly written files and temp files on failure, updates the in-memory map, then prunes orphan files not referenced by the record.

**Failure handling:** `startDownload` in `main.ts` guards against concurrent downloads (`downloading`), opens `DownloadProgressModal`, calls `downloadFont`, saves via `CacheService`, reloads the `FontLoader` entry, applies the role/note/cache target, notifies partial failures and always resets the flags. A `FontError("cancelled")` shows a cancellation notice; other errors go through `notifyError`.

**Key derivation/encryption:** not applicable — the subsystem stores no secrets and performs no encryption. **Testing:** `tests/google-fonts.test.ts` uses fixtures for static/variable/italic CSS, malformed and foreign blocks, limit/signature rejections, retry-without-UA, partial style failures, existing-face skipping and cancellation; `tests/cache.test.ts` covers rollback, temp cleanup, orphan pruning and validation.

## 12. Background and maintenance subsystem

There is no separate background process. Maintenance runs inside plugin lifecycle and user actions:

| Mechanism | Trigger | Effect |
| --- | --- | --- |
| Startup `cache.scan()` | `onload` | Lists `fonts/frontyp` folders, validates each `manifest.json` and face files, reports invalid folder IDs via notice (8 s) and ignores them |
| Startup font loading | `onload` | Loads every cached record into `FontLoader`; failures are notified but do not block startup |
| Workspace debounce | `file-open`, `active-leaf-change`, `layout-change`, metadata `changed` | `syncDocuments()`, `mirrorGlobalsToPopouts()`, `reapplyNoteFonts()` after 200 ms |
| Manifest description sync | DOM mutations while a settings modal is open | 100 ms timer updates the visible plugin description text between English/Spanish after language changes |
| Delete/clear cache | User confirmation | Resets affected roles, optional frontmatter cleanup, unloads faces, removes font directories, refreshes settings |
| Unload | Plugin disable/reload | Cancels debounce, disconnects observer, restores popouts and global overrides, unloads all FontFace objects, clears notices map |

Retention constants: no automatic pruning or backups exist; cache folders remain until the user deletes a font or clears the cache. Orphan files inside a valid font directory are removed only after a successful save of that record. Merge semantics for adding styles: new faces are appended to the existing record after skipping faces whose `subset|style|weight` key already exists.

## 13. Alternative runtime

FronTyp has no separate web preview, CLI mode or browser build. The alternatives are:

- **Watch mode (`npm run dev`):** esbuild rebuilds `dist/main.js` continuously with inline source maps; you still load the plugin inside Obsidian and must reload/toggle it to pick changes up.
- **Test harness:** Vitest runs the same TypeScript modules in Node with `obsidian` aliased to a mock; DOM tests use happy-dom. There is no real Obsidian UI in tests, so settings layout, modals and touch behaviour must be verified in Obsidian.
- **Catalog generator (`scripts/build-catalog.mjs`):** a Node-only ESM script with no Obsidian dependency; it uses global `fetch`, validates at least 1,000 entries, deduplicates IDs/families and writes `src/catalog.json`. Behavioural difference: it contacts Fontsource and is never bundled into the plugin.

## 14. Security model

| Asset / threat | Control | Where enforced |
| --- | --- | --- |
| Untrusted CSS URLs / SSRF | Only `https` URLs on host `fonts.gstatic.com` ending in `.woff2` are accepted; parsing only extracts matching URLs | `src/css-parse.ts` `isAllowedFontUrl`, `woff2Url`; `src/google-fonts.ts` `downloadBinary` |
| Oversized or fake font files | 5 MB cap per file; `wOF2` signature must match before acceptance | `src/google-fonts.ts` `MAX_FONT_FILE_BYTES`, `hasWoff2Signature` |
| CSS injection via family names | Control characters rejected; backslashes and quotes escaped; values always quoted | `src/css.ts` `isSafeFamilyName`, `cssQuote`; used by `apply.ts`, `google-fonts.ts`, `catalog.ts` |
| Path traversal in cache or filenames | Font IDs `^[a-z0-9-]+$`, filenames `^[a-z0-9._-]+$`, weights `^\d{3}( \d{3})?$`; temporary files use fixed suffix; prune only inside record directory | `src/cache.ts` `isValidRecord`, `save`, `delete`; `src/google-fonts.ts` `faceFileName` |
| Partial/corrupted writes | Binaries written to `.tmp` then renamed; manifest written last; rollback removes new files and temp files on failure | `src/cache.ts` `save` |
| Accidental modification of notes | Only `frontyp-font` is set/deleted through `processFrontMatter`; family names validated; `cssclasses` untouched | `src/notes.ts` `NoteFontService` |
| Lost original theme overrides | Original inline values/priorities captured and restored on reset/unload, including pop-outs | `src/apply.ts` `captureOriginalOverrides`, `applyGlobalOverride`; `src/main.ts` `restorePopouts` |
| Remote code or telemetry | No `eval`/dynamic script tags/remote HTML; network limited to font endpoints; no analytics | Whole `src/`; audit endpoints in `src/google-fonts.ts`, `src/preview.ts` |
| Broken CSS on older mobile WebViews | No `adoptedStyleSheets`; `FontFace` + inline CSS variables; static stylesheet only | `src/font-loader.ts`, `src/apply.ts`, `styles.css` |

**Known trade-offs:** font authenticity relies on the `wOF2` magic plus HTTPS to `fonts.gstatic.com`, not on a cryptographic signature or hash; the catalog snapshot is trusted because it is bundled at build time (regenerate via `npm run catalog` only from trusted networks); the User-Agent header sent to Google Fonts is a static modern mobile Chrome string used only to obtain WOFF2 CSS; there is no sandbox for the Obsidian plugin itself beyond Obsidian's plugin model. No secrets, keys, tokens or credentials are stored in the repository or in plugin data.

## 15. Platform specifics

- **Mobile and desktop:** `manifest.json` declares `"isDesktopOnly": false` and `"minAppVersion": "1.5.0"`. The plugin avoids Node/Electron APIs in runtime code and uses Obsidian's `requestUrl` and vault adapter.
- **Touch and layout:** `styles.css` enforces 44 px minimum heights in mobile-oriented blocks and stacks modal/settings layouts at `600px`/`480px`; settings logo scales from 96 px to 72 px below 600 px.
- **Pop-out windows:** `Document` instances are tracked explicitly; `FontLoader.loadIntoNewDocuments` registers new documents and loads cached fonts into them; `applyGlobalOverride` and `restorePopouts` handle their `body` variables.
- **Android/iOS verification:** automated tests cannot open Obsidian on a device; real-device mobile verification is explicitly pending in the README and user guide.
- **Packaging/signing:** the plugin is plain JavaScript/CSS/JSON; there is no native binary, keystore or code-signing step in this repository. Never commit signing keys, keystores, `.env` files or credentials. If a future distribution requires a signed artifact, generate and store keys outside the repository.

## 16. Release pipeline

There is no CI workflow in this repository; releases are produced locally in order:

1. Update the version in **all** places: `manifest.json` (`version`), `package.json` (`version`), `package-lock.json` (root `version` and `packages[""] .version`) and add the new `versions.json` entry mapping plugin version to `minAppVersion` (currently `"1.0.1": "1.5.0"`, keeping earlier entries).
2. Run `npm ci` and `npm run check` (lint, typecheck, 120 tests, production build).
3. Verify `dist/manifest.json` and `dist/versions.json` match the intended version, and that `dist/main.js` embeds the current `src/logo.png` and current catalog.
4. Release artifacts are the files in `dist/`: `main.js`, `manifest.json`, `styles.css` and `versions.json`. Attach them to the release or copy them into a vault at `<configDir>/plugins/frontyp/`.
5. Note that `manifest.json` `description` is English on disk; at runtime FronTyp updates `this.manifest.description` (and the registered manifests map entry when distinct) and syncs the visible description in the community plugins settings DOM according to the active language. The localized description lives in `src/i18n.ts` `plugin.description`.

`.gitignore` excludes `node_modules/`, coverage, logs, `.env*`, editor folders and tooling artifacts. `dist/` is tracked on purpose so the repository ships ready-to-install artifacts; rerun `npm run build` and commit the updated `dist/` files whenever the source changes.

## 17. Tests

| Test file | What it proves | Approach |
| --- | --- | --- |
| `tests/css.test.ts` | Quoting, escaping, control-character rejection, composite stack never sets theme variables | Pure unit tests of `src/css.ts` |
| `tests/google-fonts.test.ts` | URL building (static/variable/italic/ranges), CSS parser fixtures, subset selection, URL allow-list, WOFF2 signature, 5 MB limit, fetch retry, download orchestration, existing-face skip, cancellation, partial failure | Fixture-driven unit tests with injected `RequestFn` |
| `tests/cache.test.ts` | Cache root path, atomic save, scan invalid folders, rollback on manifest failure, temp cleanup on rename failure, existing binary preservation, orphan pruning, delete, sizes, record/face validation | In-memory fake `AdapterLike` |
| `tests/notes.test.ts` | Read/trim/ignore invalid frontmatter, set preserving other keys, never touching `cssclasses`, clear only `frontyp-font`, unsafe family rejection, write error mapping, reference counting and cleanup | Mock metadata cache and `processFrontMatter` |
| `tests/preview.test.ts` | Preview request prefers normal/400 with fallbacks, face selection prefers latin then latin-ext | Pure unit tests |
| `tests/apply.test.ts` | Original override capture, mirror/reset with priority, global role independence, per-note composite, no leaks, note size bounds and cleanup, pop-out reset regression | happy-dom `Window` |
| `tests/i18n.test.ts` | Dictionary key parity, non-empty values, placeholder parity, plural pairs, locale mapping, language preference vs Obsidian language, interpolation, plural selection, weight names, byte/date formatting | Pure unit tests |

Totals: **7 files, 120 tests** (`npm run test`). To add a test, create or extend a file matching `tests/**/*.test.ts` using Vitest `describe`/`it`; use the `obsidian` alias mock or construct dependencies explicitly. If a new `obsidian` export is imported by production code under test, add it to `tests/mocks/obsidian.ts`.

**Not covered:** real Obsidian UI rendering, mobile WebViews on physical Android/iOS devices, live Google Fonts availability, real network failures and performance on very large vaults. Manual verification in an isolated vault is required for UI changes.

## 18. Licensing and notices

FronTyp's code is under the **PolyForm Noncommercial License 1.0.0** (SPDX `PolyForm-Noncommercial-1.0.0`), chosen by the project owner because noncommercial use should be free while commercial use requires prior written permission from the copyright holder, **abismalmx**. It is a source-available license, not an OSI-approved open-source license. Preserve `LICENSE` and the `Required Notice` line in `NOTICE` (also repeated at the end of `LICENSE`). The software is provided without warranty.

Third-party material is **not** covered by the project license:

- **Catalog metadata:** generated from Fontsource's API at build time; `src/catalog.json` stores per-family license identifiers (currently 1,923 `OFL-1.1`, 35 `Apache-2.0`, 5 `UFL-1.0`). Keep `THIRD-PARTY-NOTICES.md` in sync if the catalog counts or sources change.
- **Fonts:** downloaded at runtime from Google Fonts and not redistributed in this repository; users must comply with each family's license.
- **Development dependencies:** listed with their licenses in `THIRD-PARTY-NOTICES.md`; they are not bundled into `dist/main.js`.

When adding code, data, images or dependencies, update `THIRD-PARTY-NOTICES.md` and verify the license is compatible with redistribution under the project's noncommercial terms. Do not add a separate license file that claims to relicense third-party material.

## 19. Contributing

1. Create a branch from the default branch and keep changes focused; do not rewrite unrelated files or commit generated `dist/` output.
2. Run `npm run check` before opening a change; all four stages (lint, typecheck, 120 tests, production build) must pass.
3. Behaviour changes need a regression test when the logic is testable in Vitest; UI changes should be described with the exact Obsidian steps and the expected result (see the user guide procedures).
4. Keep English and Spanish dictionaries in `src/i18n.ts` in parity (keys, placeholders and plural pairs are tested) and update both README/guide languages when a user-facing claim changes.
5. Never commit credentials, API keys, tokens, private keys, keystores, `.env` files, personal vault paths or local machine configuration. Do not add telemetry or new network endpoints without documenting them in the security and integrations sections.
6. When adding a new third-party dependency or asset, record its license in `THIRD-PARTY-NOTICES.md` and confirm it can be distributed under the project's license terms.

## 20. Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `npm run check` fails at lint | Unused variable or ESLint rule violation | Fix or prefix intentionally unused arguments with `_` as configured |
| Typecheck fails on `obsidian` imports | Mock or type package mismatch | Ensure `obsidian@^1.16.0` is installed and `tsconfig.json` includes `src` and `tests` |
| Vitest fails resolving `obsidian` | Missing mock export | Add the used export to `tests/mocks/obsidian.ts` or alias in `vitest.config.mts` |
| `npm run catalog` exits with code 1 | Network error, unexpected API payload, duplicate ID/family or fewer than 1,000 entries | Check connectivity to `api.fontsource.org` and inspect the printed validation error |
| `dist/main.js` missing after build | Build failed before esbuild or `outDir` not created | Run `npm run build` and read the first error; `esbuild.config.mjs` copies assets on end |
| Plugin loads but fonts do not apply | Font not downloaded on this device, cache folder missing, or loader failure | Check `data.json` vs `<configDir>/fonts/frontyp/<id>/manifest.json` and face files; use **Download** in the role row |
| Role reset leaves wrong CSS in a pop-out | Pop-out snapshot not captured or invalidated | Open a fresh pop-out, verify `captureOriginalOverrides` path and `restorePopouts`; regression test `apply.test.ts` covers the reset case |
| Text looks unchanged in a note | Theme rule pins `font-family` on the preview/editor | Test with the default theme; check whether the theme uses `!important` on `--font-text` consumers |
| Language change does not update the plugin list description | Settings modal not re-opened or DOM class differs | Reopen **Settings → Community plugins**; inspect `syncVisibleManifestDescription` selector `[class*="desc"]` against the current Obsidian markup |
| Mobile-only rendering issue | Real device WebView differs from desktop | Test on a physical Android/iOS device; maintain the no-`adoptedStyleSheets` rule and 44 px targets |
| Release shows old version | Manifest/package/versions mismatch or stale `dist/` | Update all version fields, rebuild with `npm run check` and copy fresh `dist/` files |
