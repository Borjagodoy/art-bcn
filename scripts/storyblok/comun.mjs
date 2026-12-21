// Piezas compartidas entre subir.mjs (migración a Storyblok) y bajar.mjs (sincronización antes de compilar).
import { t, CONTACTO, CUERDAS } from '../../src/lib/i18n.ts';

export const MAPI = process.env.STORYBLOK_MAPI ?? 'https://mapi.storyblok.com/v1';
export const CDN = process.env.STORYBLOK_CDN ?? 'https://api.storyblok.com/v2/cdn';
export const espera = (ms) => new Promise((r) => setTimeout(r, ms));

/** Nombre de campo de Storyblok a partir de la ruta de una clave de i18n.ts (nav.inicio -> nav_inicio). */
export const campo = (ruta) => ruta.join('_').replace(/[^a-z0-9_]/gi, '_').toLowerCase();

/** Todos los textos fijos de la web, aplanados: [{ ruta, nombre, es, en }]. */
export function textosPlanos() {
  const out = [];
  const rec = (es, en, ruta) => {
    for (const [k, v] of Object.entries(es)) {
      const r = [...ruta, k];
      if (v && typeof v === 'object') rec(v, en?.[k] ?? {}, r);
      else if (typeof v === 'string' && k !== 'locale') out.push({ ruta: r, nombre: campo(r), es: v, en: en?.[k] ?? v });
    }
  };
  rec(t.es, t.en, []);
  for (const [k, v] of Object.entries(CONTACTO)) {
    if (typeof v === 'string') out.push({ ruta: ['contacto', k], nombre: campo(['contacto', k]), es: v, en: v, sinTraducir: true });
  }
  return out;
}

const PESTANAS = {
  nav: 'Menú', cifras: 'Portada', notas: 'Artistas', cuerdas: 'Artistas', cuerdasPlural: 'Artistas', meta: 'SEO', contacto: 'Contacto',
};
const pestanaDe = (ruta) => PESTANAS[ruta[0]] ?? 'Textos';

const opciones = (lista) => lista.map((v) => ({ name: t.es.cuerdas[v] ?? v, value: v }));

const campoSeo = (pos) => ({
  seo: { type: 'bloks', restrict_components: true, component_whitelist: ['seo'], maximum: 1, pos, display_name: 'SEO (opcional)' },
});

/** Esquema de bloques de Storyblok. Cada clave es un componente. */
export function componentes() {
  const textos = textosPlanos();
  const tabs = {};
  for (const x of textos) (tabs[pestanaDe(x.ruta)] ??= []).push(x.nombre);
  const esquemaAjustes = {};
  let pos = 0;
  for (const [nombre, keys] of Object.entries(tabs)) {
    esquemaAjustes[`tab_${campo([nombre])}`] = { type: 'tab', display_name: nombre, keys, pos: pos++ };
  }
  for (const x of textos) {
    esquemaAjustes[x.nombre] = {
      type: x.es.length > 90 ? 'textarea' : 'text',
      display_name: x.ruta.join(' · '),
      translatable: !x.sinTraducir,
      required: true,
      default_value: x.es,
      pos: pos++,
    };
  }

  pos = 1000;
  const seoGlobal = {
    og_defecto: { type: 'asset', filetypes: ['images'], display_name: 'Imagen para redes por defecto (1200×630)' },
    og_inicio: { type: 'asset', filetypes: ['images'], display_name: 'Imagen para redes · Inicio' },
    og_artistas: { type: 'asset', filetypes: ['images'], display_name: 'Imagen para redes · Artistas' },
    og_criticas: { type: 'asset', filetypes: ['images'], display_name: 'Imagen para redes · Críticas' },
    noindex_todo: { type: 'boolean', display_name: 'Ocultar TODA la web en Google (para pruebas)' },
    org_redes: { type: 'textarea', display_name: 'Perfiles de la agencia en redes (un enlace por línea, para Google)' },
    org_temas: { type: 'textarea', display_name: 'Temas de la agencia para Google (uno por línea)' },
  };
  for (const [k, v] of Object.entries(seoGlobal)) esquemaAjustes[k] = { ...v, pos: pos++ };
  const tabSeo = Object.values(esquemaAjustes).find((f) => f.type === 'tab' && f.display_name === 'SEO');
  if (tabSeo) tabSeo.keys.push(...Object.keys(seoGlobal));

  return [
    {
      name: 'artista',
      display_name: 'Artista',
      is_root: true,
      is_nestable: false,
      preview_field: 'nombre',
      schema: {
        nombre: { type: 'text', required: true, pos: 0, display_name: 'Nombre' },
        lineas_nombre: { type: 'textarea', pos: 1, display_name: 'Nombre en varias líneas (una por línea, opcional)' },
        cuerda: { type: 'option', required: true, pos: 2, display_name: 'Cuerda', options: opciones(CUERDAS) },
        rol: { type: 'text', required: true, translatable: true, pos: 3, display_name: 'Rol (p. ej. Soprano)' },
        nota: {
          type: 'option', pos: 4, display_name: 'Tipo de representación',
          options: [
            { name: 'Representación en España', value: 'espana' },
            { name: 'General manager', value: 'general-manager' },
            { name: 'Representación en ópera', value: 'opera' },
          ],
        },
        orden: { type: 'number', pos: 5, display_name: 'Orden dentro de su cuerda', default_value: '100' },
        retrato: { type: 'asset', filetypes: ['images'], required: true, pos: 6, display_name: 'Retrato (vertical 2:3)' },
        banner: { type: 'asset', filetypes: ['images'], required: true, pos: 7, display_name: 'Banner (horizontal 3:1)' },
        foco_banner: { type: 'text', pos: 8, display_name: 'Encuadre del banner (p. ej. 60% 35%)', default_value: '60% 35%' },
        bio: { type: 'markdown', translatable: true, pos: 9, display_name: 'Biografía', rich_markdown: false },
        repertorio: { type: 'bloks', restrict_components: true, component_whitelist: ['repertorio'], pos: 10, display_name: 'Repertorio' },
        videos: { type: 'textarea', pos: 11, display_name: 'Vídeos de YouTube (un enlace por línea)' },
        web: { type: 'text', translatable: true, pos: 12, display_name: 'Web oficial' },
        cv: { type: 'asset', filetypes: ['texts'], translatable: true, pos: 13, display_name: 'CV en PDF' },
        ...campoSeo(14),
      },
    },
    {
      name: 'seo',
      display_name: 'SEO de la página',
      is_root: false,
      is_nestable: true,
      preview_field: 'titulo',
      schema: {
        titulo: { type: 'text', translatable: true, pos: 0, display_name: 'Título para Google (vacío = automático)', max_length: 70 },
        descripcion: { type: 'textarea', translatable: true, pos: 1, display_name: 'Descripción para Google (vacío = automática)', max_length: 160 },
        imagen: { type: 'asset', filetypes: ['images'], pos: 2, display_name: 'Imagen al compartir en redes (1200×630)' },
        noindex: { type: 'boolean', pos: 3, display_name: 'Ocultar en Google (noindex)' },
        canonical: { type: 'text', pos: 4, display_name: 'URL canónica (solo si es otra)' },
      },
    },
    {
      name: 'repertorio',
      display_name: 'Bloque de repertorio',
      is_root: false,
      is_nestable: true,
      preview_field: 'tipo',
      schema: {
        tipo: { type: 'text', required: true, translatable: true, pos: 0, display_name: 'Tipo (Ópera, Oratorio…)' },
        obras: { type: 'textarea', required: true, pos: 1, display_name: 'Obras, una por línea: "Título (Rol)" o "*Título*, Autor"' },
      },
    },
    {
      name: 'critica',
      display_name: 'Crítica',
      is_root: true,
      is_nestable: false,
      preview_field: 'medio',
      schema: {
        artista: { type: 'option', source: 'internal_stories', folder_slug: 'artistas/', required: true, pos: 0, display_name: 'Artista' },
        medio: { type: 'text', required: true, pos: 1, display_name: 'Medio' },
        autor: { type: 'text', pos: 2, display_name: 'Autor de la crítica' },
        obra: { type: 'text', required: true, translatable: true, pos: 3, display_name: 'Obra' },
        teatro: { type: 'text', required: true, translatable: true, pos: 4, display_name: 'Teatro' },
        fecha: { type: 'datetime', disable_time: true, required: true, pos: 5, display_name: 'Fecha' },
        cita: { type: 'textarea', required: true, translatable: true, pos: 6, display_name: 'Cita' },
        resaltar: { type: 'text', pos: 7, display_name: 'Texto en negrita (si no es el nombre del artista)' },
        orden: { type: 'number', pos: 8, display_name: 'Orden', default_value: '100' },
        destacada_home: { type: 'boolean', pos: 9, display_name: 'Sale en la portada' },
        destacada_ficha: { type: 'boolean', pos: 10, display_name: 'Destacada en la ficha del artista' },
        en_pagina_criticas: { type: 'boolean', pos: 11, display_name: 'Sale en la página de críticas', default_value: 'true' },
      },
    },
    {
      name: 'nosotros',
      display_name: 'Página Nosotros',
      is_root: true,
      is_nestable: false,
      preview_field: 'titulo',
      schema: {
        titulo: { type: 'text', required: true, translatable: true, pos: 0, display_name: 'Título' },
        descripcion: { type: 'textarea', translatable: true, pos: 1, display_name: 'Descripción para Google' },
        texto: { type: 'markdown', required: true, translatable: true, pos: 2, display_name: 'Texto', rich_markdown: false },
        foto: { type: 'asset', filetypes: ['images'], required: true, pos: 3, display_name: 'Foto principal' },
        familia: { type: 'multiasset', filetypes: ['images'], pos: 4, display_name: 'Fotos de "la familia"' },
        ...campoSeo(5),
      },
    },
    {
      name: 'ajustes',
      display_name: 'Textos y ajustes de la web',
      is_root: true,
      is_nestable: false,
      schema: esquemaAjustes,
    },
  ];
}

/** Petición a la Management API con reintentos por límite de velocidad. */
export async function mapi(ruta, { method = 'GET', body, token = process.env.STORYBLOK_TOKEN } = {}) {
  for (let intento = 0; intento < 6; intento++) {
    const r = await fetch(`${MAPI}${ruta}`, {
      method,
      headers: { Authorization: token, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (r.status === 429) { await espera(1000 * (intento + 1)); continue; }
    const txt = await r.text();
    if (!r.ok) throw new Error(`${method} ${ruta} -> ${r.status}: ${txt.slice(0, 400)}`);
    await espera(350); // el plan gratuito admite ~3 peticiones por segundo
    return txt ? JSON.parse(txt) : {};
  }
  throw new Error(`${method} ${ruta}: demasiadas peticiones`);
}
