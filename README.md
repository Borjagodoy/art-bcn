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
