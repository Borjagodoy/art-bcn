# artists.bcn

Web de artists.bcn management. Está hecha con Astro, es estática y es bilingüe (ES en `/`, EN en `/en/`).

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # genera dist/
```

- Contenido: ver [CONTENIDO.md](CONTENIDO.md).
- SEO: componente `src/components/Seo.astro` (canonical, hreflang, OG, JSON-LD de Organization, Person y BreadcrumbList), sitemap y robots.txt.
- Diseño: `src/styles/global.css`.
- Migración desde la web anterior: `scripts/migrar.py`.

## Publicar en el hosting de Loading

La web compilada (`dist/`) es estática y lleva su `.htaccess` (HTTPS, www, URLs limpias, 404 y caché).

- **Automático:** el workflow `.github/workflows/deploy-loading.yml` sube `dist/` por FTPS a `public_html/` en cada push a `main`. Hay que añadir en GitHub (Settings → Secrets and variables → Actions) los secretos `FTP_SERVER`, `FTP_USERNAME` y `FTP_PASSWORD` (y `FTP_DIR` si la carpeta no es `public_html/`). Sin ellos, el workflow no hace nada.
- **A mano:** `npm run build` y subir el contenido de `dist/` (incluido `.htaccess`) a `public_html/` desde el Administrador de archivos de cPanel o por FTP.
