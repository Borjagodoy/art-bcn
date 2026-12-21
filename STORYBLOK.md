# Storyblok en artists.bcn

La web sigue siendo estática. Storyblok es el sitio donde se edita; antes de cada compilación
`scripts/storyblok/bajar.mjs` trae lo publicado y lo escribe como los Markdown e imágenes de siempre
(`src/content`, `src/assets`, `public/cv`, `src/lib/textos.json`). Las plantillas no cambian.

## Qué se edita en Storyblok
Cada página es un story hecho de **bloques de sección**: se editan, se arrastran para cambiar el orden y se quitan
(una sección quitada deja de salir). El diseño de cada sección es fijo; lo que se gestiona es el contenido.

| Página | Story | Secciones |
|---|---|---|
| Inicio | `inicio` (ruta `/`) | Portada · Carrusel de artistas (eliges qué artistas y en qué orden; vacío = todos) · Críticas destacadas · Resumen de Nosotros |
| Artistas | página de inicio de la carpeta `artistas/` | Cabecera (el listado por cuerdas sale solo de las fichas) |
| Críticas | `criticas` | Cabecera · un bloque **Artista y sus críticas** por artista: eliges el artista y añades sus críticas debajo, en el orden en que salen |
| Nosotros | `nosotros` | Texto con foto · Galería de fotos |

- **Artistas** (carpeta `artistas/`, un story por artista; el slug del story es la URL). Despublicar = ocultar.
- **Textos y ajustes comunes** (story `ajustes`): solo lo que comparte toda la web (menú, pie, contacto, textos de las fichas, página 404) y el SEO general.
- En cada crítica: "Sale en la portada", "Destacada en la ficha" y "Sale en la página de críticas".
- **SEO**, todo configurable:
  - Inicio, Artistas y Críticas tienen una pestaña **SEO** con título, descripción e imagen para redes.
  - Cada artista y Nosotros tienen un bloque opcional **SEO**: título y descripción para Google (ES/EN), imagen al compartir en redes, "ocultar en Google" (noindex, también lo saca del sitemap) y URL canónica. Vacío = automático (título con nombre y cuerda, descripción con la primera frase de la bio, imagen del banner).
  - En **Textos y ajustes comunes → SEO general**: imagen para redes por defecto, "ocultar toda la web" (útil mientras se prueba en Vercel), perfiles en redes y temas de la agencia para los datos estructurados (schema.org Organization).
  - El resto del schema.org (Person, BreadcrumbList…) se genera solo con los datos de cada ficha.
- Inglés: traducción por campo (selector de idioma arriba en el editor). Si un campo no se traduce, sale el español.

## Variables
| Variable | Dónde | Para qué |
|---|---|---|
| `STORYBLOK_ACCESS_TOKEN` | Vercel y secreto de GitHub | Token de lectura del espacio (Public o Preview). Sin ella se compila con el contenido del repo. |
| `STORYBLOK_VERSION` | Vercel (opcional) | `draft` para ver también lo no publicado (necesita el token Preview). |
| `STORYBLOK_TOKEN` | Secreto de GitHub | Personal access token, solo para la migración. |

## Puesta en marcha
1. Crear el espacio (región UE) y guardar el secreto `STORYBLOK_TOKEN` en GitHub.
2. Actions → "Migrar contenido a Storyblok" → Run workflow con el ID del espacio. Crea los bloques, el idioma inglés, sube fotos y CV y todo el contenido. Se puede repetir: actualiza sin duplicar.
3. Poner `STORYBLOK_ACCESS_TOKEN` en Vercel.
4. En Vercel crear un Deploy Hook y pegarlo en Storyblok → Settings → Webhooks → "Story published / unpublished". Cada publicación redespliega la web.
5. Para Loading: el workflow `deploy-loading.yml` también escucha el evento `storyblok-publicado` (repository_dispatch).

## En local
`STORYBLOK_ACCESS_TOKEN=… npm run storyblok:bajar` y `npm run dev`.
