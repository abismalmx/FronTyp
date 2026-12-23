<div align="center">

<img src="docs/assets/logo.png" alt="FronTyp" width="140" height="140" />

# FronTyp — Google Fonts for Obsidian notes and interface

[![Obsidian](https://img.shields.io/badge/Obsidian-%3E%3D1.5.0-7C3AED)](https://obsidian.md)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-PolyForm--Noncommercial--1.0.0-orange.svg)](LICENSE)
[![Privacy](https://img.shields.io/badge/Privacy-no%20telemetry-brightgreen)](#privacy-and-security-model)

**Pick fonts from a bundled Google Fonts catalog, apply them to your notes or Obsidian's interface, and keep using them offline.**  
*Built mobile-first for Obsidian on Android, iOS and desktop — with per-note overrides and a local font cache.*

<p><strong>English</strong> | <a href="README.es.md">Español</a></p>

<p>
  📖 <strong>User guide:</strong> <a href="docs/user-guide.en.md">English</a> &bull; <a href="docs/user-guide.es.md">Español</a>
  &nbsp;&bull;&nbsp;
  💻 <strong>Developer guide:</strong> <a href="docs/developer-guide.en.md">English</a> &bull; <a href="docs/developer-guide.es.md">Español</a>
</p>

</div>

## Table of contents

- [Overview](#overview)
- [What makes it different](#what-makes-it-different)
- [Features](#features) — [Font library and picker](#font-library-and-picker) · [Global roles](#global-roles) · [Per-note overrides and size](#per-note-overrides-and-size) · [Offline cache](#offline-cache) · [Settings and language](#settings-and-language)
- [Privacy and security model](#privacy-and-security-model)
- [Requirements](#requirements)
- [Install](#install)
- [Build and develop](#build-and-develop)
- [Where your data lives](#where-your-data-lives)
- [Status and known limits](#status-and-known-limits)
- [Documentation](#documentation)
- [License](#license)
- [Acknowledgements](#acknowledgements)

## Overview

FronTyp is an Obsidian plugin that brings a bundled catalog of **1,963 Google Fonts families** into your vault. You can choose a font for the text of your notes, a separate font for Obsidian's interface, and an optional font per note through the command palette and the `frontyp-font` frontmatter key. Families are downloaded on demand from Google Fonts, verified, and stored inside your vault's configuration folder so they keep working without internet.

The plugin runs in Obsidian's plugin sandbox: no Node.js, no Electron APIs, no remote code. Only the catalog generator script in `scripts/build-catalog.mjs` uses Node, and only at build time. The design bias is **mobile-first**: a compact settings page, 44 px touch targets, no `adoptedStyleSheets`, and a local cache that survives restarts and offline use.

## What makes it different

| Capability | FronTyp | Obsidian's built-in **Appearance → Text font** |
| --- | --- | --- |
| Google Fonts catalog built in | 1,963 families, searchable and filterable by category | Only fonts already installed on the device |
| Separate font for Obsidian's interface | Yes, independent from note text | No |
| Font per note | Yes, via `frontyp-font` frontmatter | No |
| Adjustable note text size (8–48 px) | Yes, reading and editing views | Not with a numeric slider |
| Works offline after download | Yes, fonts are cached in the vault | Depends on system fonts |
| Network endpoints | Only `fonts.googleapis.com` and `fonts.gstatic.com` | None |

## Features

### Font library and picker

- Bundled catalog generated from Fontsource metadata: 1,963 Latin-covering Google Fonts families, 569 of them variable.
- Search by family name and filter by category: sans serif (722), serif (353), display (476), handwriting (360), monospace (52).
- Detail view with a live preview, category, available styles, weights, license, variable-font flag and a link to Google Fonts.
- Select **Normal** and/or **Italic**; each selected style downloads all its weights, and already downloaded styles are marked so you can add missing ones later with **Add styles**.
- Downloads show progress and can be cancelled without leaving partial files in the cache.

### Global roles

- **Note text**: applies a font to reading view and live preview through Obsidian's `--font-text-override` variable.
- **Interface**: applies a separate font to Obsidian's UI through `--font-interface-override`; it does not change the operating system.
- Reset either role to restore the exact inline value and priority Obsidian had before FronTyp (including pop-out windows).
- When a chosen font is not present on the current device, the role says so and offers to download it again instead of silently discarding your choice.
- Live specimen text in settings shows how the current font looks.

### Per-note overrides and size

- Commands **FronTyp: Assign font to current note** and **FronTyp: Remove font from current note** read and write only the `frontyp-font` key in the note's frontmatter; `cssclasses` is never touched.
- A note-specific font falls back to the global text font, then to the theme and default font stack.
- **Note font size** adjusts note text from 8 to 48 px in reading and editing views, with reset back to Obsidian's size. It applies to open notes immediately and persists.

### Offline cache

- Downloaded font files and a per-family `manifest.json` live under `<configDir>/fonts/frontyp/<font-id>/` inside the vault.
- On start, cached fonts are loaded into Obsidian's `FontFace` set from disk, so airplane mode and restarts keep working.
- Deleting a font or clearing the cache asks for confirmation and explains the consequences; you can also remove `frontyp-font` from the notes that reference it.
- Size per family and total cache size are shown in settings.

### Settings and language

- Settings sections wrap fonts, roles, note size, downloaded fonts, per-note instructions, about and language, in that order.
- Interface language can be **Automatic (follows Obsidian)**, **English** or **Español**; the choice applies immediately to settings, dialogs, notices and commands, and the plugin description in the community plugins list follows the same language.
- The entire interface is translated in English and Spanish with matching keys and plural forms.

## Privacy and security model

- **No telemetry, analytics, crash reporting, or remote code.** Note content never leaves your device.
- Network requests go only to `fonts.googleapis.com` (CSS) and `fonts.gstatic.com` (WOFF2 files), over HTTPS. During development, `npm run catalog` contacts `api.fontsource.org` at build time only.
- Font file URLs must use HTTPS, host `fonts.gstatic.com` and end in `.woff2`; files are rejected if they exceed 5 MB or lack the `wOF2` signature.
- Font family names are validated and CSS-quoted; control characters are rejected. Cache IDs, filenames and frontmatter values are validated against strict patterns.
- Fonts are loaded with the `FontFace` API and inline CSS variables. No `eval`, no remote HTML/CSS injection, and no `adoptedStyleSheets`.
- Unloading the plugin restores original inline variables and unloads all font faces.

## Requirements

| Target | Requirements |
| --- | --- |
| Obsidian desktop | Obsidian 1.5.0 or newer on Windows, macOS or Linux |
| Obsidian mobile | Obsidian 1.5.0 or newer on Android or iOS (plugin declares `isDesktopOnly: false`) |
| Building from source | Node.js 18+ and npm (the `catalog` script uses global `fetch`) |
| Network | Internet access only for the first download of each font (or to regenerate the catalog) |
| Storage | Space in the vault's configuration folder for downloaded WOFF2 files |

## Install

### Prebuilt files

Ready-to-install plugin files are in [`dist/`](dist/): `main.js`, `manifest.json`, `styles.css` and `versions.json`. Copy `main.js`, `manifest.json` and `styles.css` into `<your vault>/.obsidian/plugins/frontyp/`, then enable the plugin in Obsidian. If you change the source, rebuild these files with `npm run build`.

### From source

1. Clone or download this repository.
2. Install dependencies and build:
   ```bash
   npm ci
   npm run check
   ```
3. Copy `dist/main.js`, `dist/manifest.json` and `dist/styles.css` into `<your vault>/.obsidian/plugins/frontyp/`.
4. In Obsidian, open **Settings → Community plugins**, turn off **Restricted mode** if needed, and enable **FronTyp**.
5. Open **Settings → FronTyp** and confirm the header with the logo, description and **Note text** section appears.

**Expected result:** FronTyp is listed as enabled and its settings page opens with the language selector at the bottom.

### Updating

Pull the new source, rerun `npm ci && npm run check`, and replace the same three files in `<your vault>/.obsidian/plugins/frontyp/`. Reload Obsidian or toggle the plugin off and on. Settings, downloaded fonts and per-note frontmatter are preserved. Keep `manifest.json`, `package.json` and `versions.json` on the same version when publishing.

## Build and develop

| Command | What it does |
| --- | --- |
| `npm ci` | Install development dependencies from `package-lock.json` |
| `npm run dev` | Watch `src/main.ts` and rebuild `dist/main.js` with inline source maps |
| `npm run build` | Type-check with `tsc --noEmit` and write the production bundle to `dist/` |
| `npm run lint` | Run ESLint over the project |
| `npm run typecheck` | Run `tsc --noEmit` |
| `npm run test` | Run the Vitest suite (8 files, 122 tests) |
| `npm run check` | Run lint, typecheck, tests and production build in order |
| `npm run catalog` | Regenerate `src/catalog.json` from the Fontsource API (network required) |

The build uses esbuild with `.png` files inlined as data URLs, so the logo in the settings header is embedded in `dist/main.js`. There is no dev server or listening port. See the [developer guide](docs/developer-guide.en.md) for architecture, data formats and the full test map.

## Where your data lives

| Path | Contents |
| --- | --- |
| `<vault>/<configDir>/plugins/frontyp/data.json` | Plugin settings: `textFontId`, `interfaceFontId`, `noteFontSize`, `language` and a schema `version` |
| `<vault>/<configDir>/fonts/frontyp/<font-id>/manifest.json` | Downloaded font record: family, category, license, source URL, download date and face list |
| `<vault>/<configDir>/fonts/frontyp/<font-id>/*.woff2` | Downloaded font binaries |
| `<vault>/**/*.md` frontmatter | Optional `frontyp-font: "Family Name"` key written only by the per-note commands |
| `<vault>/<configDir>/plugins/frontyp/main.js`, `manifest.json`, `styles.css` | Installed plugin files |

`<configDir>` is `.obsidian` in a standard vault. Settings and cached fonts are not uploaded anywhere by FronTyp. Uninstalling the plugin may leave the `fonts/frontyp/` cache folder behind; delete it manually or use **Clear entire cache** first.

## Status and known limits

- **Version:** 1.0.2 (`manifest.json`, `package.json`, `versions.json`).
- **Automated checks:** lint, strict typecheck, 122 Vitest tests and production build pass.
- **Desktop:** smoke-tested in an isolated vault.
- **Mobile (real Android/iOS device):** pending owner verification; desktop emulation is not a substitute.
- Only families with Latin or Latin Extended subsets are in the catalog; other scripts are not supported in this version.
- Adding a font requires internet access; the catalog itself is bundled and never fetched at runtime.
- A theme that pins `font-family` directly on `.markdown-preview-view` or `.cm-scroller` can override the per-note variable; there is no "force over theme" mode yet.
- The first download of a family fetches its CSS and all faces of the selected styles, so large families take longer and use more cache space.
- The plugin description in `manifest.json` is English on disk; the running plugin localizes it in memory and in the community plugins list according to the active language.
- Commercial use requires prior written permission from the copyright holder (see [License](#license)).

## Documentation

| Document | English | Español |
| --- | --- | --- |
| User guide | [docs/user-guide.en.md](docs/user-guide.en.md) | [docs/user-guide.es.md](docs/user-guide.es.md) |
| Developer guide | [docs/developer-guide.en.md](docs/developer-guide.en.md) | [docs/developer-guide.es.md](docs/developer-guide.es.md) |
| Third-party notices | [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) | — |
| License | [LICENSE](LICENSE) | — |
| Required notice | [NOTICE](NOTICE) | — |

## Contributors

- **abismalmx** — author and maintainer.
- **Renovate Bot** ([`renovate[bot]`](https://github.com/apps/renovate)) — automated dependency update and security patch pull requests.

## License

FronTyp is licensed under the **PolyForm Noncommercial License 1.0.0** (SPDX: `PolyForm-Noncommercial-1.0.0`), a source-available license drafted by the PolyForm Project — it is **not** an OSI-approved open-source license. You may use, modify and redistribute the software for any noncommercial purpose, including personal projects, study, hobby work, and use by charitable, educational, public research, public safety, health, environmental and government organizations, provided you keep the license terms and the `Required Notice` line. **Any commercial use requires prior written permission from the copyright holder, abismalmx.** The software is provided without warranty. See [LICENSE](LICENSE) and [NOTICE](NOTICE) for the complete terms; this summary is not legal advice.

## Acknowledgements

- [Google Fonts](https://fonts.google.com) and the authors of each font family, for the fonts and their licenses.
- [Fontsource](https://fontsource.org), for the catalog metadata used to build `src/catalog.json`.
- [Obsidian](https://obsidian.md), for the plugin API and the `obsidian` type definitions.
- The maintainers of esbuild, TypeScript, ESLint, typescript-eslint, Vitest and happy-dom.
