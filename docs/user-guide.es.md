# FronTyp — Guía de usuario (Español)

## Cómo leer esta guía

**Negrita** marca un botón, entrada de menú, ajuste o etiqueta que ves en Obsidian. `Monoespaciada` marca una ruta de archivo, una clave de ajuste, una clave de frontmatter o un comando. Cada procedimiento termina con un **Resultado esperado** para que confirmes que funcionó. La [guía de desarrollador](developer-guide.es.md) explica cómo se construye el plugin; esta guía solo necesita Obsidian y tu bóveda.

## Tabla de contenidos

1. [Qué es el producto (y qué no es)](#1-qué-es-el-producto-y-qué-no-es)
2. [Glosario](#2-glosario)
3. [Antes de empezar](#3-antes-de-empezar)
4. [Instalación](#4-instalación)
5. [Primer uso](#5-primer-uso)
6. [Las fuentes, el objeto principal](#6-las-fuentes-el-objeto-principal)
7. [La tarea diaria: elegir y aplicar fuentes](#7-la-tarea-diaria-elegir-y-aplicar-fuentes)
8. [Fuentes por nota y tamaño de letra](#8-fuentes-por-nota-y-tamaño-de-letra)
9. [Funciones avanzadas](#9-funciones-avanzadas)
10. [Función opcional con red](#10-función-opcional-con-red)
11. [Copia de seguridad y restauración](#11-copia-de-seguridad-y-restauración)
12. [Ajustes](#12-ajustes)
13. [Dónde se guardan tus datos](#13-dónde-se-guardan-tus-datos)
14. [Atajos de teclado](#14-atajos-de-teclado)
15. [Preguntas frecuentes](#15-preguntas-frecuentes)
16. [Solución de problemas](#16-solución-de-problemas)
17. [Límites conocidos](#17-límites-conocidos)
18. [Documentos relacionados](#18-documentos-relacionados)

## 1. Qué es el producto (y qué no es)

Imagina FronTyp como una pequeña biblioteca de fuentes que vive dentro de tu bóveda. En lugar de instalar fuentes en tu teléfono o computadora, eliges una familia de la biblioteca, FronTyp descarga los archivos una vez y los guarda junto a tus ajustes de Obsidian, y Obsidian la usa para tus notas, su interfaz o una sola nota.

**Sí hace:** un catálogo de 1,963 familias de Google Fonts, descarga y caché local de archivos de fuente, una fuente global para el texto de las notas, una fuente global para la interfaz de Obsidian, una fuente por nota mediante la clave `frontyp-font` del frontmatter, un tamaño de letra de notas de 8 a 48 px y textos de interfaz en inglés y español.

**No hace:** instalar fuentes a nivel del sistema operativo, cambiar aplicaciones distintas de Obsidian, traducir tus notas, descargar fuentes en segundo plano sin pedirlo, sincronizar fuentes entre dispositivos ni reemplazar temas. Tampoco incluye los binarios de las fuentes; se obtienen de Google Fonts la primera vez que eliges una familia.

## 2. Glosario

| Término | Significado en FronTyp |
| --- | --- |
| **Catálogo** | Lista empaquetada de 1,963 familias guardada en `src/catalog.json` e incluida en el plugin. Funciona sin internet. |
| **Familia** | Un nombre de fuente como `Lora` o `Inter`, con sus pesos y estilos. |
| **Peso** | Variante de grosor como 400 (Normal) o 700 (Negrita). |
| **Estilo** | Normal o Cursiva. |
| **Fuente variable** | Familia cuyo archivo único cubre un rango continuo de pesos. |
| **Rol** | Destino global: **Texto de las notas** o **Interfaz**. |
| **Frontmatter** | Bloque YAML al inicio de una nota Markdown, entre líneas `---`. |
| `frontyp-font` | Clave de frontmatter que FronTyp escribe para una fuente por nota. |
| **Caché** | Carpeta `<configDir>/fonts/frontyp/` dentro de tu bóveda donde viven las fuentes descargadas y sus manifiestos. |
| **Dir de configuración** | Carpeta de configuración de Obsidian, normalmente `.obsidian`. |
| **Ventana emergente** | Ventana separada de Obsidian que contiene una nota o vista. |
| **Tamaño de letra** | Tamaño en píxeles del texto de notas controlado por **Tamaño de letra de las notas**. |

## 3. Antes de empezar

Lista de comprobación:

- [ ] Obsidian 1.5.0 o posterior está instalado en escritorio, Android o iOS.
- [ ] Puedes abrir **Ajustes** en Obsidian.
- [ ] Para la instalación manual, tienes Node.js 18+ y npm en una computadora para compilar el plugin.
- [ ] Tienes internet para la primera descarga de cada familia.
- [ ] Tienes espacio libre en la carpeta de configuración de tu bóveda.

| Requisito | Detalles |
| --- | --- |
| Obsidian | 1.5.0 o posterior; escritorio y móvil (`isDesktopOnly: false`) |
| Herramientas de compilación | Node.js 18+ y npm (solo para instalar desde el código) |
| Red | `fonts.googleapis.com` y `fonts.gstatic.com` accesibles para descargas |
| Almacenamiento | Espacio suficiente para los archivos WOFF2 de las familias que descargues |

## 4. Instalación

### Escritorio y móvil desde una compilación local

1. En una computadora, abre una terminal en la carpeta del proyecto y ejecuta `npm ci` y luego `npm run check`.
2. Localiza los archivos generados en `dist/`: `main.js`, `manifest.json` y `styles.css`.
3. Crea la carpeta `<tu bóveda>/.obsidian/plugins/frontyp/` (en móvil, usa tu gestor de archivos o herramienta de sincronización).
4. Copia esos tres archivos en esa carpeta.
5. Abre Obsidian, ve a **Ajustes → Plugins de la comunidad**, desactiva el **Modo restringido** si está activo y activa **FronTyp**.
6. Ve a **Ajustes → FronTyp**.

**Resultado esperado:** la página de ajustes de FronTyp muestra el logo, el nombre del plugin con la versión 1.0.2, la insignia del autor y las secciones **Texto de las notas**, **Tamaño de letra de las notas**, **Interfaz**, fuentes descargadas, **Fuente por nota**, **Acerca de** e **Idioma**.

## 5. Primer uso

Abre **Ajustes → FronTyp**. La página se organiza de arriba hacia abajo:

| Zona | Qué ves |
| --- | --- |
| Cabecera | Logo, **FronTyp**, versión, descripción breve e insignia del autor |
| **Texto de las notas** | Fuente actual de notas o **Predeterminada**, **Elegir fuente** y **Restablecer** |
| **Tamaño de letra de las notas** | Deslizador de 8 a 48 px, valor actual y **Restablecer** |
| **Interfaz** | Fuente actual de interfaz o **Predeterminada**, **Elegir fuente** y **Restablecer** |
| Zona de restablecimiento | Botón **Restablecer todo** con explicación |
| **Fuentes descargadas** | Familias en caché con insignias, pesos, tamaño, fecha y botones de acción |
| **Fuente por nota** | Comandos y un ejemplo de frontmatter |
| **Acerca de** | Versión, cantidad y fecha del catálogo, ruta de caché, texto de privacidad y enlaces |
| **Idioma** | **Automático (según Obsidian)**, **English**, **Español** |

En el teléfono el diseño se apila en una columna; los botones mantienen al menos 44 px de alto para el toque.

**Resultado esperado:** identificas cada sección y el desplegable de idioma está al final.

## 6. Las fuentes, el objeto principal

Una fuente en FronTyp es una **familia en caché** que ya descargaste. Para crear una:

1. En **Ajustes → FronTyp**, pulsa **Elegir fuente** en **Texto de las notas**, **Interfaz**, o **Añadir estilos** en una familia descargada.
2. En el diálogo **Elegir fuente**, escribe un nombre en el campo de búsqueda y elige opcionalmente un chip de categoría: **Todas**, **Sans serif**, **Serif**, **Display**, **Manuscrita** o **Monoespaciada**.
3. Haz clic en una familia para abrir su página de detalle. Revisa la frase de vista previa, categoría, estilos, pesos, licencia e indicador de fuente variable.
4. Marca **Normal** y/o **Cursiva**. El botón **Descargar** sigue desactivado hasta marcar al menos un estilo.
5. Pulsa **Descargar**. Un diálogo de progreso muestra el conteo y ofrece **Cancelar**.
6. Espera a que cierre el diálogo y a que un aviso confirme el resultado.

**Resultado esperado:** la familia aparece en **Fuentes descargadas** con su insignia de categoría, pesos, tamaño en disco y fecha de descarga, y el rol elegido muestra **Fuente actual: …** si empezaste desde un rol.

Para eliminar una familia, pulsa **Eliminar** en su fila. La confirmación explica si se restablecerá **Texto de las notas** o **Interfaz**, cuántas notas usan `frontyp-font` con esa familia y cuánto espacio de caché se liberará. Puedes marcar **Quitar frontyp-font de esas notas** antes de confirmar. **Borrar toda la caché** hace lo mismo para todas las familias descargadas.

## 7. La tarea diaria: elegir y aplicar fuentes

### Aplicar una fuente al texto de las notas

1. Abre **Ajustes → FronTyp**.
2. En **Texto de las notas**, pulsa **Elegir fuente** (o **Descargar** si la fuente guardada falta en este dispositivo).
3. Elige una familia y un estilo, y pulsa **Descargar**.
4. Vuelve a una nota en vista de lectura o vista previa en vivo.

**Resultado esperado:** el texto de las notas usa la familia elegida y **Texto de las notas** muestra **Fuente actual: <familia>** con una línea de muestra. Para deshacer, pulsa **Restablecer**.

### Aplicar una fuente a la interfaz de Obsidian

1. En **Interfaz**, pulsa **Elegir fuente**.
2. Elige y descarga una familia.
3. Cierra los ajustes y observa las barras laterales, menús y títulos de diálogos.

**Resultado esperado:** la interfaz de Obsidian usa la familia; el sistema operativo y otras aplicaciones no cambian. **Restablecer** recupera el valor inline y la prioridad anteriores, también en ventanas emergentes.

### Cambiar el tamaño del texto de las notas

1. En **Tamaño de letra de las notas**, arrastra el deslizador entre 8 y 48.
2. Observa cómo una nota abierta se actualiza al instante.
3. Pulsa **Restablecer** para volver al tamaño propio de Obsidian.

**Resultado esperado:** la etiqueta del valor muestra el tamaño en píxeles, las notas cambian de tamaño al instante y tras reiniciar Obsidian el tamaño elegido permanece.

### Cambiar el idioma de la interfaz

1. Desplázate hasta **Idioma** al final.
2. Elige **Automático (según Obsidian)**, **English** o **Español**.
3. Cierra y abre los ajustes si quieres comprobarlo.

**Resultado esperado:** toda la página de ajustes, diálogos, avisos y la descripción del plugin en la lista de plugins de la comunidad cambian de idioma al instante. Las etiquetas de la paleta de comandos se actualizan al recargar Obsidian.

## 8. Fuentes por nota y tamaño de letra

### Asignar una fuente a una nota

1. Abre una nota Markdown.
2. Abre la paleta de comandos y ejecuta **FronTyp: Asignar fuente a la nota actual**.
3. Elige una familia descargada, o selecciona **Buscar en Google Fonts…** para descargar una nueva desde el selector.
4. Revisa el inicio de la nota.

**Resultado esperado:** el frontmatter contiene `frontyp-font: "Family Name"` y solo esa nota usa la fuente; las demás conservan la fuente global de notas. `cssclasses` y el resto del frontmatter no se tocan.

### Quitar la fuente de una nota

1. Abre la nota.
2. Ejecuta **FronTyp: Quitar fuente de la nota actual**.

**Resultado esperado:** la clave `frontyp-font` desaparece, la nota vuelve a la fuente global de notas y un aviso dice que la fuente se quitó (o que la nota no tenía fuente asignada).

También puedes editar el frontmatter a mano. Si la familia no está descargada en el dispositivo actual, la nota vuelve a la fuente global de notas y recibes un aviso por sesión indicando que la descargues de nuevo.

## 9. Funciones avanzadas

- **Añadir estilos después:** pulsa **Añadir estilos** en una familia descargada para obtener cursivas u otro estilo sin volver a descargar las caras que ya existen.
- **Muestras tipográficas:** los ajustes muestran una muestra de las fuentes actuales de notas e interfaz cuando están cargadas.
- **Recuperación de fuentes faltantes:** si los ajustes apuntan a una fuente ausente de la caché (por ejemplo tras sincronizar ajustes sin la carpeta de caché), el rol muestra **No descargada en este dispositivo** y un botón **Descargar**.
- **Frontmatter manual:** escribe `frontyp-font: "Lora"` al inicio de una nota; Obsidian lo aplica al refrescar los metadatos.
- **Ventanas emergentes:** las fuentes globales y por nota se replican en ventanas separadas de Obsidian y se restauran limpiamente al restablecer o descargar el plugin.
- **Idioma y descripción del manifiesto:** la descripción del plugin que se muestra en la lista de plugins de la comunidad sigue el mismo ajuste de idioma.

## 10. Función opcional con red

La única función con red es **descargar una familia de Google Fonts**. No hay cuenta, emparejamiento, sincronización en la nube ni clave de API.

- **Configuración:** ninguna. El catálogo va empaquetado; la primera vez que descargas una familia, Obsidian pide el CSS a `fonts.googleapis.com` y los archivos WOFF2 a `fonts.gstatic.com`.
- **Uso diario:** tras una descarga correcta, FronTyp lee la fuente de la caché local en cada inicio y funciona sin conexión.
- **Configuración avanzada:** no hay endpoints ni claves que configurar. El catálogo se puede regenerar en tiempo de compilación con `npm run catalog`, que contacta `api.fontsource.org` solo en la computadora de compilación.
- **Dispositivo perdido o máquina comprometida:** FronTyp no guarda credenciales ni tokens. Protege la bóveda con el bloqueo del dispositivo. Elimina las fuentes en caché con **Borrar toda la caché** o borra `<configDir>/fonts/frontyp/` si ya no las quieres.
- **Manejo de fallos:** las descargas se pueden cancelar; las descargas canceladas o fallidas no dejan caché parcial ni aplican nada. Si un estilo falla mientras otro tiene éxito, se aplica el exitoso y un aviso informa del resultado parcial.

## 11. Copia de seguridad y restauración

Para respaldar FronTyp:

1. Cierra o suspende la bóveda (opcional, pero más seguro).
2. Copia `<bóveda>/<configDir>/plugins/frontyp/data.json` para conservar tus ajustes.
3. Copia la carpeta `<bóveda>/<configDir>/fonts/frontyp/` para conservar las fuentes descargadas.
4. Copia las notas que usan `frontyp-font` si también quieres su frontmatter.

Para restaurar en la misma máquina o en una nueva, devuelve los archivos del plugin (`main.js`, `manifest.json`, `styles.css`), `data.json` y la carpeta `fonts/frontyp/` a su sitio y abre Obsidian. **Resultado esperado:** los roles y fuentes descargadas aparecen como antes y las fuentes por nota se aplican al abrir las notas.

No hay rotación de copias ni servicio en la nube integrados. Si una herramienta de sincronización copia los ajustes pero no `fonts/frontyp/`, los roles muestran el estado de fuente faltante hasta que vuelvas a descargarla. Desinstalar el plugin no borra automáticamente la caché `fonts/frontyp/`.

## 12. Ajustes

| Sección | Qué controla | Valor por defecto |
| --- | --- | --- |
| **Texto de las notas** | Fuente global para notas; **Elegir fuente**, **Restablecer**, **Descargar** si falta | Predeterminada (fuente de Obsidian) |
| **Tamaño de letra de las notas** | Tamaño del texto de notas de 8 a 48 px en lectura y edición | Tamaño de Obsidian |
| **Interfaz** | Fuente global para la interfaz de Obsidian | Predeterminada |
| **Restablecer todo** | Restablece rol de texto, rol de interfaz y tamaño de notas; opcionalmente quita `frontyp-font` de todas las notas | — |
| **Fuentes descargadas** | Lista familias en caché; por fila **Usar en notas**, **Usar en interfaz**, **Añadir estilos**, **Eliminar**; **Borrar toda la caché** | Vacía |
| **Fuente por nota** | Muestra los dos comandos y un ejemplo de frontmatter | — |
| **Acerca de** | Versión, cantidad/fecha del catálogo, ruta de caché, texto de privacidad, enlaces a Google Fonts y Fontsource | — |
| **Idioma** | Idioma de la interfaz y descripción localizada del plugin | Automático (según Obsidian) |

## 13. Dónde se guardan tus datos

| Ruta | Qué contiene | ¿Sobrevive a desinstalar? |
| --- | --- | --- |
| `<bóveda>/<configDir>/plugins/frontyp/data.json` | `textFontId`, `interfaceFontId`, `noteFontSize`, `language`, `version` | Solo si conservas la carpeta del plugin |
| `<bóveda>/<configDir>/fonts/frontyp/<font-id>/` | `manifest.json` y archivos `.woff2` | Normalmente permanece; bórrala manualmente o vacía la caché antes |
| Frontmatter de notas Markdown | Clave `frontyp-font` | Sí, forma parte de tus notas |
| Archivos del plugin `main.js`, `manifest.json`, `styles.css` | Código y estilos instalados | Se borran con la carpeta del plugin |

## 14. Atajos de teclado

FronTyp no añade atajos de teclado fijos propios. Todas las acciones están en la paleta de comandos:

| Acción | Cómo activarla |
| --- | --- |
| Asignar fuente a la nota actual | Paleta de comandos: **FronTyp: Asignar fuente a la nota actual** |
| Quitar fuente de la nota actual | Paleta de comandos: **FronTyp: Quitar fuente de la nota actual** |
| Abrir ajustes | Ajustes → **FronTyp** (o paleta de comandos: **Open settings**) |
| Navegar por diálogos | Teclas estándar de modales de Obsidian: `Tab`, `Shift+Tab`, `Enter`, `Escape` |

Para añadir tu propio atajo, abre **Ajustes → Atajos de teclado**, busca **FronTyp** y asigna una combinación a cualquiera de los dos comandos.

## 15. Preguntas frecuentes

**¿FronTyp necesita internet cada vez que abro Obsidian?** No. Internet solo hace falta para la primera descarga de una familia (o para regenerar el catálogo al desarrollar). Las fuentes en caché se cargan del disco sin conexión.

**¿Cambiará las fuentes de otras aplicaciones?** No. Solo cambia variables CSS dentro de Obsidian. El rol de interfaz afecta la interfaz de Obsidian, no al sistema operativo.

**¿Dónde se guardan las fuentes?** En `<bóveda>/<configDir>/fonts/frontyp/<font-id>/` dentro de tu bóveda. No se escriben en las carpetas de fuentes del sistema.

**¿Los archivos de fuente vienen incluidos en el plugin?** No. Solo se empaquetan metadatos; los binarios se descargan de Google Fonts bajo demanda y se quedan en tu dispositivo.

**¿Puedo usar dos fuentes a la vez en la misma nota?** No por rango de texto. Cada nota tiene una fuente (la fuente por nota, o la fuente global de notas si no hay ninguna) y cada estilo (Normal/Cursiva) y peso lo renderiza el navegador.

**¿Qué pasa si elimino una fuente usada por un rol o una nota?** La confirmación indica qué roles se restablecerán y cuántas notas referencian la familia. Opcionalmente puedes quitar `frontyp-font` de esas notas; si no, vuelven a la fuente global de notas y muestran un aviso de fuente faltante.

**¿Funciona en Android e iOS?** El plugin apunta a Obsidian móvil y escritorio y evita APIs que rompen WebViews móviles antiguos. La verificación en dispositivo móvil real sigue pendiente; consulta [Límites conocidos](#17-límites-conocidos).

**¿Cómo cambio el idioma a inglés o español?** Usa **Ajustes → FronTyp → Idioma**. Elige **Automático (según Obsidian)** para seguir el idioma de Obsidian, o selecciona **English** o **Español** explícitamente.

**¿Puedo usar el plugin comercialmente?** No sin autorización. La PolyForm Noncommercial License 1.0.0 permite uso no comercial; el uso comercial requiere autorización previa por escrito del titular del copyright, abismalmx. Consulta [LICENSE](../LICENSE).

**¿Por qué algunos diálogos muestran familias sin vista previa?** Las vistas previas se obtienen bajo demanda y no están disponibles sin conexión para familias aún no cacheadas. La familia se puede descargar cuando tengas internet.

**¿Qué pasa con mis ajustes si actualizo el plugin?** Los ajustes y las fuentes descargadas son archivos separados del código del plugin; reemplazar `main.js`, `manifest.json` y `styles.css` los conserva.

**¿Puedo sincronizar fuentes entre dispositivos?** Copiar o sincronizar `<configDir>/fonts/frontyp/` y `data.json` traslada la caché y los ajustes, pero FronTyp no tiene servicio de sincronización propio. Si los ajustes llegan sin la caché, aparece el estado de fuente faltante hasta volver a descargar.

## 16. Solución de problemas

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| **No hay conexión o Google Fonts no respondió** | Sin conexión, red bloqueada o fallo temporal de Google Fonts | Conéctate a internet y reintenta; las familias en caché siguen funcionando sin conexión |
| **Esta fuente no tiene cobertura latina** | La familia no tiene subconjunto Latin ni Latin Extended | Elige otra familia con cobertura latina |
| **El archivo descargado no es un WOFF2 válido** | Descarga interrumpida o alterada | Reintenta o elige otro peso/estilo |
| **No descargada en este dispositivo** | Los ajustes apuntan a una fuente ausente de la caché local | Pulsa **Descargar** en la fila del rol para obtenerla de nuevo |
| **La fuente de nota no cambia** | Un tema fija `font-family` directamente en la vista previa o el editor | Prueba con el tema predeterminado; la sobrescritura por nota es una variable y puede perder frente a reglas del tema |
| **Falta la cursiva** | Solo se descargó Normal | Abre **Añadir estilos** para la familia y descarga Cursiva |
| **La fuente de interfaz se ve rara en un menú** | Algunos elementos de interfaz tienen sus propias reglas de fuente | Restablece el rol o acepta qué elementos de Obsidian siguen la variable de interfaz |
| **La carpeta de caché queda tras desinstalar** | Desinstalar borra el código, no la caché | Borra `<configDir>/fonts/frontyp/` o usa **Borrar toda la caché** antes de desinstalar |
| **El botón Descargar sigue desactivado** | No hay ningún chip de estilo marcado | Marca **Normal** y/o **Cursiva** primero |

## 17. Límites conocidos

- La verificación en dispositivos Android e iOS reales sigue pendiente; la emulación de escritorio no es una prueba.
- Solo hay familias Latin y Latin Extended en el catálogo; otros alfabetos están excluidos.
- Un tema que fije `font-family` puede anular la variable por nota; todavía no hay un modo «forzar sobre el tema».
- Las primeras descargas necesitan internet; los binarios no van incluidos.
- La descripción del plugin dentro de `manifest.json` permanece en inglés en disco y se localiza en tiempo de ejecución en memoria y en la lista de plugins de la comunidad.
- No se registran atajos personalizados por defecto; asígnalos en **Ajustes → Atajos de teclado**.
- El uso comercial requiere autorización previa por escrito del titular del copyright (consulta [LICENSE](../LICENSE)).

## 18. Documentos relacionados

- [README (Español)](../README.es.md) · [README (English)](../README.md)
- [Guía de desarrollador (Español)](developer-guide.es.md) · [Developer guide (English)](developer-guide.en.md)
- [Licencia — PolyForm Noncommercial 1.0.0](../LICENSE) · [Aviso requerido](../NOTICE)
- [Avisos de terceros](../THIRD-PARTY-NOTICES.md)
