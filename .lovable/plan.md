# Nueva sección Documentación

## Objetivo

Crear una sección pública importante y fácil de mantener para dos recorridos: **creadores** que quieren aprender a usar Miiles y **desarrolladores** que quieren conectarlo con sus herramientas. Todo estará disponible en español, inglés, portugués y francés.

## Experiencia y diseño

- Añadir **Documentación** en el menú principal, inmediatamente **debajo de Blog** y encima de Términos, con su traducción en los cuatro idiomas.
- Mantener la identidad visual clara de las páginas públicas: tipografía Miiles, mucho espacio, bordes suaves y sin contadores ni textos en mayúsculas sostenidas.
- Portada con título, introducción, buscador y dos accesos claros: **Para creadores** y **Para desarrolladores**. Debajo, categorías con tarjetas de artículos.
- Página de artículo con navegación por categorías a la izquierda, contenido al centro e índice de encabezados a la derecha en pantallas grandes.
- En móvil, categorías e índice se abren mediante controles sencillos sin ocupar toda la lectura.
- Enlaces de anterior/siguiente, botón para copiar bloques de código y avisos visuales para notas, advertencias y requisitos.
- Búsqueda instantánea por título, descripción, encabezados y contenido, tolerante a acentos, sin necesidad de crear una base de datos.

## Contenido inicial

### Para creadores

1. **Empieza aquí:** qué es Miiles, cuenta y primer recorrido.
2. **Crear una página:** elegir plantilla, usarla como base y adaptar contenido.
3. **Editar y guardar:** archivos, imágenes, borradores y vista previa.
4. **Publicar y compartir:** publicación, despublicación y dirección de la página.
5. **Studio y componentes:** biblioteca, prompts, descargas y personalización.
6. **Cuenta y planes:** perfil, idioma, tema, límites Free/Pro y acceso Pro.

### Para desarrolladores

1. **Conecta tu IA:** Claude, Cursor, Codex y otros agentes compatibles; disponibilidad de ChatGPT explicada sin prometer acceso que depende de OpenAI.
2. **Cómo funciona MCP:** conexión, autorización y relación entre Miiles y el asistente.
3. **Permisos y seguridad:** qué puede y qué no puede hacer el agente; siempre actúa con la cuenta autorizada.
4. **Referencia de herramientas:** consultar plantillas, obtener detalles, listar páginas, guardar archivos, publicar y despublicar, con ejemplos y errores habituales.
5. **Ciclo de una página:** requisitos de archivos, límites y confirmación antes de publicar.
6. **Solución de problemas:** autorización, conexión, herramientas no disponibles y publicación fallida.

La futura API y la URL corta del MCP tendrán su lugar en esta arquitectura, pero **no se presentarán como disponibles hasta que existan y estén verificadas**.

## Relación con el contenido actual

- Conservar `/conecta-tu-ia` y sus enlaces existentes para no romper fichas de conectores. La guía actual enlazará con la documentación; su consolidación definitiva se hará sin perder las URLs públicas.
- Mantener Blog como espacio editorial. Los artículos del blog podrán enlazar a la guía oficial correspondiente, sin trasladar ni duplicar automáticamente su contenido.
- Añadir Documentación también al pie de página para que sea localizable fuera del menú.

## Etapas de desarrollo

### 1. Base de la sección
Crear rutas, catálogo tipado, textos, portada, artículo, navegación lateral, buscador y componentes de contenido. Añadir el enlace debajo de Blog.

### 2. Guías para creadores
Redactar el primer recorrido completo y añadir capturas o videos solo donde ayuden a completar una acción. Enlazar cada guía con la parte correspondiente de Miiles.

### 3. Documentación de integraciones
Publicar las guías MCP, autorización, permisos, herramientas y errores. Reutilizar la configuración de la guía actual para que no existan instrucciones contradictorias.

### 4. Idiomas, buscadores y accesibilidad
Completar los cuatro idiomas, títulos y descripciones, enlaces canónicos y alternativas de idioma. Añadir las páginas al sitemap y datos estructurados de artículo técnico. Revisar teclado, foco, contraste y lectura móvil.

### 5. Verificación y publicación
Probar búsqueda, navegación, cambio de idioma, copia de código, enlaces y regreso al artículo. Publicar únicamente después de validar el recorrido completo.

## Detalles técnicos

- Rutas públicas: `/docs` con redirección al idioma guardado; `/:lang/docs` para la portada y `/:lang/docs/:slug` para cada artículo.
- Slugs estables y compartidos entre idiomas para que el selector de idioma conserve el artículo abierto.
- Textos generales en `src/locales/<lang>/documentation.json`; artículos separados por idioma y slug dentro de `src/locales/<lang>/documentation/` para evitar un archivo gigante.
- Un módulo `src/lib/documentation.ts` definirá categorías, tipos de bloques, búsqueda, navegación y resolución de artículos. El contenido será estático y versionado con el proyecto; no requiere backend.
- Componentes específicos en `src/components/documentation/` y páginas en `src/pages/Documentation.tsx`, sin modificar el comportamiento interno de Blog.
- SEO mediante los hooks existentes `usePageSeo` y `useHeadTags`; sitemap generado desde el mismo catálogo para evitar páginas olvidadas.
- Pruebas automáticas para IDs y slugs únicos, categorías válidas, mismos artículos en los cuatro idiomas, enlaces internos y paridad de claves.
- Verificación con navegador en escritorio y móvil: posición del enlace, búsqueda, apertura de artículos, cambio de idioma, copia de código y ausencia de errores de consola.
