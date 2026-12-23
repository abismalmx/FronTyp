# FronTyp — Guía de desarrollador (Español)

## Cómo leer esta guía

Las secciones 1–4 te ubican en el repositorio y en cómo se ejecuta. Las secciones 5–13 recorren cada subsistema. Las secciones 14–20 cubren seguridad, plataforma, publicaciones, pruebas, licencias, contribución y solución de problemas. `Monoespaciada` marca rutas, símbolos y comandos; **negrita** marca etiquetas de interfaz o conclusiones clave. Cada afirmación remite a un archivo de este repositorio.

## Tabla de contenidos

1. [Orientación](#1-orientación)
2. [Stack y anatomía del repositorio](#2-stack-y-anatomía-del-repositorio)
3. [Compilar, ejecutar y probar](#3-compilar-ejecutar-y-probar)
4. [Topología de ejecución](#4-topología-de-ejecución)
5. [Capa de servicios del plugin y superficie API](#5-capa-de-servicios-del-plugin-y-superficie-api)
6. [Modelo de datos](#6-modelo-de-datos)
7. [Arquitectura de la interfaz y el frontend](#7-arquitectura-de-la-interfaz-y-el-frontend)
8. [Integración del motor principal](#8-integración-del-motor-principal)
9. [Subsistema del flujo secundario](#9-subsistema-del-flujo-secundario)
10. [Integraciones](#10-integraciones)
11. [Interiores del subsistema de red](#11-interiores-del-subsistema-de-red)
12. [Subsistema de segundo plano y mantenimiento](#12-subsistema-de-segundo-plano-y-mantenimiento)
13. [Ejecución alternativa](#13-ejecución-alternativa)
14. [Modelo de seguridad](#14-modelo-de-seguridad)
15. [Particularidades de plataforma](#15-particularidades-de-plataforma)
16. [Flujo de publicación](#16-flujo-de-publicación)
17. [Pruebas](#17-pruebas)
18. [Licencias y avisos](#18-licencias-y-avisos)
19. [Contribuir](#19-contribuir)
20. [Solución de problemas](#20-solución-de-problemas)

## 1. Orientación

FronTyp es un plugin de Obsidian de un solo paquete escrito en TypeScript estricto. `src/main.ts` exporta `FronTypPlugin`, que compone servicios pequeños: `CatalogService` (búsqueda del catálogo empaquetado), `CacheService` (almacenamiento de fuentes en la bóveda), `FontLoader` (registro de FontFace por documento), `FontApplier` (sobrescrituras de variables CSS), `NoteFontService` (frontmatter), `GoogleFontsService` (descarga de red) y la interfaz de ajustes/modales en `src/settings.ts` y `src/picker.ts`.

El plugin **no** es una app de escritorio, un servidor, una integración de Electron ni un instalador de fuentes del sistema. Se ejecuta por completo en el renderer de Obsidian, usa solo la API `obsidian` más APIs estándar de DOM/Web, y no tiene dependencias de ejecución en `package.json` (todos los paquetes son dependencias de desarrollo).

La decisión de diseño recurrente es **móvil primero y seguro sin conexión**: superficie DOM pequeña, objetivos táctiles de 44 px, sin `adoptedStyleSheets`, fuentes guardadas en la bóveda, validación estricta de cada ruta y URL, y escrituras atómicas que conservan la caché anterior si algo falla.

## 2. Stack y anatomía del repositorio

| Capa | Tecnología | Versión / notas |
| --- | --- | --- |
| Lenguaje | TypeScript | `^6.0.3`, modo estricto, `noImplicitOverride`, `noUnusedLocals`, `noUnusedParameters` |
| Ejecución | API de plugins de Obsidian | `minAppVersion 1.5.0`; tipos de `obsidian@^1.16.0` |
| Empaquetador | esbuild | `^0.28.2`; salida CJS, plataforma navegador, `.png` como data URL |
| Lint | ESLint + typescript-eslint | `^10.16.0` / `^8.74.0` |
| Pruebas | Vitest + happy-dom | `^5.1.2` / `^21.0.4`; `obsidian` aliasado a un mock de pruebas |
| Script de catálogo | Node.js ESM | `fetch` contra la API de Fontsource; solo en compilación |

```text
github/
├── manifest.json              Manifiesto de Obsidian (id, nombre, versión, minAppVersion, descripción, autor)
├── versions.json              Mapa versión→minAppVersion de Obsidian
├── package.json               Scripts, devDependencies, campo license
├── package-lock.json          Árbol de dependencias reproducible (npm ci)
├── tsconfig.json              Configuración TypeScript estricta (src, tests, config de vitest)
├── esbuild.config.mjs         Paquete de desarrollo/producción y copia de activos estáticos a dist/
├── eslint.config.mjs          Configuración plana de ESLint para TS y .mjs
├── vitest.config.mts          Patrón de pruebas y alias del mock de obsidian
├── styles.css                 Estilos del plugin basados en variables CSS de Obsidian
├── logo.png                   Logo fuente del plugin
├── dist/                      Salida lista para instalar (main.js, manifest.json, styles.css, versions.json)
├── scripts/
│   └── build-catalog.mjs      Regenera src/catalog.json desde Fontsource (solo compilación)
├── src/
│   ├── main.ts                Entrada: ciclo de vida, ajustes, comandos, descargas, eventos, ventanas emergentes
│   ├── types.ts               Tipos compartidos, valores por defecto, FontError, contrato PluginContext
│   ├── settings.ts            FronTypSettingTab: todas las secciones y acciones de ajustes
│   ├── picker.ts              CatalogPickerModal, DownloadProgressModal, ConfirmModal, NoteFontSuggestModal
│   ├── preview.ts             FontPreviewService: vistas previas FontFace bajo demanda en el selector
│   ├── catalog.ts             CatalogService: validación de esquema, búsqueda, consultas
│   ├── catalog.json           Catálogo empaquetado (1,963 familias, ~474 KB)
│   ├── google-fonts.ts        Constructor de URL, obtención de CSS, descarga WOFF2, orquestador downloadFont
│   ├── css-parse.ts           Parser @font-face, selección de subconjunto, lista blanca de URL WOFF2
│   ├── cache.ts               CacheService: escaneo, guardado con reversión, borrado, tamaños
│   ├── font-loader.ts         FontLoader: registro y descarga de FontFace por documento
│   ├── apply.ts               FontApplier, captura de valores originales, sobrescritura global segura en ventanas emergentes
│   ├── notes.ts               NoteFontService: lectura/escritura/limpieza del frontmatter frontyp-font
│   ├── css.ts                 Escape CSS, validación de familia, constructor de la pila --font-text
│   ├── i18n.ts                Diccionarios en/es, detección de idioma, interpolación, plurales, formatos
│   ├── logo.png               Logo incrustado en la cabecera de ajustes por la compilación
│   └── assets.d.ts            Declaración de tipos para importaciones .png
├── tests/
│   ├── mocks/obsidian.ts      Mock mínimo de la API de Obsidian para Vitest
│   ├── apply.test.ts          Sobrescrituras CSS, restauración en ventanas emergentes, pila por nota, tamaño
│   ├── cache.test.ts          Validación de caché, guardado atómico/reversión, escaneo, borrado, tamaños
│   ├── css.test.ts            Entrecomillado CSS, comprobaciones de seguridad, pila compuesta
│   ├── google-fonts.test.ts   Construcción de URL, parser CSS, lista blanca, orquestación de descarga
│   ├── i18n.test.ts           Paridad de diccionarios, marcadores, plurales, detección de idioma
│   ├── notes.test.ts          Escritura/borrado de frontmatter, conteo de referencias y limpieza
│   └── preview.test.ts        Selección de petición y cara de vista previa
└── docs/                      Guías de usuario y desarrollador (EN/ES) y activos optimizados
```

| Área | Módulos de ejecución | Interfaz / orquestación | Pruebas |
| --- | --- | --- | --- |
| Catálogo y selector | `catalog.ts`, `preview.ts` | `picker.ts` | `preview.test.ts` |
| Descarga y red | `google-fonts.ts`, `css-parse.ts` | `main.ts` `startDownload` | `google-fonts.test.ts` |
| Almacenamiento | `cache.ts`, `font-loader.ts` | `main.ts` | `cache.test.ts` |
| Roles globales y notas | `apply.ts`, `css.ts`, `notes.ts` | `main.ts`, `settings.ts` | `apply.test.ts`, `css.test.ts`, `notes.test.ts` |
| Ajustes, idioma y descripción del manifiesto | `i18n.ts`, `types.ts` | `settings.ts`, `main.ts` | `i18n.test.ts` |

## 3. Compilar, ejecutar y probar

Requisitos previos: Node.js 18 o posterior (`scripts/build-catalog.mjs` necesita `fetch` global) y npm. No hacen falta paquetes del sistema, complementos nativos ni SDKs de plataforma.

| Comando | Efecto |
| --- | --- |
| `npm ci` | Instalación limpia desde `package-lock.json` |
| `npm run dev` | Modo vigilancia de esbuild; recompila `dist/main.js` con source map inline y copia activos en cada compilación |
| `npm run build` | `tsc --noEmit` y luego una compilación de producción con esbuild (minificada, sin source map) y copia de activos |
| `npm run lint` | ESLint sobre el repositorio (ignora `dist`, `node_modules`, `coverage`) |
| `npm run typecheck` | Comprobación estricta de TypeScript sin emitir |
| `npm run test` | `vitest run` sobre `tests/**/*.test.ts` |
| `npm run check` | Cadena lint → typecheck → test → build; la puerta de publicación |
| `npm run catalog` | Regenera `src/catalog.json` desde Fontsource; requiere red |

**No hay puerto de escucha** ni servidor de desarrollo. `esbuild.config.mjs` define la entrada `src/main.ts`, marca `obsidian` y `electron` como externos, empaqueta a CommonJS para navegador con destino `es2020`, incrusta `.png` como data URLs y copia `manifest.json`, `versions.json` y `styles.css` a `dist/`. `npm run dev` deja el proceso en modo vigilancia.

Vitest usa el entorno `node`, incluye `tests/**/*.test.ts` y aliasa `obsidian` a `tests/mocks/obsidian.ts` (Notice, arrayBufferToBase64, requestUrl que lanza error, Platform, TAbstractFile, TFile, MarkdownView). Las pruebas dependientes del DOM construyen una ventana `happy-dom` y pasan su documento o adaptador de bóveda a `apply.ts` o `cache.ts`.

## 4. Topología de ejecución

```text
+--------------------------------------------------------------+
| Renderer de Obsidian (escritorio / WebView Android / WebView iOS) |
|                                                              |
|  FronTypPlugin (src/main.ts)                                 |
|    ├─ CatalogService ── src/catalog.json (empaquetado)       |
|    ├─ CacheService ──── adaptador de bóveda ── <configDir>/fonts/frontyp/<id>/ |
|    ├─ FontLoader ────── document.fonts (FontFace por documento) |
|    ├─ FontApplier ───── variables CSS de body / contentEl de nota |
|    ├─ NoteFontService ─ metadataCache + fileManager (frontmatter) |
|    ├─ GoogleFontsService ─ requestUrl (obsidian)             |
|    ├─ FronTypSettingTab ─ Ajustes → FronTyp                  |
|    └─ Modales ── Catálogo, Progreso, Confirmación, Sugerencia |
+--------------------------|-----------------------------------+
                           | HTTPS (requestUrl)
              +------------+-------------+
              | fonts.googleapis.com/css2|  CSS con @font-face
              | fonts.gstatic.com/*.woff2|  binarios (<= 5 MB)
              +--------------------------+

Solo en compilación (Node.js):
  scripts/build-catalog.mjs ── https://api.fontsource.org/v1/fonts → src/catalog.json
```

El plugin opera sobre el `document` principal más el `Document` de cada ventana emergente. `FontLoader` mantiene un mapa `Document → Map<fontId, FontFace[]>` para añadir y quitar caras en cada ventana conocida; `FontApplier` escribe variables CSS inline en el `body` de cada ventana. No existen servicios en segundo plano, workers ni canales IPC.

## 5. Capa de servicios del plugin y superficie API

`FronTypPlugin` implementa la interfaz `PluginContext` declarada en `src/types.ts`, que es la superficie API interna usada por ajustes y modales:

| Miembro | Propósito |
| --- | --- |
| `catalog: CatalogService \| null` | Catálogo empaquetado; `null` si la validación falla al cargar |
| `cache: CacheService` | Registros de fuentes escaneados y operaciones de caché en la bóveda |
| `loader: FontLoader` | Carga/descarga de FontFace por documento |
| `applier: FontApplier` | Aplicación de variables CSS globales y por nota |
| `notes: NoteFontService` | Acceso al frontmatter y limpieza de referencias |
| `google: GoogleFontsService` | Servicio de descarga de red |
| `settings: FronTypSettings` | Ajustes persistidos del plugin |
| `saveSettings()` | Escribe ajustes mediante `saveData` |
| `refreshSettings()` | Vuelve a renderizar la pestaña de ajustes abierta |
| `setLanguage(language)` | Valida, aplica el idioma, localiza la descripción del manifiesto, guarda y rerenderiza |
| `isDownloading()` | Bloquea una segunda descarga concurrente |
| `startDownload(font, selection, target)` | Abre el modal de progreso y ejecuta el flujo de descarga |
| `applyRole(role, id, silent?)` | Aplica una fuente a `text` o `interface`, persiste y refresca |
| `resetRole(role)` | `applyRole(role, null)` |
| `setNoteFontSize(size)` | Valida 8–48 o `null`, reaplica y guarda |
| `deleteFont(id, cleanReferences)` | Restablece roles que la usan, limpia notas si se pide y borra la caché |
| `clearCache(cleanReferences)` | Restablece ambos roles, limpia todas las notas si se pide y borra todas las fuentes |
| `resetAll(cleanReferences)` | Restablece tamaño de notas y roles, limpia notas si se pide |
| `assignNoteFont(file, family)` | Escribe el frontmatter y aplica en vistas abiertas coincidentes |
| `removeNoteFont(file)` | Quita la clave y la sobrescritura por nota de las vistas coincidentes |
| `notifyError(error)` | Convierte el código de `FontError` en un Notice localizado; registra errores desconocidos |

Contratos de servicios internos:

| Servicio | Métodos clave | Notas |
| --- | --- | --- |
| `CatalogService` | `search(query, category)`, `get(id)`, `findByFamily(family)`, `size`, `generatedAt` | Valida todo el catálogo en el constructor; lanza `FontError("catalog-invalid")` |
| `CacheService` | `scan()`, `all()`, `get`, `getByFamily`, `save`, `delete`, `sizeOf`, `totalBytes` | Raíz `<configDir>/fonts/frontyp`; revierte si falla |
| `FontLoader` | `load(record)`, `unload(id)`, `unloadAll()`, `isLoaded(id)`, `isBroken(id)`, `loadIntoNewDocuments` | Carga bytes de la caché y registra objetos FontFace |
| `FontApplier` | `applyGlobal(role, family)`, `restoreRole(role)`, `restoreAll()`, `applyNote`, `removeNote`, `applyNoteSize` | Captura los valores inline originales al construirse |
| `NoteFontService` | `getFamily`, `setFamily`, `clearFamily`, `countReferences`, `clearReferences`, `clearAllReferences` | Usa `processFrontMatter`; nunca toca `cssclasses` |
| `GoogleFontsService` | `buildCssUrl`, `fetchAndParse`, `downloadBinary`, más la función `downloadFont` | `RequestFn` inyectable para pruebas |

**Contrato de errores:** los fallos son instancias de `FontError` con un `FontErrorCode` de `src/types.ts`: `network`, `no-weights`, `invalid-css`, `incompatible-subset`, `invalid-url`, `invalid-file`, `file-too-large`, `write-failed`, `cancelled`, `busy`, `load-failed`, `invalid-family`, `invalid-record`, `frontmatter-failed`, `catalog-invalid`. La interfaz muestra `error.<code>` mediante `i18n.t()`; los errores desconocidos producen `error.unknown` y se registran en consola.

## 6. Modelo de datos

### Catálogo (`src/catalog.json`, esquema `version: 1`)

```ts
interface Catalog { version: number; generatedAt: string; fonts: CatalogFont[] }
interface CatalogFont {
  id: string;            // ^[a-z0-9-]+$
  family: string;        // validada y segura para CSS
  category: "sans-serif" | "serif" | "display" | "handwriting" | "monospace";
  subsets: string[];     // debe incluir latin o latin-ext
  weights: number[];     // enteros 100..900
  styles: ("normal" | "italic")[];
  variable: boolean;
  license: string;       // p. ej. OFL-1.1, Apache-2.0, UFL-1.0
  defSubset: string;
  lastModified?: string;
}
```

Instantánea actual: 1,963 familias generadas el `2026-12-05T17:30:11.733Z`; categorías 722 sans-serif, 353 serif, 476 display, 360 manuscrita, 52 monoespaciada; 569 variables; licencias 1,923 OFL-1.1, 35 Apache-2.0, 5 UFL-1.0. `CatalogService` revalida cada entrada al cargar y rechaza IDs duplicados, categorías inválidas, subconjuntos latinos ausentes, estilos/pesos inválidos o nombres de familia inseguros.

### Ajustes (`<configDir>/plugins/frontyp/data.json`, esquema `version: 1`)

```ts
interface FronTypSettings {
  version: 1;
  textFontId: string | null;
  interfaceFontId: string | null;
  noteFontSize: number | null; // 8..48 o null = predeterminado de Obsidian
  language: "auto" | "en" | "es";
}
```

`validateSettings()` en `src/main.ts` sanea los datos cargados: los IDs deben cumplir `^[a-z0-9-]+$` o pasan a `null`, los tamaños pasan por `validateNoteFontSize` y los idiomas por `validateLanguage` (desconocido → `"auto"`). Los campos ausentes caen en `DEFAULT_SETTINGS`.

### Registro de fuente en caché (`manifest.json` por fuente, esquema `version: 1`)

```ts
interface FontRecord {
  version: 1;
  id: string;                 // nombre de carpeta, ^[a-z0-9-]+$
  family: string; category: string; license: string;
  sourceUrl: string; downloadedAt: string;
  faces: Array<{
    file: string;             // ^[a-z0-9._-]+$, p. ej. latin-normal-400.woff2
    subset: string; style: "normal" | "italic";
    weight: string;           // ^\d{3}( \d{3})?$ (p. ej. "400" o "400 700")
    unicodeRange?: string;
  }>;
}
```

La validación vive en `isValidRecord` e `isValidFace` (`src/cache.ts`). Los archivos se guardan en `<root>/<id>/<file>`; el registro solo es legible si su `manifest.json` es válido y existe cada archivo de cara listado.

### Frontmatter de notas

La única clave escrita es `frontyp-font: "<Family>"` (`FRONTMATTER_KEY` en `src/notes.ts`). El valor debe pasar `isSafeFamilyName`. Todas las demás claves, incluida `cssclasses`, se conservan mediante `processFrontMatter`.

### Extensión segura

Todavía no hay ejecutores de migraciones; cada archivo persistido lleva `version`. Para añadir un campo, mantén compatibilidad con `version: 1` asignando valores por defecto a campos ausentes durante la validación, o sube la versión y añade un paso de migración explícito en `validateSettings` / `CacheService.scan` al leer registros antiguos. Nunca confíes en valores del disco: valida expresiones regulares, rangos y nombres de familia antes de usarlos. Actualiza las pruebas en `tests/cache.test.ts` o `tests/i18n.test.ts` al añadir claves.

## 7. Arquitectura de la interfaz y el frontend

La entrada `src/main.ts` carga ajustes, fija el idioma, localiza la descripción del manifiesto, escanea la caché, carga las fuentes cacheadas, aplica los roles, registra la pestaña de ajustes y dos comandos, y conecta eventos del espacio de trabajo mediante una reaplicación con debounce de 200 ms.

| Superficie UI | Archivo / clase | Comportamiento |
| --- | --- | --- |
| Página de ajustes | `settings.ts` `FronTypSettingTab` | Cabecera con logo incrustado; roles; deslizador de tamaño; restablecer; lista de descargadas; instrucciones por nota; acerca de; desplegable de idioma al final |
| Selector de fuentes | `picker.ts` `CatalogPickerModal` | Búsqueda con debounce de 140 ms, chips de categoría, renderizado incremental en bloques de 100, vistas previas bajo demanda con `IntersectionObserver`, detalle, chips de estilo, botón Descargar desactivado hasta seleccionar |
| Progreso de descarga | `picker.ts` `DownloadProgressModal` | Contador, barra de porcentaje, cancelar; cerrar antes solicita cancelación |
| Confirmaciones | `picker.ts` `ConfirmModal` | Acciones destructivas explican consecuencias y opcionalmente quitan referencias del frontmatter |
| Sugerencia por nota | `picker.ts` `NoteFontSuggestModal` | Lista familias cacheadas más un centinela «Buscar en Google Fonts…» que abre el selector |
| Vistas previas | `preview.ts` `FontPreviewService` | Descarga una cara de vista previa para familias no cacheadas, limita peticiones concurrentes a 3, registra `FontFace` temporales y las limpia al cerrar |

**Estrategia de estado:** el estado persistido es `settings` (data.json) y los registros de fuentes en caché. El estado en ejecución vive en los mapas de `CatalogService`, `CacheService.records`, `FontLoader.documents` y `FontApplier.original`. `FronTypSettingTab.render()` incrementa `renderVersion` y aborta renderizados asíncronos obsoletos mientras lista tamaños de caché. `setLanguage()` y los cambios de rol vuelven a renderizar la pestaña abierta.

**Estilos:** `styles.css` usa solo CSS estático basado en variables de Obsidian (p. ej. `--background-primary`, `--interactive-accent`, `--size-4-*`, `--radius-l`, `--font-ui-small`) con clases `.frontyp-*`. Las reglas responsivas en `600px` y `480px` colapsan la cabecera y hacen flexibles los botones de acción. Los contornos `focus-visible` son de 2 px con el color de acento. `prefers-reduced-motion` desactiva la transición de progreso.

**i18n:** `src/i18n.ts` exporta `dictionaries`, `detectLocale(preference, obsidianLanguage)`, `setLocale`, `getLocale`, `t`, `tPlural`, `weightName`, `formatBytes`, `formatDate`. `detectLocale` devuelve una elección explícita `en`/`es`, o en `auto` mapea el idioma de Obsidian (con reserva a `localStorage.language` y luego `navigator.language`) a `es` si empieza con `es`, si no `en`. `tPlural` usa `Intl.PluralRules`; los diccionarios deben conservar claves y marcadores idénticos (probado).

## 8. Integración del motor principal

No hay motor de fuentes de terceros. El motor de renderizado es la API `FontFace` del navegador integrada mediante `FontLoader`:

- El plugin lee cada archivo WOFF2 de la caché de la bóveda con `adapter.readBinary`, lo codifica con `arrayBufferToBase64` y construye `new FontFace(family, url(data:font/woff2;base64,...) format("woff2"), { style, weight, unicodeRange, display: "swap" })`.
- Las caras cargadas se añaden al conjunto `document.fonts` de cada documento registrado; `unload` las elimina; `unloadAll` se ejecuta al descargar el plugin.
- Los roles globales se aplican fijando `--font-text-override` y `--font-interface-override` inline en `document.body`. Las fuentes por nota fijan el compuesto `--font-text` en el `contentEl` de la nota con `noteTextStack()`, que apila familia de nota → familia global de texto → `var(--font-text-theme)` → `var(--font-default)`.

**Guardas locales:** `cssQuote()` escapa barras invertidas y comillas dobles y rechaza caracteres de control; `isSafeFamilyName()` rechaza nombres vacíos o con caracteres de control; `FontApplier` toma una instantánea de los valores y prioridades inline originales para que el restablecimiento los recupere exactamente, incluidos valores `!important`.

**API de Obsidian usada:** `Plugin`, `PluginSettingTab`, `Setting`, `Modal`, `SuggestModal`, `Notice`, `debounce`, `getLanguage()`, `requestUrl`, `arrayBufferToBase64`, `MarkdownView`, `TFile` y tipos del paquete `obsidian`. El paquete marca `obsidian` y `electron` como externos.

**Manejo de activos en compilación:** `esbuild.config.mjs` carga `.png` con el loader `dataurl`; `src/settings.ts` importa `logoUrl from "./logo.png"` y lo renderiza como `<img class="frontyp-hero-logo">`, así que en ejecución no hace falta un archivo de imagen separado.

## 9. Subsistema del flujo secundario

Las fuentes por nota y el tamaño de letra son el segundo pilar, implementados en `src/notes.ts`, `src/apply.ts` y `src/main.ts`.

- **Ruta de lectura:** `metadataCache.getFileCache(file).frontmatter["frontyp-font"]`; los valores se recortan y validan con `isSafeFamilyName`; los inválidos se ignoran.
- **Ruta de escritura:** `fileManager.processFrontMatter(file, fn)` fija o borra solo `frontyp-font`. Los errores se convierten en `FontError("frontmatter-failed")`. Los nombres de familia inseguros lanzan `FontError("invalid-family")`.
- **Limpieza de referencias:** `countReferences(family)`, `getReferencingFiles(family)`, `clearReferences(family)` y `clearAllReferences()` recorren los archivos Markdown. Alimentan los diálogos de confirmación y la limpieza opcional al eliminar/vaciar/restablecer.
- **Límites del tamaño de nota:** `MIN_NOTE_FONT_SIZE = 8`, `MAX_NOTE_FONT_SIZE = 48`; `validateNoteFontSize` redondea números finitos dentro del rango y devuelve `null` en caso contrario. `applyNoteSize` añade `.frontyp-note-size` y fija `--frontyp-note-size` en la vista de nota; `styles.css` lo mapea a `--font-text-size`, `--font-size` y `font-size` para vistas de lectura y código. El restablecimiento quita clase y propiedad.
- **Momento de aplicación:** las vistas abiertas se reaplican en `file-open`, `active-leaf-change`, `layout-change` y `changed` de `metadataCache` mediante un debounce de 200 ms. Si una familia referenciada no está en caché/cargada, se quita la sobrescritura por nota y se muestra un solo aviso por familia y sesión.
- **Ventanas emergentes:** `mirrorGlobalsToPopouts()` captura las sobrescrituras inline originales por `Document` la primera vez que lo ve, aplica las familias globales actuales con `applyGlobalOverride()` y restaura la instantánea al restablecer/descargar. `syncDocuments()` carga las fuentes cacheadas en documentos nuevos.

## 10. Integraciones

| Endpoint | Cuándo | Propósito | Datos enviados / recibidos |
| --- | --- | --- | --- |
| `https://fonts.googleapis.com/css2?family=...` | Al descargar una fuente o una vista previa no cacheada | Obtener CSS `@font-face` con URL WOFF2 | Consulta: nombre de familia, `ital,wght@…`, `display=swap`, User-Agent opcional de Chrome móvil; recibe CSS |
| `https://fonts.gstatic.com/*.woff2` | Inmediatamente tras parsear el CSS | Descargar binarios de fuente | Solo GET; recibe bytes WOFF2 (máx. 5 MB) |
| `https://api.fontsource.org/v1/fonts` | Solo vía `npm run catalog` en compilación | Regenerar `src/catalog.json` | GET de metadatos de fuentes de Fontsource |

**No hay credenciales, claves de API, cookies ni flujos OAuth.** El almacenamiento en caché es local: el CSS no se cachea por separado; los binarios y metadatos de caras se guardan en `<configDir>/fonts/frontyp/<id>/`. Las vistas previas de filas del selector viven en memoria (`FontPreviewService`) y se limpian al cerrar el modal.

## 11. Interiores del subsistema de red

El flujo de descarga se reparte entre `src/google-fonts.ts` y `src/css-parse.ts`.

1. **Construcción de peticiones — `buildCssUrl(font, selection)`:** una URL por estilo seleccionado. Los nombres de familia se codifican (espacios → `+`). Las fuentes estáticas emiten tuplas `styleIndex,weight` unidas por `;`; las variables con más de un peso emiten un rango `styleIndex,min..max`. Normal usa índice de estilo 0 y cursiva 1. Una selección vacía no devuelve URL.
2. **Obtención de CSS — `fetchCss`:** pide el CSS con User-Agent de Chrome Android moderno; si esa petición lanza error, reintenta una vez sin User-Agent personalizado. Respuestas distintas de 200 se mapean a `network`.
3. **Parseo CSS — `parseFontFaces`:** normaliza CRLF, empareja bloques `@font-face` con comentario opcional de subconjunto (p. ej. `/* latin */`), extrae `font-family`, `font-style`, `font-weight`, `unicode-range` y la primera URL permitida `https://fonts.gstatic.com/...woff2` de `src`. Deduplica por URL, rechaza estilos/pesos no soportados, bloques malformados y hosts ajenos. `selectSubsetFaces` conserva `latin` y `latin-ext`; cae a `defSubset`; si no, no devuelve ninguna.
4. **Descarga binaria — `downloadBinary(url)`:** vuelve a comprobar `isAllowedFontUrl` (HTTPS, host `fonts.gstatic.com`, ruta terminada en `.woff2`), obtiene, rechaza códigos distintos de 200, rechaza búferes mayores a `MAX_FONT_FILE_BYTES` (5 MB) y verifica que los cuatro primeros bytes sean `wOF2`.
5. **Orquestación — `downloadFont(service, font, selection, existing, hooks)`:** omite caras ya presentes en `existing` por clave `subset|style|weight`, calcula nombres deterministas `<subset>-<style>-<weight-con-guiones_bajos>.woff2`, descarga secuencialmente con hooks de progreso y comprobaciones de cancelación antes/después de cada petición, fusiona con caras existentes y construye un registro `version: 1`. Las URL de estilos fallidos se informan en `failedUrls` mientras otros estilos pueden tener éxito.
6. **Almacenamiento — `CacheService.save`:** valida el registro, crea directorios, escribe cada binario nuevo en `<file>.tmp` y lo renombra atómicamente, omite archivos finales existentes, escribe `manifest.json` al final, revierte archivos nuevos y temporales si falla, actualiza el mapa en memoria y luego poda archivos huérfanos no referenciados por el registro.

**Manejo de fallos:** `startDownload` en `main.ts` evita descargas concurrentes (`downloading`), abre `DownloadProgressModal`, llama a `downloadFont`, guarda con `CacheService`, recarga la entrada de `FontLoader`, aplica el destino rol/nota/caché, avisa de fallos parciales y siempre reinicia las banderas. Un `FontError("cancelled")` muestra aviso de cancelación; otros errores pasan por `notifyError`.

**Derivación de claves/cifrado:** no aplica; el subsistema no guarda secretos ni cifra. **Pruebas:** `tests/google-fonts.test.ts` usa fixtures de CSS estático/variable/cursiva, bloques malformados y ajenos, rechazos por límite/firma, reintento sin UA, fallos parciales de estilo, omisión de caras existentes y cancelación; `tests/cache.test.ts` cubre reversión, limpieza de temporales, poda de huérfanos y validación.

## 12. Subsistema de segundo plano y mantenimiento

No existe un proceso separado en segundo plano. El mantenimiento ocurre dentro del ciclo de vida del plugin y de acciones del usuario:

| Mecanismo | Disparador | Efecto |
| --- | --- | --- |
| `cache.scan()` al inicio | `onload` | Lista carpetas de `fonts/frontyp`, valida cada `manifest.json` y archivos de caras, avisa IDs de carpeta inválidos (8 s) y los ignora |
| Carga de fuentes al inicio | `onload` | Carga cada registro cacheado en `FontLoader`; los fallos se notifican pero no bloquean el arranque |
| Debounce del espacio de trabajo | `file-open`, `active-leaf-change`, `layout-change`, `changed` de metadatos | `syncDocuments()`, `mirrorGlobalsToPopouts()`, `reapplyNoteFonts()` tras 200 ms |
| Sincronización de descripción del manifiesto | Mutaciones DOM con modal de ajustes abierto | Temporizador de 100 ms actualiza el texto visible entre inglés/español tras cambiar idioma |
| Eliminar/vaciar caché | Confirmación del usuario | Restablece roles afectados, limpia frontmatter si se pide, descarga caras, borra directorios de fuentes y refresca ajustes |
| Descarga del plugin | Deshabilitar/recargar | Cancela debounce, desconecta observador, restaura ventanas emergentes y sobrescrituras globales, descarga todos los FontFace y limpia avisos |

Constantes de retención: no hay poda automática ni copias de seguridad; las carpetas de caché permanecen hasta que el usuario elimina una fuente o vacía la caché. Los archivos huérfanos dentro de un directorio de fuente válido solo se eliminan tras guardar correctamente ese registro. Semántica de fusión al añadir estilos: las caras nuevas se añaden al registro existente tras omitir caras cuya clave `subset|style|weight` ya existe.

## 13. Ejecución alternativa

FronTyp no tiene vista previa web, modo CLI ni compilación para navegador. Las alternativas son:

- **Modo vigilancia (`npm run dev`):** esbuild recompila `dist/main.js` continuamente con source maps inline; igualmente debes cargar el plugin dentro de Obsidian y recargarlo o apagarlo/encenderlo para tomar cambios.
- **Arnés de pruebas:** Vitest ejecuta los mismos módulos TypeScript en Node con `obsidian` aliasado a un mock; las pruebas DOM usan happy-dom. No hay interfaz real de Obsidian en pruebas, así que el diseño de ajustes, modales y comportamiento táctil debe verificarse en Obsidian.
- **Generador de catálogo (`scripts/build-catalog.mjs`):** script ESM solo para Node sin dependencia de Obsidian; usa `fetch` global, valida al menos 1,000 entradas, deduplica IDs/familias y escribe `src/catalog.json`. Diferencia de comportamiento: contacta Fontsource y nunca se empaqueta en el plugin.

## 14. Modelo de seguridad

| Activo / amenaza | Control | Dónde se aplica |
| --- | --- | --- |
| URL CSS no confiables / SSRF | Solo se aceptan URL `https` del host `fonts.gstatic.com` terminadas en `.woff2`; el parseo solo extrae URL que cumplen | `src/css-parse.ts` `isAllowedFontUrl`, `woff2Url`; `src/google-fonts.ts` `downloadBinary` |
| Archivos de fuente enormes o falsos | Límite de 5 MB por archivo; la firma `wOF2` debe coincidir antes de aceptar | `src/google-fonts.ts` `MAX_FONT_FILE_BYTES`, `hasWoff2Signature` |
| Inyección CSS vía nombres de familia | Se rechazan caracteres de control; se escapan barras invertidas y comillas; los valores siempre se entrecomillan | `src/css.ts` `isSafeFamilyName`, `cssQuote`; usado por `apply.ts`, `google-fonts.ts`, `catalog.ts` |
| Recorrido de rutas en caché o nombres de archivo | IDs de fuente `^[a-z0-9-]+$`, nombres `^[a-z0-9._-]+$`, pesos `^\d{3}( \d{3})?$`; temporales con sufijo fijo; poda solo dentro del directorio del registro | `src/cache.ts` `isValidRecord`, `save`, `delete`; `src/google-fonts.ts` `faceFileName` |
| Escrituras parciales/corruptas | Binarios escritos en `.tmp` y luego renombrados; manifiesto al final; reversión elimina archivos nuevos y temporales si falla | `src/cache.ts` `save` |
| Modificación accidental de notas | Solo se fija/borra `frontyp-font` mediante `processFrontMatter`; nombres validados; `cssclasses` intacto | `src/notes.ts` `NoteFontService` |
| Pérdida de sobrescrituras originales del tema | Valores y prioridades inline originales capturados y restaurados al restablecer/descargar, incluidas ventanas emergentes | `src/apply.ts` `captureOriginalOverrides`, `applyGlobalOverride`; `src/main.ts` `restorePopouts` |
| Código remoto o telemetría | Sin `eval`/etiquetas script dinámicas/HTML remoto; red limitada a endpoints de fuentes; sin analítica | Todo `src/`; endpoints auditados en `src/google-fonts.ts`, `src/preview.ts` |
| CSS roto en WebViews móviles antiguos | Sin `adoptedStyleSheets`; `FontFace` + variables CSS inline; hoja estática únicamente | `src/font-loader.ts`, `src/apply.ts`, `styles.css` |

**Compromisos conocidos:** la autenticidad de fuentes depende de la firma mágica `wOF2` más HTTPS a `fonts.gstatic.com`, no de una firma criptográfica ni un hash; la instantánea del catálogo se confía porque va empaquetada en compilación (regenera con `npm run catalog` solo desde redes confiables); la cabecera User-Agent enviada a Google Fonts es una cadena estática de Chrome móvil moderno usada solo para obtener CSS WOFF2; no hay sandbox para el plugin más allá del modelo de plugins de Obsidian. No se almacenan secretos, claves, tokens ni credenciales en el repositorio ni en los datos del plugin.

## 15. Particularidades de plataforma

- **Móvil y escritorio:** `manifest.json` declara `"isDesktopOnly": false` y `"minAppVersion": "1.5.0"`. El plugin evita APIs de Node/Electron en código de ejecución y usa `requestUrl` y el adaptador de bóveda de Obsidian.
- **Toque y diseño:** `styles.css` impone alturas mínimas de 44 px en bloques orientados a móvil y apila diseños de modales/ajustes en `600px`/`480px`; el logo de ajustes escala de 96 px a 72 px por debajo de 600 px.
- **Ventanas emergentes:** las instancias `Document` se rastrean explícitamente; `FontLoader.loadIntoNewDocuments` registra documentos nuevos y carga fuentes cacheadas en ellos; `applyGlobalOverride` y `restorePopouts` manejan las variables de su `body`.
- **Verificación Android/iOS:** las pruebas automáticas no pueden abrir Obsidian en un dispositivo; la verificación móvil real está explícitamente pendiente en el README y la guía de usuario.
- **Empaquetado/firma:** el plugin es JavaScript/CSS/JSON plano; no hay binario nativo, almacén de claves ni paso de firma de código en este repositorio. Nunca subas claves de firma, almacenes de claves, archivos `.env` ni credenciales. Si una distribución futura exige un artefacto firmado, genera y guarda las claves fuera del repositorio.

## 16. Flujo de publicación

No hay flujo de CI en este repositorio; las publicaciones se producen localmente en este orden:

1. Actualiza la versión en **todos** los sitios: `manifest.json` (`version`), `package.json` (`version`), `package-lock.json` (`version` raíz y `packages[""] .version`) y añade la nueva entrada en `versions.json` que mapea la versión del plugin a `minAppVersion` (actualmente `"1.0.1": "1.5.0"`, conservando entradas anteriores).
2. Ejecuta `npm ci` y `npm run check` (lint, typecheck, 120 pruebas, compilación de producción).
3. Verifica que `dist/manifest.json` y `dist/versions.json` coincidan con la versión prevista y que `dist/main.js` incruste el `src/logo.png` y el catálogo actuales.
4. Los artefactos de publicación son los archivos de `dist/`: `main.js`, `manifest.json`, `styles.css` y `versions.json`. Adjúntalos a la release o cópialos a una bóveda en `<configDir>/plugins/frontyp/`.
5. Ten en cuenta que la `description` de `manifest.json` está en inglés en disco; en ejecución FronTyp actualiza `this.manifest.description` (y la entrada del mapa de manifiestos registrados si es distinta) y sincroniza la descripción visible en el DOM de ajustes de plugins de la comunidad según el idioma activo. La descripción localizada vive en `src/i18n.ts` `plugin.description`.

`.gitignore` excluye `node_modules/`, coverage, logs, `.env*`, carpetas de editor y artefactos de herramientas. `dist/` se versiona a propósito para que el repositorio incluya artefactos listos para instalar; vuelve a ejecutar `npm run build` y confirma los archivos actualizados de `dist/` cada vez que cambie el código.

## 17. Pruebas

| Archivo de prueba | Qué demuestra | Enfoque |
| --- | --- | --- |
| `tests/css.test.ts` | Entrecomillado, escape, rechazo de caracteres de control, la pila compuesta nunca fija variables de tema | Pruebas unitarias puras de `src/css.ts` |
| `tests/google-fonts.test.ts` | Construcción de URL (estática/variable/cursiva/rangos), fixtures del parser CSS, selección de subconjunto, lista blanca de URL, firma WOFF2, límite de 5 MB, reintento de obtención, orquestación de descarga, omisión de caras existentes, cancelación, fallo parcial | Pruebas con fixtures y `RequestFn` inyectado |
| `tests/cache.test.ts` | Ruta raíz de caché, guardado atómico, escaneo de carpetas inválidas, reversión si falla el manifiesto, limpieza de temporales si falla el renombrado, preservación de binarios existentes, poda de huérfanos, borrado, tamaños, validación de registros/caras | `AdapterLike` falso en memoria |
| `tests/notes.test.ts` | Lectura/recorte/ignorar frontmatter inválido, escritura conservando otras claves, nunca tocar `cssclasses`, borrar solo `frontyp-font`, rechazo de familia insegura, mapeo de errores de escritura, conteo y limpieza de referencias | Mock de caché de metadatos y `processFrontMatter` |
| `tests/preview.test.ts` | La petición de vista previa prefiere normal/400 con reservas, la selección de cara prefiere latin y luego latin-ext | Pruebas unitarias puras |
| `tests/apply.test.ts` | Captura de sobrescrituras originales, replicación/restablecimiento con prioridad, independencia de roles globales, compuesto por nota, sin fugas, límites y limpieza de tamaño de nota, regresión de restablecimiento en ventana emergente | `Window` de happy-dom |
| `tests/i18n.test.ts` | Paridad de claves, valores no vacíos, paridad de marcadores, pares plurales, mapeo de idioma, preferencia de idioma frente al de Obsidian, interpolación, selección de plural, nombres de peso, formato de bytes/fecha | Pruebas unitarias puras |

Totales: **7 archivos, 120 pruebas** (`npm run test`). Para añadir una prueba, crea o amplía un archivo que coincida con `tests/**/*.test.ts` usando `describe`/`it` de Vitest; usa el mock aliasado de `obsidian` o construye dependencias explícitamente. Si el código bajo prueba importa una nueva exportación de `obsidian`, añádela a `tests/mocks/obsidian.ts`.

**No cubierto:** renderizado real de la interfaz de Obsidian, WebViews móviles en dispositivos Android/iOS físicos, disponibilidad real de Google Fonts, fallos reales de red y rendimiento en bóvedas muy grandes. Los cambios de interfaz requieren verificación manual en una bóveda aislada.

## 18. Licencias y avisos

El código de FronTyp está bajo la **PolyForm Noncommercial License 1.0.0** (SPDX `PolyForm-Noncommercial-1.0.0`), elegida por el propietario del proyecto porque el uso no comercial debe ser libre mientras el uso comercial requiere autorización previa por escrito del titular del copyright, **abismalmx**. Es una licencia de código disponible, no una licencia de código abierto aprobada por OSI. Conserva `LICENSE` y la línea `Required Notice` de `NOTICE` (repetida también al final de `LICENSE`). El software se ofrece sin garantía.

El material de terceros **no** está cubierto por la licencia del proyecto:

- **Metadatos del catálogo:** generados desde la API de Fontsource en compilación; `src/catalog.json` guarda identificadores de licencia por familia (actualmente 1,923 `OFL-1.1`, 35 `Apache-2.0`, 5 `UFL-1.0`). Mantén `THIRD-PARTY-NOTICES.md` sincronizado si cambian las cifras o fuentes del catálogo.
- **Fuentes:** descargadas en ejecución desde Google Fonts y no redistribuidas en este repositorio; los usuarios deben cumplir la licencia de cada familia.
- **Dependencias de desarrollo:** listadas con sus licencias en `THIRD-PARTY-NOTICES.md`; no se empaquetan en `dist/main.js`.

Al añadir código, datos, imágenes o dependencias, actualiza `THIRD-PARTY-NOTICES.md` y verifica que la licencia sea compatible con la redistribución bajo los términos no comerciales del proyecto. No añadas un archivo de licencia separado que pretenda relicenciar material de terceros.

## 19. Contribuir

1. Crea una rama desde la rama predeterminada y mantén los cambios enfocados; no reescribas archivos no relacionados ni subas la salida generada `dist/`.
2. Ejecuta `npm run check` antes de abrir un cambio; las cuatro etapas (lint, typecheck, 120 pruebas, compilación de producción) deben pasar.
3. Los cambios de comportamiento necesitan una prueba de regresión cuando la lógica sea comprobable en Vitest; los cambios de interfaz deben describirse con los pasos exactos de Obsidian y el resultado esperado (consulta los procedimientos de la guía de usuario).
4. Mantén los diccionarios inglés y español de `src/i18n.ts` en paridad (claves, marcadores y pares plurales se prueban) y actualiza ambos idiomas del README/guías cuando cambie una afirmación visible.
5. Nunca subas credenciales, claves de API, tokens, claves privadas, almacenes de claves, archivos `.env`, rutas personales de bóveda ni configuración local de la máquina. No añadas telemetría ni nuevos endpoints de red sin documentarlos en las secciones de seguridad e integraciones.
6. Al añadir una nueva dependencia o activo de terceros, registra su licencia en `THIRD-PARTY-NOTICES.md` y confirma que puede distribuirse bajo los términos de licencia del proyecto.

## 20. Solución de problemas

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| `npm run check` falla en lint | Variable sin usar o violación de regla ESLint | Corrige o prefija argumentos intencionalmente sin usar con `_` según la configuración |
| Typecheck falla en importaciones `obsidian` | Desajuste de mock o paquete de tipos | Asegura `obsidian@^1.16.0` instalado y que `tsconfig.json` incluya `src` y `tests` |
| Vitest no resuelve `obsidian` | Falta una exportación en el mock | Añade la exportación usada a `tests/mocks/obsidian.ts` o el alias en `vitest.config.mts` |
| `npm run catalog` termina con código 1 | Error de red, carga inesperada de la API, ID/familia duplicada o menos de 1,000 entradas | Revisa conectividad a `api.fontsource.org` y el error de validación impreso |
| Falta `dist/main.js` tras compilar | La compilación falló antes de esbuild o no se creó `outDir` | Ejecuta `npm run build` y lee el primer error; `esbuild.config.mjs` copia activos al finalizar |
| El plugin carga pero no aplica fuentes | Fuente no descargada en este dispositivo, falta caché o fallo del cargador | Comprueba `data.json` frente a `<configDir>/fonts/frontyp/<id>/manifest.json` y archivos de caras; usa **Descargar** en la fila del rol |
| Restablecer un rol deja CSS incorrecto en ventana emergente | Instantánea de ventana emergente no capturada o invalidada | Abre una ventana emergente nueva, revisa la ruta de `captureOriginalOverrides` y `restorePopouts`; la prueba de regresión `apply.test.ts` cubre el restablecimiento |
| El texto no cambia en una nota | Una regla del tema fija `font-family` en vista previa/editor | Prueba con el tema predeterminado; comprueba si el tema usa `!important` en consumidores de `--font-text` |
| Cambiar idioma no actualiza la descripción en la lista de plugins | Modal de ajustes no reabierto o clase DOM distinta | Reabre **Ajustes → Plugins de la comunidad**; revisa el selector `[class*="desc"]` de `syncVisibleManifestDescription` frente al marcado actual de Obsidian |
| Problema visual solo en móvil | El WebView real difiere del escritorio | Prueba en dispositivo Android/iOS físico; mantén la regla sin `adoptedStyleSheets` y objetivos de 44 px |
| La versión publicada muestra una versión vieja | Desajuste entre manifiesto/paquete/versiones o `dist/` obsoleto | Actualiza todos los campos de versión, recompila con `npm run check` y copia archivos frescos de `dist/` |
