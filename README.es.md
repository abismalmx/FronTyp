<div align="center">

<img src="docs/assets/logo.png" alt="FronTyp" width="140" height="140" />

# FronTyp — Google Fonts para notas e interfaz de Obsidian

[![Obsidian](https://img.shields.io/badge/Obsidian-%3E%3D1.5.0-7C3AED)](https://obsidian.md)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-PolyForm--Noncommercial--1.0.0-orange.svg)](LICENSE)
[![Privacy](https://img.shields.io/badge/Privacy-sin%20telemetr%C3%ADa-brightgreen)](#privacidad-y-modelo-de-seguridad)

**Elige fuentes de un catálogo empaquetado de Google Fonts, aplícalas a tus notas o a la interfaz de Obsidian y sigue usándolas sin conexión.**  
*Pensado primero para móvil en Obsidian para Android, iOS y escritorio, con excepciones por nota y caché local de fuentes.*

<p><a href="README.md">English</a> | <strong>Español</strong></p>

<p>
  📖 <strong>Guía de usuario:</strong> <a href="docs/user-guide.es.md">Español</a> &bull; <a href="docs/user-guide.en.md">English</a>
  &nbsp;&bull;&nbsp;
  💻 <strong>Guía de desarrollador:</strong> <a href="docs/developer-guide.es.md">Español</a> &bull; <a href="docs/developer-guide.en.md">English</a>
</p>

</div>

## Tabla de contenidos

- [Vista general](#vista-general)
- [Qué lo hace diferente](#qué-lo-hace-diferente)
- [Funciones](#funciones) — [Biblioteca de fuentes y selector](#biblioteca-de-fuentes-y-selector) · [Roles globales](#roles-globales) · [Sobrescrituras por nota y tamaño](#sobrescrituras-por-nota-y-tamaño) · [Caché sin conexión](#caché-sin-conexión) · [Ajustes e idioma](#ajustes-e-idioma)
- [Privacidad y modelo de seguridad](#privacidad-y-modelo-de-seguridad)
- [Requisitos](#requisitos)
- [Instalación](#instalación)
- [Compilar y desarrollar](#compilar-y-desarrollar)
- [Dónde se guardan tus datos](#dónde-se-guardan-tus-datos)
- [Estado y límites conocidos](#estado-y-límites-conocidos)
- [Documentación](#documentación)
- [Licencia](#licencia)
- [Reconocimientos](#reconocimientos)

## Vista general

FronTyp es un plugin de Obsidian que incorpora un catálogo empaquetado de **1,963 familias de Google Fonts** a tu bóveda. Puedes elegir una fuente para el texto de tus notas, otra independiente para la interfaz de Obsidian y una fuente opcional por nota mediante la paleta de comandos y la clave `frontyp-font` del frontmatter. Las familias se descargan bajo demanda desde Google Fonts, se verifican y se guardan dentro de la carpeta de configuración de tu bóveda para que sigan funcionando sin internet.

El plugin se ejecuta en el entorno de plugins de Obsidian: sin Node.js, sin APIs de Electron y sin código remoto. Solo el script generador del catálogo `scripts/build-catalog.mjs` usa Node, y únicamente en tiempo de compilación. La decisión de diseño principal es **móvil primero**: una página de ajustes compacta, controles táctiles de 44 px, sin `adoptedStyleSheets` y una caché local que sobrevive reinicios y uso sin conexión.

## Qué lo hace diferente

| Capacidad | FronTyp | **Apariencia → Fuente de texto** integrada de Obsidian |
| --- | --- | --- |
| Catálogo de Google Fonts integrado | 1,963 familias, con búsqueda y filtro por categoría | Solo fuentes ya instaladas en el dispositivo |
| Fuente separada para la interfaz de Obsidian | Sí, independiente del texto de las notas | No |
| Fuente por nota | Sí, mediante el frontmatter `frontyp-font` | No |
| Tamaño del texto de notas ajustable (8–48 px) | Sí, en lectura y edición | No con un deslizador numérico |
| Funciona sin conexión tras descargar | Sí, las fuentes se guardan en la bóveda | Depende de las fuentes del sistema |
| Destinos de red | Solo `fonts.googleapis.com` y `fonts.gstatic.com` | Ninguno |

## Funciones

### Biblioteca de fuentes y selector

- Catálogo empaquetado generado desde metadatos de Fontsource: 1,963 familias de Google Fonts con cobertura latina, 569 de ellas variables.
- Búsqueda por nombre de familia y filtro por categoría: sans serif (722), serif (353), display (476), manuscrita (360), monoespaciada (52).
- Vista de detalle con vista previa en vivo, categoría, estilos disponibles, pesos, licencia, indicador de fuente variable y enlace a Google Fonts.
- Elige **Normal** y/o **Cursiva**; cada estilo seleccionado descarga todos sus pesos, y los estilos ya descargados aparecen marcados para añadir los que falten después con **Añadir estilos**.
- Las descargas muestran progreso y se pueden cancelar sin dejar archivos parciales en la caché.

### Roles globales

- **Texto de las notas**: aplica una fuente a la vista de lectura y a la vista previa en vivo mediante la variable `--font-text-override` de Obsidian.
- **Interfaz**: aplica otra fuente a la interfaz de Obsidian mediante `--font-interface-override`; no cambia el sistema operativo.
- Restablecer cualquiera de los roles recupera el valor inline y la prioridad exactos que Obsidian tenía antes de FronTyp (incluidas las ventanas emergentes).
- Si la fuente elegida no está en el dispositivo actual, el rol lo indica y ofrece descargarla de nuevo en lugar de descartar tu elección en silencio.
- El texto de muestra en ajustes permite ver cómo se ve la fuente actual.

### Sobrescrituras por nota y tamaño

- Los comandos **FronTyp: Asignar fuente a la nota actual** y **FronTyp: Quitar fuente de la nota actual** leen y escriben solo la clave `frontyp-font` del frontmatter de la nota; `cssclasses` nunca se toca.
- Una fuente específica de nota tiene como respaldo la fuente global de notas y después la pila de fuente del tema y la predeterminada.
- **Tamaño de letra de las notas** ajusta el texto de las notas de 8 a 48 px en lectura y edición, con restablecimiento al tamaño de Obsidian. Se aplica al instante a las notas abiertas y persiste.

### Caché sin conexión

- Los archivos de fuente descargados y un `manifest.json` por familia viven en `<configDir>/fonts/frontyp/<font-id>/` dentro de la bóveda.
- Al iniciar, las fuentes en caché se cargan desde el disco en el conjunto `FontFace` de Obsidian, así que el modo avión y los reinicios siguen funcionando.
- Eliminar una fuente o vaciar la caché pide confirmación y explica las consecuencias; también puedes quitar `frontyp-font` de las notas que la referencian.
- En ajustes se muestra el tamaño por familia y el tamaño total de la caché.

### Ajustes e idioma

- Las secciones de ajustes cubren fuentes, roles, tamaño de notas, fuentes descargadas, instrucciones por nota, acerca de e idioma, en ese orden.
- El idioma de la interfaz puede ser **Automático (según Obsidian)**, **English** o **Español**; la elección se aplica al instante en ajustes, diálogos, avisos y comandos, y la descripción del plugin en la lista de plugins de la comunidad sigue el mismo idioma.
- Toda la interfaz está traducida al inglés y al español con claves y formas plurales coincidentes.

## Privacidad y modelo de seguridad

- **Sin telemetría, analítica, reportes de fallos ni código remoto.** El contenido de tus notas nunca sale de tu dispositivo.
- Las peticiones de red van solo a `fonts.googleapis.com` (CSS) y `fonts.gstatic.com` (archivos WOFF2), por HTTPS. Durante el desarrollo, `npm run catalog` contacta `api.fontsource.org` solo en tiempo de compilación.
- Las URL de fuentes deben usar HTTPS, el host `fonts.gstatic.com` y terminar en `.woff2`; los archivos se rechazan si superan 5 MB o carecen de la firma `wOF2`.
- Los nombres de familia se validan y se entrecomillan para CSS; se rechazan caracteres de control. Los identificadores de caché, nombres de archivo y valores de frontmatter se validan con patrones estrictos.
- Las fuentes se cargan con la API `FontFace` y variables CSS inline. Sin `eval`, sin inyección remota de HTML/CSS y sin `adoptedStyleSheets`.
- Al descargar el plugin se restauran las variables inline originales y se descargan todas las caras de fuente.

## Requisitos

| Destino | Requisitos |
| --- | --- |
| Obsidian de escritorio | Obsidian 1.5.0 o posterior en Windows, macOS o Linux |
| Obsidian móvil | Obsidian 1.5.0 o posterior en Android o iOS (el plugin declara `isDesktopOnly: false`) |
| Compilar desde el código | Node.js 18+ y npm (el script `catalog` usa `fetch` global) |
| Red | Acceso a internet solo para la primera descarga de cada fuente (o para regenerar el catálogo) |
| Almacenamiento | Espacio en la carpeta de configuración de la bóveda para los archivos WOFF2 descargados |

## Instalación

### Archivos precompilados

Los archivos listos para instalar están en [`dist/`](dist/): `main.js`, `manifest.json`, `styles.css` y `versions.json`. Copia `main.js`, `manifest.json` y `styles.css` en `<tu bóveda>/.obsidian/plugins/frontyp/` y activa el plugin en Obsidian. Si cambias el código, vuelve a generar estos archivos con `npm run build`.

### Desde el código

1. Clona o descarga este repositorio.
2. Instala las dependencias y compila:
   ```bash
   npm ci
   npm run check
   ```
3. Copia `dist/main.js`, `dist/manifest.json` y `dist/styles.css` en `<tu bóveda>/.obsidian/plugins/frontyp/`.
4. En Obsidian, abre **Ajustes → Plugins de la comunidad**, desactiva el **Modo restringido** si hace falta y activa **FronTyp**.
5. Abre **Ajustes → FronTyp** y comprueba que aparecen la cabecera con el logo, la descripción y la sección **Texto de las notas**.

**Resultado esperado:** FronTyp aparece como activado y su página de ajustes se abre con el selector de idioma al final.

### Actualización

Obtén el código nuevo, vuelve a ejecutar `npm ci && npm run check` y reemplaza los mismos tres archivos en `<tu bóveda>/.obsidian/plugins/frontyp/`. Recarga Obsidian o apaga y enciende el plugin. Los ajustes, las fuentes descargadas y el frontmatter de las notas se conservan. Al publicar, mantén `manifest.json`, `package.json` y `versions.json` en la misma versión.

## Compilar y desarrollar

| Comando | Qué hace |
| --- | --- |
| `npm ci` | Instala las dependencias de desarrollo desde `package-lock.json` |
| `npm run dev` | Vigila `src/main.ts` y recompila `dist/main.js` con source maps inline |
| `npm run build` | Comprueba tipos con `tsc --noEmit` y escribe el paquete de producción en `dist/` |
| `npm run lint` | Ejecuta ESLint en todo el proyecto |
| `npm run typecheck` | Ejecuta `tsc --noEmit` |
| `npm run test` | Ejecuta la suite de Vitest (8 archivos, 122 pruebas) |
| `npm run check` | Ejecuta lint, typecheck, pruebas y compilación de producción en orden |
| `npm run catalog` | Regenera `src/catalog.json` desde la API de Fontsource (requiere red) |

La compilación usa esbuild con archivos `.png` incrustados como data URLs, así que el logo de la cabecera de ajustes va dentro de `dist/main.js`. No hay servidor de desarrollo ni puerto de escucha. Consulta la [guía de desarrollador](docs/developer-guide.es.md) para la arquitectura, los formatos de datos y el mapa completo de pruebas.

## Dónde se guardan tus datos

| Ruta | Contenido |
| --- | --- |
| `<bóveda>/<configDir>/plugins/frontyp/data.json` | Ajustes del plugin: `textFontId`, `interfaceFontId`, `noteFontSize`, `language` y `version` del esquema |
| `<bóveda>/<configDir>/fonts/frontyp/<font-id>/manifest.json` | Registro de la fuente descargada: familia, categoría, licencia, URL de origen, fecha de descarga y lista de caras |
| `<bóveda>/<configDir>/fonts/frontyp/<font-id>/*.woff2` | Binarios de fuente descargados |
| Frontmatter de `<bóveda>/**/*.md` | Clave opcional `frontyp-font: "Family Name"` escrita solo por los comandos por nota |
| `<bóveda>/<configDir>/plugins/frontyp/main.js`, `manifest.json`, `styles.css` | Archivos instalados del plugin |

`<configDir>` es `.obsidian` en una bóveda estándar. FronTyp no sube los ajustes ni las fuentes en caché a ningún sitio. Desinstalar el plugin puede dejar la carpeta de caché `fonts/frontyp/`; bórrala manualmente o usa **Borrar toda la caché** antes.

## Estado y límites conocidos

- **Versión:** 1.0.2 (`manifest.json`, `package.json`, `versions.json`).
- **Comprobaciones automáticas:** lint, typecheck estricto, 122 pruebas de Vitest y compilación de producción pasan.
- **Escritorio:** probado de forma básica en una bóveda aislada.
- **Móvil (dispositivo Android/iOS real):** pendiente de verificación por el propietario; la emulación de escritorio no es un sustituto.
- Solo están en el catálogo las familias con subconjuntos Latin o Latin Extended; otros alfabetos no se soportan en esta versión.
- Añadir una fuente requiere internet; el catálogo va empaquetado y nunca se descarga en tiempo de ejecución.
- Un tema que fije `font-family` directamente en `.markdown-preview-view` o `.cm-scroller` puede ganarle a la variable por nota; todavía no existe un modo «forzar sobre el tema».
- La primera descarga de una familia obtiene su CSS y todas las caras de los estilos seleccionados, así que las familias grandes tardan más y ocupan más caché.
- La descripción del plugin en `manifest.json` está en inglés en disco; el plugin en ejecución la localiza en memoria y en la lista de plugins de la comunidad según el idioma activo.
- El uso comercial requiere autorización previa por escrito del titular del copyright (consulta [Licencia](#licencia)).

## Documentación

| Documento | Español | English |
| --- | --- | --- |
| Guía de usuario | [docs/user-guide.es.md](docs/user-guide.es.md) | [docs/user-guide.en.md](docs/user-guide.en.md) |
| Guía de desarrollador | [docs/developer-guide.es.md](docs/developer-guide.es.md) | [docs/developer-guide.en.md](docs/developer-guide.en.md) |
| Avisos de terceros | [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) | — |
| Licencia | [LICENSE](LICENSE) | — |
| Aviso requerido | [NOTICE](NOTICE) | — |

## Contribuidores

- **abismalmx** — autor y mantenedor.
- **Renovate Bot** ([`renovate[bot]`](https://github.com/apps/renovate)) — pull requests automáticos de actualización de dependencias y parches de seguridad.

## Licencia

FronTyp se distribuye bajo la **PolyForm Noncommercial License 1.0.0** (SPDX: `PolyForm-Noncommercial-1.0.0`), una licencia de código disponible redactada por PolyForm Project; **no** es una licencia de código abierto aprobada por OSI. Puedes usar, modificar y redistribuir el software para cualquier propósito no comercial, incluidos proyectos personales, estudio, aficiones y uso por organizaciones benéficas, educativas, de investigación pública, de seguridad o salud pública, de protección ambiental y gubernamentales, siempre que conserves los términos de la licencia y la línea `Required Notice`. **Cualquier uso comercial requiere autorización previa por escrito del titular del copyright, abismalmx.** El software se ofrece sin garantía. Consulta [LICENSE](LICENSE) y [NOTICE](NOTICE) para los términos completos; este resumen no es asesoría legal.

## Reconocimientos

- [Google Fonts](https://fonts.google.com) y los autores de cada familia tipográfica, por las fuentes y sus licencias.
- [Fontsource](https://fontsource.org), por los metadatos del catálogo usados para construir `src/catalog.json`.
- [Obsidian](https://obsidian.md), por la API de plugins y las definiciones de tipos `obsidian`.
- Los mantenedores de esbuild, TypeScript, ESLint, typescript-eslint, Vitest y happy-dom.
