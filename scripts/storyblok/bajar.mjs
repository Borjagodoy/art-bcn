// Trae el contenido de Storyblok y lo escribe como los Markdown e imágenes de siempre, justo antes de compilar.
// Así la web sigue siendo 100 % estática (vale para Vercel y para Loading) y las plantillas no cambian.
// Sin STORYBLOK_ACCESS_TOKEN no hace nada y se compila con el contenido que ya está en el repo.
import fs from 'node:fs';
import path from 'node:path';
import { stringify } from 'yaml';
import sharp from 'sharp';
import { CDN, PAGINAS, SECCIONES, espera, texto, textosAjustes } from './comun.mjs';

const TOKEN = process.env.STORYBLOK_ACCESS_TOKEN;
const VERSION = process.env.STORYBLOK_VERSION === 'draft' ? 'draft' : 'published';
if (!TOKEN) {
  console.log('[storyblok] Sin STORYBLOK_ACCESS_TOKEN: se usa el contenido del repo.');
  process.exit(0);
}
const RAIZ = path.resolve(import.meta.dirname, '../..');
const CACHE = path.join(RAIZ, 'node_modules/.cache/storyblok');
fs.mkdirSync(CACHE, { recursive: true });
const cv = Date.now();

async function cdn(ruta, params = {}) {
  const q = new URLSearchParams({ token: TOKEN, version: VERSION, cv: String(cv), ...params });
  for (let i = 0; i < 5; i++) {
    const r = await fetch(`${CDN}${ruta}?${q}`);
    if (r.status === 429) { await espera(1000 * (i + 1)); continue; }
    if (!r.ok) throw new Error(`[storyblok] ${ruta} -> ${r.status}: ${(await r.text()).slice(0, 300)}`);
    return { json: await r.json(), total: Number(r.headers.get('total') ?? 0) };
  }
  throw new Error(`[storyblok] ${ruta}: demasiadas peticiones`);
}

let SPACE = '';
/** Datos para el clic-para-editar del editor visual (lo mismo que storyblokEditable). */
const sbDe = (story, blok) => (blok?._uid && SPACE ? JSON.stringify({ name: blok.component, space: SPACE, uid: blok._uid, id: String(story.id) }) : undefined);

async function todas(starts_with, language) {
  const out = [];
  for (let page = 1; ; page++) {
    const { json, total } = await cdn('/stories', { starts_with, per_page: '100', page: String(page), ...(language ? { language } : {}) });
    out.push(...json.stories.filter((s) => !s.is_folder));
    if (out.length >= total || json.stories.length < 100) return out;
  }
}
const una = async (slug, language) => (await cdn(`/stories/${slug}`, language ? { language } : {})).json.story;

const url = (a) => (a?.filename ? (a.filename.startsWith('//') ? `https:${a.filename}` : a.filename) : null);

async function descargar(a) {
  const u = url(a);
  if (!u) return null;
  const f = path.join(CACHE, `${a.id ?? ''}-${path.basename(new URL(u).pathname)}`);
  if (!fs.existsSync(f)) {
    const r = await fetch(u);
    if (!r.ok) throw new Error(`[storyblok] No se pudo descargar ${u}: ${r.status}`);
    fs.writeFileSync(f, Buffer.from(await r.arrayBuffer()));
  }
  return f;
}
/** Guarda una imagen como JPG (las plantillas y Astro esperan .jpg). */
async function imagen(a, destino) {
  const f = await descargar(a);
  if (!f) return false;
  if (/\.jpe?g$/i.test(f)) fs.copyFileSync(f, destino);
  else await sharp(f).flatten({ background: '#ffffff' }).jpeg({ quality: 90 }).toFile(destino);
  return true;
}

const vaciar = (dir, filtro = () => true) => {
  fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(dir)) if (fs.statSync(path.join(dir, f)).isFile() && filtro(f)) fs.rmSync(path.join(dir, f));
};
const md = (data, body = '') => {
  const limpio = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length)));
  return `---\n${stringify(limpio, { lineWidth: 0 }).trim()}\n---\n\n${body.trim()}\n`;
};
const lineas = (s) => (s ?? '').split('\n').map((x) => x.trim()).filter(Boolean);
const distinto = (en, es) => (en && en !== es ? en : undefined);

const seoDe = (c) => c?.seo?.[0];
const noindexRutas = [];

const D = {
  art: path.join(RAIZ, 'src/content/artistas'),
  artEn: path.join(RAIZ, 'src/content/artistas/en'),
  cri: path.join(RAIZ, 'src/content/criticas'),
  pag: path.join(RAIZ, 'src/content/paginas'),
  img: path.join(RAIZ, 'src/assets/artistas'),
  nos: path.join(RAIZ, 'src/assets/nosotros'),
  cv: path.join(RAIZ, 'public/cv'),
  og: path.join(RAIZ, 'public/og'),
};

SPACE = String((await cdn('/spaces/me')).json.space.id);

// --- Artistas
const [artES, artEN] = await Promise.all([todas('artistas/'), todas('artistas/', 'en')]);
const enDe = Object.fromEntries(artEN.map((s) => [s.uuid, s.content]));
const slugDe = {};
vaciar(D.art, (f) => f.endsWith('.md'));
vaciar(D.artEn, (f) => f.endsWith('.md'));
vaciar(D.img);
vaciar(D.cv, (f) => f.endsWith('.pdf'));
for (const s of artES) {
  if (s.is_startpage || s.content?.component !== 'artista') continue;
  const c = s.content, e = enDe[s.uuid] ?? {};
  slugDe[s.uuid] = s.slug;
  const okR = await imagen(c.retrato, path.join(D.img, `${s.slug}-retrato.jpg`));
  const okB = await imagen(c.banner, path.join(D.img, `${s.slug}-banner.jpg`));
  if (!okR || !okB) { console.warn(`[storyblok] ${c.nombre}: falta retrato o banner, no se publica.`); continue; }
  let cv_es, cv_en;
  if (url(c.cv)) { fs.copyFileSync(await descargar(c.cv), path.join(D.cv, `${s.slug}.pdf`)); cv_es = `/cv/${s.slug}.pdf`; }
  if (url(e.cv) && url(e.cv) !== url(c.cv)) { fs.copyFileSync(await descargar(e.cv), path.join(D.cv, `${s.slug}-en.pdf`)); cv_en = `/cv/${s.slug}-en.pdf`; }
  const ln = lineas(c.lineas_nombre);
  const sb = seoDe(c), sbEn = seoDe(e);
  let seo;
  if (sb) {
    const conImagen = await imagen(sb.imagen, path.join(D.img, `${s.slug}-seo.jpg`));
    seo = {
      sb: sbDe(s, sb),
      titulo: sb.titulo || undefined,
      titulo_en: distinto(sbEn?.titulo, sb.titulo),
      descripcion: sb.descripcion || undefined,
      descripcion_en: distinto(sbEn?.descripcion, sb.descripcion),
      imagen: conImagen ? `../../assets/artistas/${s.slug}-seo.jpg` : undefined,
      noindex: sb.noindex || undefined,
      canonical: sb.canonical || undefined,
    };
    seo = Object.fromEntries(Object.entries(seo).filter(([, v]) => v !== undefined));
    if (!Object.keys(seo).length) seo = undefined;
    if (sb.noindex) noindexRutas.push(`/artistas/${s.slug}/`, `/en/artists/${s.slug}/`);
  }
  fs.writeFileSync(path.join(D.art, `${s.slug}.md`), md({
    nombre: c.nombre,
    lineas_nombre: ln.length > 1 ? ln : undefined,
    cuerda: c.cuerda,
    rol: c.rol,
    rol_en: e.rol || c.rol,
    nota: c.nota || undefined,
    orden: Number(c.orden) || 100,
    retrato: `../../assets/artistas/${s.slug}-retrato.jpg`,
    banner: `../../assets/artistas/${s.slug}-banner.jpg`,
    foco_banner: c.foco_banner || undefined,
    videos: lineas(c.videos),
    web: c.web || undefined,
    web_en: distinto(e.web, c.web),
    cv_es, cv_en,
    publicado: true,
    sb: sbDe(s, c),
    seo,
    repertorio: (c.repertorio ?? []).map((b, i) => ({ tipo: b.tipo, tipo_en: e.repertorio?.[i]?.tipo || b.tipo, obras: lineas(b.obras), sb: sbDe(s, b) })),
  }, c.bio ?? ''));
  const bioEn = distinto(e.bio, c.bio);
  if (bioEn) fs.writeFileSync(path.join(D.artEn, `${s.slug}.md`), md({ nombre: c.nombre }, bioEn));
}
console.log(`[storyblok] ${artES.filter((s) => s.content?.component === 'artista').length} artistas`);

// --- Textos de la web (src/lib/textos.json): ajustes comunes + textos y secciones de cada página
const out = { es: {}, en: {}, contacto: {}, seo: { og: {} }, paginas: {} };
const poner = (obj, ruta, v) => { let o = obj; for (const k of ruta.slice(0, -1)) o = o[k] ??= {}; o[ruta.at(-1)] = v; };
const publicado = (slug) => slug && fs.existsSync(path.join(D.art, `${slug}.md`));
const porUid = (lista) => Object.fromEntries((lista ?? []).map((b) => [b._uid, b]));
vaciar(D.og);

// Críticas: salen de los bloques "Artista y sus críticas", en el orden en que están.
let nCri = 0;
const nPorArtista = {};
function escribirCriticas(story, grupo, grupoEn) {
  const artista = slugDe[grupo.artista];
  if (!publicado(artista)) { console.warn('[storyblok] Hay críticas de un artista no publicado o sin elegir; se omiten.'); return; }
  const en = porUid(grupoEn?.criticas);
  for (const c of grupo.criticas ?? []) {
    const e = en[c._uid] ?? {};
    nCri++;
    const n = (nPorArtista[artista] = (nPorArtista[artista] ?? 0) + 1);
    fs.writeFileSync(path.join(D.cri, `${artista}-${n}.md`), md({
      artista,
      medio: c.medio,
      autor: c.autor || undefined,
      obra: c.obra,
      obra_en: distinto(e.obra, c.obra),
      teatro: c.teatro,
      teatro_en: distinto(e.teatro, c.teatro),
      fecha: (c.fecha ?? '').slice(0, 10),
      orden: nCri,
      destacada_home: !!c.destacada_home,
      destacada_ficha: !!c.destacada_ficha,
      en_pagina_criticas: c.en_pagina_criticas !== false,
      resaltar: c.resaltar || undefined,
      sb: sbDe(story, c),
      cita_es: c.cita,
      cita_en: e.cita || c.cita,
    }));
  }
}

/** Recorre las secciones de una página: guarda sus textos y devuelve su orden para las plantillas. */
function seccionesDe(story, storyEn) {
  const en = porUid(storyEn?.content?.secciones);
  const lista = [];
  for (const b of story.content.secciones ?? []) {
    const def = SECCIONES[b.component];
    if (!def) continue;
    const e = en[b._uid] ?? {};
    const info = { tipo: b.component, sb: sbDe(story, b) };
    for (const k of def.claves) {
      if (k === '@carrusel') info.artistas = (b.artistas ?? []).map((u) => slugDe[u]).filter(publicado);
      else if (k === '@criticas') escribirCriticas(story, b, e);
      else if (!k.startsWith('@')) {
        const x = texto(k);
        if (b[x.nombre]) poner(out.es, x.ruta, b[x.nombre]);
        if (e[x.nombre]) poner(out.en, x.ruta, e[x.nombre]);
      }
    }
    lista.push(info);
  }
  return lista;
}

// --- Nosotros
try {
  const [es, en] = await Promise.all([una('nosotros'), una('nosotros', 'en')]);
  const c = es.content, e = en.content;
  const sb = seoDe(c) ?? {}, sbEn = seoDe(e) ?? {};
  fs.rmSync(path.join(D.nos, 'seo.jpg'), { force: true });
  const conImagen = await imagen(sb.imagen, path.join(D.nos, 'seo.jpg'));
  const seoPag = (x) => ({
    sb: sbDe(es, c),
    seo_titulo: x.titulo || undefined,
    seo_descripcion: x.descripcion || undefined,
    seo_imagen: conImagen ? '../../assets/nosotros/seo.jpg' : undefined,
    noindex: sb.noindex || undefined,
    canonical: sb.canonical || undefined,
  });
  if (sb.noindex) noindexRutas.push('/nosotros/', '/en/about/');
  const secciones = seccionesDe(es, en);
  const tf = (c.secciones ?? []).find((b) => b.component === 'texto_con_foto');
  const tfEn = porUid(e.secciones)[tf?._uid] ?? {};
  const gal = (c.secciones ?? []).find((b) => b.component === 'galeria_fotos');
  fs.writeFileSync(path.join(D.pag, 'nosotros.es.md'), md({ titulo: c.titulo, descripcion: c.descripcion, ...seoPag(sb) }, tf?.texto ?? ''));
  fs.writeFileSync(path.join(D.pag, 'nosotros.en.md'), md({ titulo: e.titulo || c.titulo, descripcion: e.descripcion || c.descripcion, ...seoPag({ titulo: distinto(sbEn.titulo, sb.titulo), descripcion: distinto(sbEn.descripcion, sb.descripcion) }) }, tfEn.texto || tf?.texto || ''));
  if (url(tf?.foto)) await imagen(tf.foto, path.join(D.nos, 'concha-alhambra.jpg'));
  if (gal?.fotos?.length) {
    vaciar(D.nos, (f) => f.startsWith('familia-'));
    let i = 1;
    for (const a of gal.fotos) if (await imagen(a, path.join(D.nos, `familia-${i}.jpg`))) i++;
  }
  out.paginas.nosotros = { secciones };
  console.log('[storyblok] Nosotros');
} catch (err) {
  console.warn(`[storyblok] Nosotros no disponible (${err.message}); se usa la del repo.`);
}

// --- Textos y ajustes
try {
  const [es, en] = await Promise.all([una('ajustes'), una('ajustes', 'en')]);
  if (await imagen(es.content.og_defecto, path.join(D.og, 'defecto.jpg'))) out.seo.og.defecto = '/og/defecto.jpg';
  out.seo.noindex_todo = !!es.content.noindex_todo;
  out.seo.redes = lineas(es.content.org_redes);
  out.seo.temas = lineas(es.content.org_temas);
  for (const x of textosAjustes()) {
    const ves = es.content[x.nombre], ven = en.content[x.nombre];
    if (x.ruta[0] === 'contacto') { if (ves) out.contacto[x.ruta[1]] = ves; continue; }
    if (ves) poner(out.es, x.ruta, ves);
    if (ven) poner(out.en, x.ruta, ven);
  }
  out._sb = sbDe(es, es.content);
  console.log('[storyblok] Textos y ajustes comunes');
} catch (err) {
  console.warn(`[storyblok] Ajustes no disponibles (${err.message}); se usan los textos del repo.`);
}

// --- Páginas (Inicio, Artistas, Críticas)
for (const [clave, p] of Object.entries(PAGINAS)) {
  try {
    let es, en;
    if (p.carpeta) {
      es = artES.find((s) => s.is_startpage);
      en = artEN.find((s) => s.is_startpage);
      if (!es) throw new Error('sin página de inicio en la carpeta');
    } else {
      [es, en] = await Promise.all([una(p.story), una(p.story, 'en')]);
    }
    const c = es.content, e = en?.content ?? {};
    if (clave === 'criticas') vaciar(D.cri, (f) => f.endsWith('.md'));
    out.paginas[clave] = { sb: sbDe(es, c), secciones: seccionesDe(es, en) };
    for (const k of p.seo) {
      if (k === '@og') { if (await imagen(c.og_imagen, path.join(D.og, `${clave}.jpg`))) out.seo.og[clave] = `/og/${clave}.jpg`; continue; }
      const x = texto(k);
      if (c[x.nombre]) poner(out.es, x.ruta, c[x.nombre]);
      if (e[x.nombre]) poner(out.en, x.ruta, e[x.nombre]);
    }
    console.log(`[storyblok] Página ${p.nombre}`);
  } catch (err) {
    console.warn(`[storyblok] ${p.nombre} no disponible (${err.message}); se usan los textos del repo.`);
  }
}
console.log(`[storyblok] ${nCri} críticas`);

out.seo.noindex_rutas = noindexRutas;
fs.writeFileSync(path.join(RAIZ, 'src/lib/textos.json'), JSON.stringify(out, null, 2) + '\n');
