# Nueva guía: Instalar Miiles en Claude

Un artículo nuevo en Documentación, en los cuatro idiomas, que muestra primero el camino corto con fotos y deja los errores y casos especiales escondidos en desplegables.

## Flujo principal (visible, paso a paso con foto)

1. Inicia sesión en Claude — Open Log In Claude
2. Abre un chat — Open Chat Claude
3. Abre el menú de plugins — Add or manage plugins
4. Entra al marketplace — Open Plugins Marketplace
5. Busca Miiles — Search Miiles Connector
6. Agrega el conector — Add miiles Conector
7. Autoriza la conexión — Authorize connection
8. Inicia sesión en Miiles y acepta permisos — Auth miiles
9. Revisa que esté activo — Revisar que esta activo
10. Aprueba las acciones de Miiles — Aprove Miiles actions
11. Pide tu página con tu plantilla — The instruction. Design a portafolio
12. Se guarda como borrador — Subir como draft / Se logro subir el draft
13. Pide que lo publique — Para decir que lo publique
14. Listo, ves el resultado — Completado se logra visualizar el resultado final

## Casos y errores (cerrados, se abren al tocarlos; la foto va dentro)

- «Define tu nombre de usuario antes de crear una página» — Error por no haber definido usuario + Completar username (cómo ponerlo en tu perfil).
- Abriste el enlace y no se ve: la página sigue en borrador — Error, Ver una pagina pero que no esta publicada.
- Claude pide permiso al subir un archivo externo — Cuando se le sube un archivo externo te pide permisos.
- Claude te pide un ZIP — En caso de que te pida zip.

Cada caso: título en forma de pregunta, explicación corta de qué pasó y qué hacer, y la foto.

## Para IAs
Al final, un bloque breve en texto con la dirección del conector y el orden de los pasos, para que un asistente pueda guiar al usuario.

## Detalles técnicos
- Fotos subidas como assets del CDN (no al repositorio), con texto alternativo traducido.
- Dos tipos de bloque nuevos en el catálogo de Documentación: `step` (número, título, texto, imagen) y `details` (desplegable con título, texto e imagen opcional), con su render en DocumentationBlocks y soporte en la búsqueda.
- Nuevo slug `instalar-miiles-en-claude` en DOCUMENTATION_ARTICLE_ORDER, archivo JSON por idioma con slug igual al nombre del archivo, y enlace desde «Conectar MCP».
- Sitemap y HTML inicial se regeneran; pruebas de locales y catálogo actualizadas; verificación en navegador (pasos visibles, desplegables cerrados por defecto y abriendo con su foto).
- Fotos en inglés tal como vienen (capturas de Claude); el texto del artículo sí se traduce.

# Artículo de blog: nuevo conector de Miiles para Claude

Un artículo SEO que anuncia el lanzamiento, enfocado en búsquedas como «conector de Miiles para Claude» y «nuevo conector para Claude».

- Qué es: Miiles ya se conecta con Claude; desde el chat eliges una plantilla de Studio, creas tu portafolio, lo guardas como borrador y lo publicas en tu link de Miiles.
- Qué trae: plantillas de Studio, guardado como borrador, publicación con tu aprobación, inicio de sesión seguro con tu cuenta.
- Cómo empezar en tres pasos, con las fotos «Search Miiles Connector» y «Revisar que esta activo».
- Llamado final a la guía completa «Instalar Miiles en Claude» de Documentación.
- Tono para creadores y creativos (no marketplace), sin mayúsculas sostenidas ni contadores.

## Detalles técnicos (blog)
- Nueva entrada en src/data/blog-posts.json siguiendo el formato existente, en los idiomas que ese archivo ya maneje, con título, descripción y fecha de hoy; reutiliza las mismas fotos del CDN.
- Aparece en el listado del blog y en el sitemap; verificación en navegador.
