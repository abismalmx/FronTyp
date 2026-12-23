# FronTyp — User guide (English)

## How to read this guide

**Bold** marks a button, menu entry, setting or label you see in Obsidian. `Monospace` marks a file path, setting key, frontmatter key or command. Each procedure ends with an **Expected result** so you can confirm it worked. The [developer guide](developer-guide.en.md) covers how the plugin is built; this guide only needs Obsidian and your vault.

## Table of contents

1. [What the product is (and is not)](#1-what-the-product-is-and-is-not)
2. [Glossary](#2-glossary)
3. [Before you start](#3-before-you-start)
4. [Installing](#4-installing)
5. [First run](#5-first-run)
6. [Fonts, the main object](#6-fonts-the-main-object)
7. [The daily task: choosing and applying fonts](#7-the-daily-task-choosing-and-applying-fonts)
8. [Per-note fonts and note size](#8-per-note-fonts-and-note-size)
9. [Advanced features](#9-advanced-features)
10. [Optional networked feature](#10-optional-networked-feature)
11. [Backup and restore](#11-backup-and-restore)
12. [Settings](#12-settings)
13. [Where your data lives](#13-where-your-data-lives)
14. [Keyboard shortcuts](#14-keyboard-shortcuts)
15. [FAQ](#15-faq)
16. [Troubleshooting](#16-troubleshooting)
17. [Known limits](#17-known-limits)
18. [Related documents](#18-related-documents)

## 1. What the product is (and is not)

Think of FronTyp as a small font library that lives inside your vault. Instead of installing fonts on your phone or computer, you pick a family from the library, FronTyp downloads the files once and stores them next to your Obsidian settings, and Obsidian uses them for your notes, its interface or a single note.

**It handles:** a catalog of 1,963 Google Fonts families, downloading and caching font files locally, a global font for note text, a global font for Obsidian's interface, a font for an individual note through the `frontyp-font` frontmatter key, a note font size from 8 to 48 px, and English/Spanish interface text.

**It does not:** install fonts at the operating-system level, change apps other than Obsidian, translate your notes, download fonts in the background without asking, sync fonts between devices, or replace themes. It also does not bundle font binaries; they are fetched from Google Fonts the first time you choose a family.

## 2. Glossary

| Term | Meaning in FronTyp |
| --- | --- |
| **Catalog** | The bundled list of 1,963 font families stored in `src/catalog.json` and built into the plugin. It works without internet. |
| **Family** | One font name such as `Lora` or `Inter`, with its weights and styles. |
| **Weight** | A thickness variant such as 400 (Regular) or 700 (Bold). |
| **Style** | Normal or Italic. |
| **Variable font** | A family whose single file covers a continuous range of weights. |
| **Role** | A global target: **Note text** or **Interface**. |
| **Frontmatter** | The YAML block at the top of a Markdown note, between `---` lines. |
| `frontyp-font` | The frontmatter key FronTyp writes for a per-note font. |
| **Cache** | The folder `<configDir>/fonts/frontyp/` inside your vault where downloaded fonts and manifests live. |
| **Config dir** | Obsidian's configuration folder, usually `.obsidian`. |
| **Pop-out window** | A separate Obsidian window that contains a note or view. |
| **Font size** | The note text size in pixels controlled by **Note font size**. |

## 3. Before you start

Checklist:

- [ ] Obsidian 1.5.0 or newer is installed on desktop, Android or iOS.
- [ ] You can open **Settings** in Obsidian.
- [ ] For the manual installation, you have Node.js 18+ and npm on a computer to build the plugin.
- [ ] You have internet access for the first download of each font family.
- [ ] You have free space in your vault's configuration folder.

| Requirement | Details |
| --- | --- |
| Obsidian | 1.5.0 or newer; desktop and mobile (`isDesktopOnly: false`) |
| Build tools | Node.js 18+ and npm (only for installing from source) |
| Network | `fonts.googleapis.com` and `fonts.gstatic.com` reachable for downloads |
| Storage | Enough space for the WOFF2 files of the families you download |

## 4. Installing

### Desktop and mobile from a local build

1. On a computer, open a terminal in the project folder and run `npm ci`, then `npm run check`.
2. Find the produced files in `dist/`: `main.js`, `manifest.json` and `styles.css`.
3. Create the folder `<your vault>/.obsidian/plugins/frontyp/` (on mobile, use your file manager or sync tool).
4. Copy those three files into that folder.
5. Open Obsidian, go to **Settings → Community plugins**, turn off **Restricted mode** if it is on, and enable **FronTyp**.
6. Go to **Settings → FronTyp**.

**Expected result:** the FronTyp settings page shows the logo, the plugin name with version 1.0.1, the author badge, and sections for **Note text**, **Note font size**, **Interface**, downloaded fonts, **Per-note font**, **About** and **Language**.

## 5. First run

Open **Settings → FronTyp**. The page is arranged from top to bottom:

| Zone | What you see |
| --- | --- |
| Header | Logo, **FronTyp**, version, short description and author badge |
| **Note text** | Current note font or **Default**, **Choose font** and **Reset** |
| **Note font size** | Slider from 8 to 48 px, current value and **Reset** |
| **Interface** | Current interface font or **Default**, **Choose font** and **Reset** |
| Reset area | **Reset everything** button with explanation |
| **Downloaded fonts** | Cached families with badges, weights, size, date and action buttons |
| **Per-note font** | Commands and a frontmatter example |
| **About** | Version, catalog count and date, cache path, privacy text and links |
| **Language** | **Automatic (follows Obsidian)**, **English**, **Español** |

On a phone the layout stacks into one column; buttons remain at least 44 px tall for touch.

**Expected result:** you can identify each section and the language dropdown is at the bottom.

## 6. Fonts, the main object

A font in FronTyp is a **cached family** you have downloaded. To create one:

1. In **Settings → FronTyp**, press **Choose font** in **Note text**, **Interface**, or **Add styles** on a downloaded family.
2. In the **Choose font** dialog, type a name in the search field and optionally choose a category chip: **All**, **Sans serif**, **Serif**, **Display**, **Handwriting** or **Monospace**.
3. Click a family to open its detail page. Review the preview sentence, category, styles, weights, license and variable-font flag.
4. Tick **Normal** and/or **Italic**. The **Download** button stays disabled until at least one style is ticked.
5. Press **Download**. A progress dialog shows the count and offers **Cancel**.
6. Wait until the dialog closes and a notice confirms the result.

**Expected result:** the family appears under **Downloaded fonts** with its category badge, weights, file size and download date, and the chosen role shows **Current font: …** if you started from a role.

To delete a family, press **Delete** on its row. The confirmation explains whether **Note text** or **Interface** will reset, how many notes use `frontyp-font` with that family, and how much cache space will be freed. You can tick **Remove frontyp-font from those notes** before confirming. **Clear entire cache** does the same for every downloaded family.

## 7. The daily task: choosing and applying fonts

### Apply a font to note text

1. Open **Settings → FronTyp**.
2. Under **Note text**, press **Choose font** (or **Download** if the saved font is missing on this device).
3. Pick a family and style, then press **Download**.
4. Return to a note in reading view or live preview.

**Expected result:** note text uses the chosen family, and **Note text** shows **Current font: <family>** with a specimen line. To undo, press **Reset**.

### Apply a font to Obsidian's interface

1. Under **Interface**, press **Choose font**.
2. Pick and download a family.
3. Close settings and look at sidebars, menus and dialog titles.

**Expected result:** Obsidian's interface uses the family; the operating system and other applications do not change. **Reset** restores the previous inline value and priority, including in pop-out windows.

### Change note text size

1. Under **Note font size**, drag the slider between 8 and 48.
2. Watch an open note update immediately.
3. Press **Reset** to return to Obsidian's own note size.

**Expected result:** the value label shows the pixel size, notes resize immediately, and after restarting Obsidian the chosen size remains.

### Change the interface language

1. Scroll to **Language** at the bottom.
2. Choose **Automatic (follows Obsidian)**, **English** or **Español**.
3. Close and reopen settings if you want to verify.

**Expected result:** the whole settings page, dialogs, notices and the plugin description in the community plugins list switch language immediately. The command palette labels update after Obsidian reloads.

## 8. Per-note fonts and note size

### Assign a font to one note

1. Open a Markdown note.
2. Open the command palette and run **FronTyp: Assign font to current note**.
3. Pick a downloaded family, or choose **Search Google Fonts…** to download a new one through the picker.
4. Inspect the top of the note.

**Expected result:** the frontmatter contains `frontyp-font: "Family Name"` and only that note uses the font; other notes keep the global note font. `cssclasses` and the rest of the frontmatter are untouched.

### Remove a per-note font

1. Open the note.
2. Run **FronTyp: Remove font from current note**.

**Expected result:** the `frontyp-font` key disappears, the note returns to the global note font, and a notice says the font was removed (or that the note had no assigned font).

You can also edit the frontmatter by hand. If the family is not downloaded on the current device, the note falls back to the global note font and you get one notice per session telling you to download it again.

## 9. Advanced features

- **Add styles later:** press **Add styles** on a downloaded family to fetch italics or another style without re-downloading faces that already exist.
- **Specimen previews:** settings show a sample of the current note and interface fonts when they are loaded.
- **Missing-font recovery:** if settings reference a font not present in the cache (for example after syncing settings without the cache folder), the role shows **Not downloaded on this device** and a **Download** button.
- **Manual frontmatter:** write `frontyp-font: "Lora"` at the top of a note; Obsidian applies it when metadata refreshes.
- **Pop-out windows:** global fonts and note fonts are mirrored into separate Obsidian windows and restored cleanly on reset or unload.
- **Language and manifest description:** the plugin description shown in the community plugins list follows the same language setting.

## 10. Optional networked feature

The only networked feature is **downloading a font family from Google Fonts**. There is no account, pairing, cloud sync or API key.

- **Setup:** none. The catalog is bundled; the first time you download a family, Obsidian requests the CSS from `fonts.googleapis.com` and the WOFF2 files from `fonts.gstatic.com`.
- **Day-to-day behaviour:** after a successful download, FronTyp reads the font from the local cache on every start and works offline.
- **Advanced configuration:** there are no endpoints or keys to configure. The catalog can be regenerated at build time with `npm run catalog`, which contacts `api.fontsource.org` on the build computer only.
- **Lost device or compromised machine:** FronTyp stores no credentials or tokens. Protect the vault itself with your device lock. Delete the cached fonts with **Clear entire cache** or remove `<configDir>/fonts/frontyp/` if you no longer want them.
- **Failure handling:** downloads can be cancelled; cancelled or failed downloads leave no partial cache and apply nothing. If one style fails while another succeeds, the successful one is applied and a notice reports the partial result.

## 11. Backup and restore

To back up FronTyp:

1. Close or suspend the vault (optional but safest).
2. Copy `<vault>/<configDir>/plugins/frontyp/data.json` to keep your settings.
3. Copy the folder `<vault>/<configDir>/fonts/frontyp/` to keep downloaded fonts.
4. Copy any notes that use `frontyp-font` if you also want their frontmatter.

To restore on the same or a new machine, put the plugin files (`main.js`, `manifest.json`, `styles.css`), `data.json` and the `fonts/frontyp/` folder back in place, then open Obsidian. **Expected result:** roles and downloaded fonts appear as before, and per-note fonts apply when notes open.

There is no built-in backup rotation or cloud service. If a sync tool copies settings but not `fonts/frontyp/`, roles show the missing-font state until you download again. Uninstalling the plugin does not delete the `fonts/frontyp/` cache automatically.

## 12. Settings

| Section | What it controls | Default |
| --- | --- | --- |
| **Note text** | Global font for notes; **Choose font**, **Reset**, **Download** when missing | Default (Obsidian's font) |
| **Note font size** | Note text size from 8 to 48 px in reading and editing views | Obsidian's size |
| **Interface** | Global font for Obsidian's interface | Default |
| **Reset everything** | Resets text role, interface role and note size; optional removal of `frontyp-font` from all notes | — |
| **Downloaded fonts** | Lists cached families; per-row **Use for notes**, **Use for interface**, **Add styles**, **Delete**; **Clear entire cache** | Empty |
| **Per-note font** | Shows the two commands and a frontmatter example | — |
| **About** | Version, catalog size/date, cache path, privacy text, Google Fonts and Fontsource links | — |
| **Language** | Interface language and localized plugin description | Automatic (follows Obsidian) |

## 13. Where your data lives

| Path | What is inside | Survives uninstall? |
| --- | --- | --- |
| `<vault>/<configDir>/plugins/frontyp/data.json` | `textFontId`, `interfaceFontId`, `noteFontSize`, `language`, `version` | Only if you keep the plugin folder |
| `<vault>/<configDir>/fonts/frontyp/<font-id>/` | `manifest.json` and `.woff2` files | Usually remains; delete manually or clear cache first |
| Markdown note frontmatter | `frontyp-font` key | Yes, it is part of your notes |
| Plugin files `main.js`, `manifest.json`, `styles.css` | Installed code and styles | Deleted with the plugin folder |

## 14. Keyboard shortcuts

FronTyp adds no fixed keyboard shortcuts of its own. All actions are available from the command palette:

| Action | How to trigger it |
| --- | --- |
| Assign font to current note | Command palette: **FronTyp: Assign font to current note** |
| Remove font from current note | Command palette: **FronTyp: Remove font from current note** |
| Open settings | Settings → **FronTyp** (or command palette: **Open settings**) |
| Navigate dialogs | Standard Obsidian modal keys: `Tab`, `Shift+Tab`, `Enter`, `Escape` |

To add your own shortcut, open **Settings → Hotkeys**, search **FronTyp**, and assign a key combination to either command.

## 15. FAQ

**Does FronTyp need internet every time I open Obsidian?** No. Internet is needed only for the first download of a family (or to regenerate the catalog while developing). Cached fonts load from disk offline.

**Will it change fonts in other applications?** No. It only changes CSS variables inside Obsidian. The interface role affects Obsidian's UI, not the operating system.

**Where are the fonts stored?** In `<vault>/<configDir>/fonts/frontyp/<font-id>/` inside your vault. They are not written to system font folders.

**Are font files included in the plugin?** No. Only metadata is bundled; font binaries are downloaded from Google Fonts on demand and remain on your device.

**Can I use two fonts at once in the same note?** Not per range of text. A note has one font (the per-note font, or the global note font if none is set), and each style (Normal/Italic) and weight is rendered by the browser.

**What happens if I delete a font used by a role or a note?** The confirmation tells you which roles will reset and how many notes reference the family. You can optionally remove `frontyp-font` from those notes; otherwise they fall back to the global note font and show a missing-font notice.

**Does it work on Android and iOS?** The plugin targets Obsidian mobile and desktop and avoids APIs that break older mobile WebViews. Real-device mobile verification is still pending; see [Known limits](#17-known-limits).

**How do I change the language to English or Spanish?** Use **Settings → FronTyp → Language**. Choose **Automatic (follows Obsidian)** to follow Obsidian's own language, or pick **English** or **Español** explicitly.

**Can I use the plugin commercially?** Not without permission. The PolyForm Noncommercial License 1.0.0 allows noncommercial use; commercial use requires prior written permission from the copyright holder, abismalmx. See [LICENSE](../LICENSE).

**Why does the dialog show some families without a preview?** Previews are fetched on demand and are unavailable offline for families not yet cached. The family can still be downloaded when you have internet.

**What happens to my settings if I update the plugin?** Settings and downloaded fonts are separate files from the plugin code; replacing `main.js`, `manifest.json` and `styles.css` preserves them.

**Can I sync fonts between devices?** Copying or syncing `<configDir>/fonts/frontyp/` and `data.json` moves the cache and settings, but FronTyp itself has no sync service. If settings arrive without the cache, the missing-font state appears until you download again.

## 16. Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| **No connection or Google Fonts did not respond** | Offline, blocked network or Google Fonts temporary failure | Connect to the internet and retry; cached families keep working offline |
| **This font has no Latin coverage** | The family has no Latin or Latin Extended subset | Choose a different family such as a Latin-covering serif or sans serif |
| **The downloaded file is not a valid WOFF2** | Interrupted or altered download | Retry or choose another weight/style |
| **Not downloaded on this device** | Settings reference a font missing from the local cache | Press **Download** on the role row to fetch it again |
| **Note font does not change** | A theme pins `font-family` directly on the preview or editor | Test with the default theme; per-note override is a variable and can lose to theme rules |
| **Missing italic** | Only Normal was downloaded | Open **Add styles** for the family and download Italic |
| **Interface font looks wrong in a menu** | Some UI elements use their own font rules | Reset the role or accept that Obsidian controls which elements follow the interface variable |
| **Cache folder remains after uninstall** | Uninstall removes plugin code, not the cache | Delete `<configDir>/fonts/frontyp/` or use **Clear entire cache** before uninstalling |
| **Download button stays disabled** | No style chip is selected | Tick **Normal** and/or **Italic** first |

## 17. Known limits

- Real Android and iOS device verification is still pending; desktop emulation is not proof.
- Only Latin and Latin Extended families are in the catalog; other scripts are excluded.
- A theme that hard-codes `font-family` can override the per-note variable; there is no "force over theme" mode yet.
- First downloads need internet; font binaries are not bundled.
- The plugin description inside `manifest.json` stays English on disk and is localized at runtime in memory and in the community plugins list.
- No custom hotkeys are registered by default; assign them through **Settings → Hotkeys**.
- Commercial use requires prior written permission from the copyright holder (see [LICENSE](../LICENSE)).

## 18. Related documents

- [README (English)](../README.md) · [README (Español)](../README.es.md)
- [Developer guide (English)](developer-guide.en.md) · [Guía de desarrollador (Español)](developer-guide.es.md)
- [License — PolyForm Noncommercial 1.0.0](../LICENSE) · [Required notice](../NOTICE)
- [Third-party notices](../THIRD-PARTY-NOTICES.md)
