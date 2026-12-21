# Storyblok en artists.bcn

La web sigue siendo estática. Storyblok es el sitio donde se edita; antes de cada compilación
`scripts/storyblok/bajar.mjs` trae lo publicado y lo escribe como los Markdown e imágenes de siempre
(`src/content`, `src/assets`, `public/cv`, `src/lib/textos.json`). Las plantillas no cambian.

## Qué se edita en Storyblok
- **Artistas** (carpeta `artistas/`, un story por artista; el slug del story es la URL). Despublicar = ocultar.
- **Críticas** (carpeta `criticas/`), enlazadas a su artista.
- **Nosotros** (story `nosotros`): texto, foto principal y fotos de la familia.
- **Textos y ajustes** (story `ajustes`): todos los textos fijos de la web, el SEO y los datos de contacto.
- **SEO**, todo configurable:
  - Cada artista y Nosotros tienen un bloque opcional **SEO**: título y descripción para Google (ES/EN), imagen al compartir en redes, "ocultar en Google" (noindex, también lo saca del sitemap) y URL canónica. Vacío = automático (título con nombre y cuerda, descripción con la primera frase de la bio, imagen del banner).
  - En **Textos y ajustes → SEO**: título y descripción de Inicio, Artistas y Críticas (ES/EN), imagen para redes por defecto y por página, "ocultar toda la web" (útil mientras se prueba en Vercel), perfiles en redes y temas de la agencia para los datos estructurados (schema.org Organization).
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
