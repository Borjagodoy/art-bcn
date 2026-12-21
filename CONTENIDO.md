# Cómo editar el contenido de artists.bcn

> **Nuevo:** el contenido se puede editar desde Storyblok. Ver [STORYBLOK.md](STORYBLOK.md). Con Storyblok activo, estos Markdown se regeneran en cada compilación, así que los cambios se hacen allí.

Todo el contenido vive en `src/content/`. Cada artista, crítica o página es un archivo Markdown. Si un dato está mal escrito, `npm run build` falla y explica en español qué falta.

## Añadir o editar un artista
1. Crea `src/content/artistas/<slug>.md` (slug en minúsculas, sin acentos: `maria-perez`). Copia uno existente como plantilla.
2. Campos del encabezado:
   - `nombre`, `cuerda` (soprano, mezzosoprano, tenor, baritono, bajo-baritono, direccion), `rol` y `rol_en`.
   - `orden`: posición dentro de su cuerda.
   - `retrato` (2:3) y `banner` (3:1): rutas a `src/assets/artistas/`. `foco_banner` ajusta el encuadre ("60% 35%").
   - `videos`: enlaces de YouTube. `web`, `web_en`: opcionales.
   - `cv_es`, `cv_en`: PDFs en `public/cv/`.
   - `nota` (opcional): espana, general-manager u opera.
   - `repertorio`: bloques con `tipo` y `obras` ("Título (Rol)" o "*Título*, Autor").
   - `publicado: false` lo oculta sin borrarlo.
3. Debajo del encabezado, la biografía en español. *Cursiva* con asteriscos. La bio en inglés va en `src/content/artistas/en/<slug>.md`.

## Añadir una crítica
Crea `src/content/criticas/<artista>-<obra>.md` con: `artista` (slug), `medio`, `autor`, `obra`, `teatro`, `fecha` (AAAA-MM-DD), `cita_es`, `cita_en`.
Opcionales: `destacada_home: true` (sale en la portada), `resaltar` (texto en negrita) y `orden`.

## Páginas
`src/content/paginas/nosotros.es.md` y `nosotros.en.md`. Los textos fijos de la interfaz están en `src/lib/i18n.ts`.

## Publicar
`npm run build` genera `dist/`. Con el hosting conectado a GitHub, cada cambio se publica solo.
