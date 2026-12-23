import type { LanguagePreference } from "./types";

export type Locale = "es" | "en";

const en = {
  "action.choose": "Choose font",
  "action.reset": "Reset",
  "action.download": "Download",
  "action.cancel": "Cancel",
  "action.close": "Close",
  "action.back": "Back to search",
  "action.useText": "Use for notes",
  "action.useInterface": "Use for interface",
  "action.addStyles": "Add styles",
  "action.delete": "Delete",
  "action.showMore": "Show more",
  "action.confirmDelete": "Delete font",
  "action.clearCache": "Clear entire cache",
  "action.resetAll": "Reset everything",

  "role.text.name": "Note text",
  "noteSize.name": "Note font size",
  "noteSize.desc": "Adjust note text from 8 to 48 px in reading and editing views. Changes apply immediately.",
  "noteSize.default": "Using Obsidian's font size",
  "role.text.desc": "Font for the text of your notes in reading view and live preview.",
  "role.interface.name": "Interface",
  "role.interface.desc": "Changes Obsidian's interface, not the operating system.",
  "role.default": "Default",
  "role.current": "Current font: {family}",
  "role.missing": "Not downloaded on this device.",
  "role.missingHint": "Download it again to use it on this device.",
  "role.inUse": "In use",

  "sample.text": "The text of your notes will look like this.",
  "sample.interface": "Files, Settings, Search, commands",

  "weights.downloaded": "Downloaded weights: {weights}",
  "weight.100": "Thin",
  "weight.200": "Extra light",
  "weight.300": "Light",
  "weight.400": "Regular",
  "weight.500": "Medium",
  "weight.600": "Semi bold",
  "weight.700": "Bold",
  "weight.800": "Extra bold",
  "weight.900": "Black",
  "styles.title": "Styles of {family}",
  "styles.noneSelected": "Tick at least one style to download.",
  "styles.cached": "Downloaded",
  "preview.loading": "Loading preview…",
  "preview.unavailable": "Preview unavailable.",
  "preview.sample": "The quick brown fox jumps over the lazy dog.",
  "label.category": "Category",
  "label.styles": "Styles",
  "label.weights": "Weights",
  "label.license": "License",
  "label.variable": "Variable",
  "font.variable": "Variable font",

  "style.normal": "Normal",
  "style.italic": "Italic",

  "category.all": "All",
  "category.sans-serif": "Sans serif",
  "category.serif": "Serif",
  "category.display": "Display",
  "category.handwriting": "Handwriting",
  "category.monospace": "Monospace",

  "section.downloaded": "Downloaded fonts",
  "section.perNote": "Per-note font",
  "section.about": "About",

  "cache.empty": "You haven't downloaded any fonts yet. Choose one above to get started.",
  "cache.total": "Total size: {size}",
  "cache.count.one": "{count} font",
  "cache.count.other": "{count} fonts",
  "cache.path": "Cache: {path}",

  "font.license": "License: {license}",
  "font.viewOnGoogle": "View on Google Fonts",
  "font.weightsCount.one": "{count} weight",
  "font.weightsCount.other": "{count} weights",
  "font.downloadedAt": "Downloaded {date}",

  "perNote.howto": "Open a note and run the command “{assign}”. FronTyp writes frontyp-font into the frontmatter; only that note changes.",
  "perNote.example": "Frontmatter example:",
  "perNote.removeHint": "To revert, use “{remove}”.",

  "command.assign": "Assign font to current note",
  "command.remove": "Remove font from current note",

  "plugin.description": "Google Fonts for your notes and Obsidian's interface, with offline cache and per-note overrides.",
  "plugin.by": "Created by {author}",
  "about.version": "Version {version}",
  "about.catalog": "Catalog: {count} families · updated {date}",
  "about.privacy": "No telemetry. Fonts are downloaded from Google Fonts and stored inside your vault; no note content ever leaves your device.",
  "about.attribution": "Catalog metadata: Fontsource. Fonts: Google Fonts and their authors, under the license shown for each family.",
  "about.googleFonts": "Google Fonts",
  "about.fontsource": "Fontsource",

  "section.language": "Language",
  "language.name": "Interface language",
  "language.desc": "Choose the language FronTyp uses in its settings, dialogs, and commands.",
  "language.auto": "Automatic (follows Obsidian)",
  "language.en": "English",
  "language.es": "Español",

  "picker.title": "Choose font",
  "picker.searchPlaceholder": "Search fonts…",
  "picker.searchLabel": "Search the catalog",
  "picker.categoryLabel": "Category",
  "picker.empty": "No matching fonts.",
  "picker.emptyHint": "Try another name or clear the category filter.",
  "picker.resultsCount.one": "{count} family",
  "picker.resultsCount.other": "{count} families",

  "progress.title": "Downloading {family}",
  "progress.count": "Downloading {done}/{total}",
  "progress.preparing": "Preparing download…",
  "progress.aria": "Download progress",

  "delete.title": "Delete {family}",
  "delete.consequenceRole": "The font will be reset for: {roles}.",
  "delete.consequenceNotes.one": "{count} note uses frontyp-font with this family.",
  "delete.consequenceNotes.other": "{count} notes use frontyp-font with this family.",
  "delete.consequenceNotesZero": "No notes use this family.",
  "delete.consequenceFiles": "Cache files will be deleted ({size}).",
  "delete.cleanReferences": "Remove frontyp-font from those notes",

  "clearCache.title": "Clear entire cache",
  "clearCache.body.one": "{count} font ({size}) will be deleted and the roles using it will reset.",
  "clearCache.body.other": "{count} fonts ({size}) will be deleted and the roles using them will reset.",
  "clearCache.cleanReferences": "Remove frontyp-font from all notes",
  "clearCache.confirm": "Clear everything",

  "resetAll.title": "Reset everything",
  "resetAll.body": "Text and interface roles will return to their original fonts, and notes will use Obsidian's font size. Downloaded fonts stay in the cache.",
  "resetAll.cleanReferences": "Remove frontyp-font from all notes",
  "resetAll.confirm": "Reset everything",

  "notePicker.title": "Font for this note",
  "notePicker.placeholder": "Choose a downloaded font or search for a new one…",
  "notePicker.search": "Search Google Fonts…",
  "notePicker.empty": "No downloaded fonts match.",

  "notice.applied": "{family} applied to {target}.",
  "notice.downloaded": "{family} downloaded.",
  "notice.reset": "Role reset to the original font.",
  "notice.resetAll": "Roles reset to their original fonts.",
  "notice.deleted": "{family} deleted.",
  "notice.referencesCleared": "frontyp-font removed from {count} notes.",
  "notice.cacheCleared": "Cache cleared.",
  "notice.noteAssigned": "Font assigned to the note.",
  "notice.noteRemoved": "Font removed from the note.",
  "notice.noteNone": "This note has no assigned font.",
  "notice.busy": "Wait for the current download to finish.",
  "notice.cancelled": "Download cancelled. No changes were applied.",
  "notice.partial": "Some styles could not be downloaded; the rest was applied.",
  "notice.invalidCache": "Invalid cache folders were ignored: {ids}.",
  "notice.catalogError": "The font catalog could not be loaded. Reinstall the plugin.",

  "target.text": "note text",
  "target.interface": "the interface",
  "target.note": "this note",
  "conj.and": "and",

  "note.missing": "The font “{family}” is not downloaded on this device. Open it in Settings → FronTyp.",

  "error.network": "No connection or Google Fonts did not respond. Download the font when you have internet and try again.",
  "error.no-weights": "Select at least one weight before downloading.",
  "error.invalid-css": "Google Fonts did not return a valid font for {family}. Try another weight or style.",
  "error.incompatible-subset": "This font has no Latin coverage; it is not supported in this version.",
  "error.invalid-url": "The download address is not trusted and was blocked. Try another font.",
  "error.invalid-file": "The downloaded file is not a valid WOFF2. Try again or choose another weight.",
  "error.file-too-large": "The file exceeds the 5 MB safety limit. Choose another weight or style.",
  "error.write-failed": "The font could not be saved to the cache. Check free space.",
  "error.cancelled": "Download cancelled. No changes were applied.",
  "error.busy": "Wait for the current download to finish.",
  "error.load-failed": "The font {family} could not be loaded on this device. Download it again.",
  "error.invalid-family": "The font name is not valid.",
  "error.invalid-record": "The font data is damaged. Download it again.",
  "error.frontmatter-failed": "Could not write the note's frontmatter. Check that the file is not locked.",
  "error.catalog-invalid": "The font catalog could not be loaded. Reinstall the plugin.",
  "error.unknown": "The action could not be completed. Try again.",

  "aria.searchResults": "Search results",
} as const;

export type TKey = keyof typeof en;

const es: Record<TKey, string> = {
  "action.choose": "Elegir fuente",
  "action.reset": "Restablecer",
  "action.download": "Descargar",
  "action.cancel": "Cancelar",
  "action.close": "Cerrar",
  "action.back": "Volver a la búsqueda",
  "action.useText": "Usar en notas",
  "action.useInterface": "Usar en interfaz",
  "action.addStyles": "Añadir estilos",
  "action.delete": "Eliminar",
  "action.showMore": "Mostrar más",
  "action.confirmDelete": "Eliminar fuente",
  "action.clearCache": "Borrar toda la caché",
  "action.resetAll": "Restablecer todo",

  "role.text.name": "Texto de las notas",
  "noteSize.name": "Tamaño de letra de las notas",
  "noteSize.desc": "Ajusta el texto de las notas de 8 a 48 px en lectura y edición. Los cambios se aplican al instante.",
  "noteSize.default": "Se usa el tamaño de letra de Obsidian",
  "role.text.desc": "Fuente del texto de tus notas en lectura y live preview.",
  "role.interface.name": "Interfaz",
  "role.interface.desc": "Cambia la interfaz de Obsidian, no el sistema operativo.",
  "role.default": "Predeterminada",
  "role.current": "Fuente actual: {family}",
  "role.missing": "No descargada en este dispositivo.",
  "role.missingHint": "Vuelve a descargarla para usarla en este dispositivo.",
  "role.inUse": "En uso",

  "sample.text": "El texto de tus notas se verá así.",
  "sample.interface": "Archivos, Ajustes, Buscar, comandos",

  "weights.downloaded": "Pesos descargados: {weights}",
  "weight.100": "Fina",
  "weight.200": "Extraligera",
  "weight.300": "Ligera",
  "weight.400": "Normal",
  "weight.500": "Media",
  "weight.600": "Seminegrita",
  "weight.700": "Negrita",
  "weight.800": "Extranegrita",
  "weight.900": "Ultranegrita",
  "styles.title": "Estilos de {family}",
  "styles.noneSelected": "Marca al menos un estilo para descargar.",
  "styles.cached": "Descargado",
  "preview.loading": "Cargando vista previa…",
  "preview.unavailable": "Vista previa no disponible.",
  "preview.sample": "El veloz murciélago hindú comía feliz cardillo y kiwi.",
  "label.category": "Categoría",
  "label.styles": "Estilos",
  "label.weights": "Pesos",
  "label.license": "Licencia",
  "label.variable": "Variable",
  "font.variable": "Fuente variable",

  "style.normal": "Normal",
  "style.italic": "Cursiva",

  "category.all": "Todas",
  "category.sans-serif": "Sans serif",
  "category.serif": "Serif",
  "category.display": "Display",
  "category.handwriting": "Manuscrita",
  "category.monospace": "Monoespaciada",

  "section.downloaded": "Fuentes descargadas",
  "section.perNote": "Fuente por nota",
  "section.about": "Acerca de",

  "cache.empty": "Aún no has descargado ninguna fuente. Elige una arriba para empezar.",
  "cache.total": "Tamaño total: {size}",
  "cache.count.one": "{count} fuente",
  "cache.count.other": "{count} fuentes",
  "cache.path": "Caché: {path}",

  "font.license": "Licencia: {license}",
  "font.viewOnGoogle": "Ver en Google Fonts",
  "font.weightsCount.one": "{count} peso",
  "font.weightsCount.other": "{count} pesos",
  "font.downloadedAt": "Descargada el {date}",

  "perNote.howto": "Abre una nota y ejecuta el comando «{assign}». FronTyp escribirá frontyp-font en el frontmatter; solo esa nota cambiará.",
  "perNote.example": "Ejemplo de frontmatter:",
  "perNote.removeHint": "Para revertir, usa «{remove}».",

  "command.assign": "Asignar fuente a la nota actual",
  "command.remove": "Quitar fuente de la nota actual",

  "plugin.description": "Fuentes de Google Fonts para tus notas y la interfaz de Obsidian, con caché sin conexión y excepciones por nota.",
  "plugin.by": "Creado por {author}",
  "about.version": "Versión {version}",
  "about.catalog": "Catálogo: {count} familias · actualizado el {date}",
  "about.privacy": "Sin telemetría. Las fuentes se descargan de Google Fonts y se guardan dentro de tu vault; el contenido de tus notas nunca sale de tu dispositivo.",
  "about.attribution": "Metadatos del catálogo: Fontsource. Fuentes: Google Fonts y sus autores, bajo la licencia indicada en cada familia.",
  "about.googleFonts": "Google Fonts",
  "about.fontsource": "Fontsource",

  "section.language": "Idioma",
  "language.name": "Idioma de la interfaz",
  "language.desc": "Elige el idioma que FronTyp usa en sus ajustes, diálogos y comandos.",
  "language.auto": "Automático (según Obsidian)",
  "language.en": "English",
  "language.es": "Español",

  "picker.title": "Elegir fuente",
  "picker.searchPlaceholder": "Buscar fuentes…",
  "picker.searchLabel": "Buscar en el catálogo",
  "picker.categoryLabel": "Categoría",
  "picker.empty": "No hay fuentes que coincidan.",
  "picker.emptyHint": "Prueba otro nombre o quita el filtro de categoría.",
  "picker.resultsCount.one": "{count} familia",
  "picker.resultsCount.other": "{count} familias",

  "progress.title": "Descargando {family}",
  "progress.count": "Descargando {done}/{total}",
  "progress.preparing": "Preparando descarga…",
  "progress.aria": "Progreso de descarga",

  "delete.title": "Eliminar {family}",
  "delete.consequenceRole": "Se restablecerá la fuente de: {roles}.",
  "delete.consequenceNotes.one": "{count} nota usa frontyp-font con esta familia.",
  "delete.consequenceNotes.other": "{count} notas usan frontyp-font con esta familia.",
  "delete.consequenceNotesZero": "Ninguna nota usa esta familia.",
  "delete.consequenceFiles": "Se borrarán los archivos de la caché ({size}).",
  "delete.cleanReferences": "Quitar frontyp-font de esas notas",

  "clearCache.title": "Borrar toda la caché",
  "clearCache.body.one": "Se eliminará {count} fuente ({size}) y se restablecerán los roles que la usen.",
  "clearCache.body.other": "Se eliminarán {count} fuentes ({size}) y se restablecerán los roles que las usen.",
  "clearCache.cleanReferences": "Quitar frontyp-font de todas las notas",
  "clearCache.confirm": "Borrar todo",

  "resetAll.title": "Restablecer todo",
  "resetAll.body": "Los roles de texto e interfaz volverán a sus fuentes originales y las notas usarán el tamaño de letra de Obsidian. Las fuentes descargadas seguirán en la caché.",
  "resetAll.cleanReferences": "Quitar frontyp-font de todas las notas",
  "resetAll.confirm": "Restablecer todo",

  "notePicker.title": "Fuente para esta nota",
  "notePicker.placeholder": "Elige una fuente descargada o busca una nueva…",
  "notePicker.search": "Buscar en Google Fonts…",
  "notePicker.empty": "No hay fuentes descargadas que coincidan.",

  "notice.applied": "{family} aplicada a {target}.",
  "notice.downloaded": "{family} descargada.",
  "notice.reset": "Rol restablecido a la fuente original.",
  "notice.resetAll": "Roles restablecidos a sus fuentes originales.",
  "notice.deleted": "{family} eliminada.",
  "notice.referencesCleared": "frontyp-font quitado de {count} notas.",
  "notice.cacheCleared": "Caché borrada.",
  "notice.noteAssigned": "Fuente asignada a la nota.",
  "notice.noteRemoved": "Fuente quitada de la nota.",
  "notice.noteNone": "Esta nota no tiene fuente asignada.",
  "notice.busy": "Espera a que termine la descarga actual.",
  "notice.cancelled": "Descarga cancelada. No se aplicó ningún cambio.",
  "notice.partial": "Algunos estilos no se pudieron descargar; se aplicó el resto.",
  "notice.invalidCache": "Se ignoraron carpetas de caché inválidas: {ids}.",
  "notice.catalogError": "No se pudo cargar el catálogo de fuentes. Reinstala el plugin.",

  "target.text": "el texto de las notas",
  "target.interface": "la interfaz",
  "target.note": "esta nota",
  "conj.and": "y",

  "note.missing": "La fuente «{family}» no está descargada en este dispositivo. Ábrela en Ajustes → FronTyp.",

  "error.network": "No hay conexión o Google Fonts no respondió. Descarga la fuente cuando tengas internet e inténtalo de nuevo.",
  "error.no-weights": "Selecciona al menos un peso antes de descargar.",
  "error.invalid-css": "Google Fonts no devolvió una fuente válida para {family}. Prueba otro peso o estilo.",
  "error.incompatible-subset": "Esta fuente no tiene cobertura latina; no está soportada en esta versión.",
  "error.invalid-url": "La dirección de descarga no es de confianza y se bloqueó. Prueba otra fuente.",
  "error.invalid-file": "El archivo descargado no es un WOFF2 válido. Inténtalo de nuevo o elige otro peso.",
  "error.file-too-large": "El archivo supera el límite de seguridad de 5 MB. Elige otro peso o estilo.",
  "error.write-failed": "No se pudo guardar la fuente en la caché. Revisa el espacio libre.",
  "error.cancelled": "Descarga cancelada. No se aplicó ningún cambio.",
  "error.busy": "Espera a que termine la descarga actual.",
  "error.load-failed": "La fuente {family} no se pudo cargar en este dispositivo. Vuelve a descargarla.",
  "error.invalid-family": "El nombre de fuente no es válido.",
  "error.invalid-record": "Los datos de la fuente están dañados. Vuelve a descargarla.",
  "error.frontmatter-failed": "No se pudo escribir el frontmatter de la nota. Comprueba que el archivo no esté bloqueado.",
  "error.catalog-invalid": "No se pudo cargar el catálogo de fuentes. Reinstala el plugin.",
  "error.unknown": "No se pudo completar la acción. Inténtalo de nuevo.",

  "aria.searchResults": "Resultados de búsqueda",
};

export const dictionaries: Record<Locale, Record<TKey, string>> = { en, es };

let currentLocale: Locale = "en";

export function localeFromLanguage(lang: string | null | undefined): Locale {
  if (!lang) return "en";
  return lang.toLowerCase().startsWith("es") ? "es" : "en";
}

export function detectLocale(
  preference: LanguagePreference = "auto",
  obsidianLanguage?: string | null
): Locale {
  if (preference === "en" || preference === "es") return preference;
  try {
    const stored =
      obsidianLanguage ??
      (typeof window !== "undefined" && window.localStorage
        ? window.localStorage.getItem("language")
        : null);
    const nav = typeof navigator !== "undefined" ? navigator.language : null;
    return localeFromLanguage(stored || nav);
  } catch {
    return "en";
  }
}

export function setLocale(locale: Locale): void {
  currentLocale = locale;
}

export function getLocale(): Locale {
  return currentLocale;
}

export function t(key: TKey, vars?: Record<string, string | number>): string {
  const template = dictionaries[currentLocale][key] ?? dictionaries.en[key] ?? key;
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_match, name: string) =>
    name in vars ? String(vars[name]) : _match
  );
}

export function tPlural(base: string, count: number, vars?: Record<string, string | number>): string {
  const form = new Intl.PluralRules(currentLocale).select(count);
  return t(`${base}.${form}` as TKey, { count, ...vars });
}

export function weightName(weight: number): string {
  const key = `weight.${weight}`;
  return key in dictionaries.en ? t(key as TKey) : String(weight);
}

export function formatBytes(bytes: number): string {
  const locale = currentLocale;
  if (bytes < 1024) return `${new Intl.NumberFormat(locale).format(bytes)} B`;
  const nf = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  if (bytes < 1024 * 1024) return `${nf.format(bytes / 1024)} KB`;
  return `${nf.format(bytes / (1024 * 1024))} MB`;
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(currentLocale, { dateStyle: "medium" }).format(date);
}
