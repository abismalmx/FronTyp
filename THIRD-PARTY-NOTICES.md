# Third-party notices

FronTyp's own source code is licensed under the PolyForm Noncommercial License 1.0.0 (see `LICENSE`). That license does not apply to third-party components, data, or fonts listed here.

## Google Fonts

FronTyp downloads font files at runtime from Google Fonts (`fonts.googleapis.com` and `fonts.gstatic.com`). Font binaries are **not** redistributed in this repository. Each font family is distributed by its authors under the license recorded in `src/catalog.json` and shown in the font picker:

| License | Families in the bundled catalog |
| --- | ---: |
| SIL Open Font License 1.1 (`OFL-1.1`) | 1,923 |
| Apache License 2.0 (`Apache-2.0`) | 35 |
| Ubuntu Font License 1.0 (`UFL-1.0`) | 5 |

You are responsible for complying with a font family's license when you download and use it. The catalog stores the license identifier for each family; consult the upstream Google Fonts page for the complete text.

## Fontsource

The bundled catalog (`src/catalog.json`) is generated at build time from Fontsource metadata served by `https://api.fontsource.org/v1/fonts`. Fontsource is an open-source project that packages fonts from Google Fonts. The catalog records metadata only (family name, category, subsets, weights, styles, license identifier, default subset and last modification date).

## Development dependencies

The following packages are used only to build and test the project and are not bundled into the plugin output:

| Package | Purpose | License |
| --- | --- | --- |
| `obsidian` | API type definitions for Obsidian plugins | MIT |
| `esbuild` | JavaScript bundler | MIT |
| `typescript` | Type checker and compiler | Apache-2.0 |
| `eslint`, `@eslint/js`, `typescript-eslint` | Linting | MIT |
| `vitest` | Test runner | MIT |
| `happy-dom` | DOM test environment | MIT |
| `@types/node` | Node.js type definitions | MIT |

See `package-lock.json` and each package's own license file for the exact terms and notices.
