// Migración única: sube a Storyblok los bloques, las fotos, los CV y todo el contenido actual en Markdown.
// Uso: STORYBLOK_TOKEN=<personal access token> STORYBLOK_SPACE=<id del espacio> node scripts/storyblok/subir.mjs
// Se puede repetir sin miedo: actualiza lo que ya existe en vez de duplicarlo.
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import sharp from 'sharp';
import { componentes, mapi, textosPlanos } from './comun.mjs';

const SPACE = process.env.STORYBLOK_SPACE;
if (!process.env.STORYBLOK_TOKEN || !SPACE) {
  console.error('Faltan STORYBLOK_TOKEN (personal access token) y STORYBLOK_SPACE (id del espacio).');
  process.exit(1);
}
const RAIZ = path.resolve(import.meta.dirname, '../..');
const S = `/spaces/${SPACE}`;
const CACHE = path.join(RAIZ, 'scripts/storyblok/.subidos.json');
const subidos = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, 'utf8')) : {};

function leerMd(archivo) {
  const txt = fs.readFileSync(archivo, 'utf8');
  const m = txt.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  return m ? { data: parse(m[1]) ?? {}, body: m[2].trim() } : { data: {}, body: txt.trim() };
}

async function idioma() {
  const { space } = await mapi(S);
  const langs = space.languages ?? [];
  if (!langs.some((l) => l.code === 'en')) {
    await mapi(S, { method: 'PUT', body: { space: { languages: [...langs, { code: 'en', name: 'English' }] } } });
    console.log('✓ Idioma inglés añadido al espacio');
  }
}

async function bloques() {
  const { components } = await mapi(`${S}/components`);
  for (const c of componentes()) {
    const ya = components.find((x) => x.name === c.name);
    if (ya) await mapi(`${S}/components/${ya.id}`, { method: 'PUT', body: { component: { ...ya, ...c } } });
    else await mapi(`${S}/components`, { method: 'POST', body: { component: c } });
    console.log(`✓ Bloque ${c.name}`);
  }
}

async function buscar(fullSlug) {
  const { stories } = await mapi(`${S}/stories?with_slug=${encodeURIComponent(fullSlug)}`);
  return stories?.[0];
}

async function carpeta(slug, name) {
  const ya = await buscar(slug);
  if (ya) return ya.id;
  const { story } = await mapi(`${S}/stories`, { method: 'POST', body: { story: { name, slug, is_folder: true, default_root: slug === 'artistas' ? 'artista' : 'critica' } } });
  return story.id;
}

async function guardar({ name, slug, parent_id = 0, content, publicar = true, fullSlug }) {
  const ya = await buscar(fullSlug ?? slug);
  const body = { story: { name, slug, parent_id, content }, publish: publicar ? 1 : 0 };
  const r = ya
    ? await mapi(`${S}/stories/${ya.id}`, { method: 'PUT', body: { ...body, force_update: 1 } })
    : await mapi(`${S}/stories`, { method: 'POST', body });
  return r.story;
}

/** Sube un archivo local una sola vez y devuelve el valor de un campo "asset" de Storyblok. */
async function asset(rel) {
  if (!rel) return null;
  const abs = path.resolve(RAIZ, rel);
  if (!fs.existsSync(abs)) { console.warn(`  ! No existe ${rel}`); return null; }
  if (!subidos[rel]) {
    const filename = path.basename(abs);
    let size;
    if (/\.(jpe?g|png|webp)$/i.test(filename)) {
      const m = await sharp(abs).metadata();
      size = `${m.width}x${m.height}`;
    }
    const signed = await mapi(`${S}/assets`, { method: 'POST', body: { filename, size } });
    const form = new FormData();
    for (const [k, v] of Object.entries(signed.fields)) form.append(k, v);
    form.append('file', new Blob([fs.readFileSync(abs)]), filename);
    const r = await fetch(signed.post_url, { method: 'POST', body: form });
    if (!r.ok) throw new Error(`Subida de ${rel} -> ${r.status}: ${(await r.text()).slice(0, 300)}`);
    subidos[rel] = { id: signed.id, filename: `${process.env.STORYBLOK_ASSET_BASE ?? 'https://a.storyblok.com'}/${signed.fields.key}` };
    fs.writeFileSync(CACHE, JSON.stringify(subidos, null, 2));
    console.log(`  ↑ ${rel}`);
  }
  const { id, filename } = subidos[rel];
  return { id, filename, fieldtype: 'asset', alt: '', name: '', title: '', focus: '', copyright: '', is_external_url: false };
}

const desdeContenido = (rel) => path.join('src/content/artistas', rel); // rutas de imagen relativas al .md

async function artistas(carpetaId) {
  const dir = path.join(RAIZ, 'src/content/artistas');
  const uuids = {};
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.md')).sort()) {
    const slug = f.replace(/\.md$/, '');
    const { data: d, body } = leerMd(path.join(dir, f));
    const en = fs.existsSync(path.join(dir, 'en', f)) ? leerMd(path.join(dir, 'en', f)).body : '';
    const content = {
      component: 'artista',
      nombre: d.nombre,
      lineas_nombre: (d.lineas_nombre ?? []).join('\n'),
      cuerda: d.cuerda,
      rol: d.rol,
      rol__i18n__en: d.rol_en ?? '',
      nota: d.nota ?? '',
      orden: String(d.orden ?? 100),
      retrato: await asset(path.normalize(desdeContenido(d.retrato))),
      banner: await asset(path.normalize(desdeContenido(d.banner))),
      foco_banner: d.foco_banner ?? '60% 35%',
      bio: body,
      bio__i18n__en: en,
      repertorio: (d.repertorio ?? []).map((b) => ({ component: 'repertorio', tipo: b.tipo, tipo__i18n__en: b.tipo_en ?? '', obras: b.obras.join('\n') })),
      videos: (d.videos ?? []).join('\n'),
      web: d.web ?? '',
      web__i18n__en: d.web_en ?? '',
      cv: d.cv_es ? await asset(path.join('public', d.cv_es)) : null,
      cv__i18n__en: d.cv_en ? await asset(path.join('public', d.cv_en)) : null,
    };
    const story = await guardar({ name: d.nombre, slug, parent_id: carpetaId, content, publicar: d.publicado !== false, fullSlug: `artistas/${slug}` });
    uuids[slug] = story.uuid;
    console.log(`✓ Artista ${d.nombre}${d.publicado === false ? ' (sin publicar)' : ''}`);
  }
  return uuids;
}

async function criticas(carpetaId, uuids) {
  const dir = path.join(RAIZ, 'src/content/criticas');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.md')).sort()) {
    const slug = f.replace(/\.md$/, '');
    const { data: d } = leerMd(path.join(dir, f));
    const fecha = new Date(d.fecha).toISOString().slice(0, 10);
    const content = {
      component: 'critica',
      artista: uuids[d.artista] ?? '',
      medio: d.medio,
      autor: d.autor ?? '',
      obra: d.obra,
      obra__i18n__en: d.obra_en ?? '',
      teatro: d.teatro,
      teatro__i18n__en: d.teatro_en ?? '',
      fecha: `${fecha} 00:00`,
      cita: d.cita_es,
      cita__i18n__en: d.cita_en ?? '',
      resaltar: d.resaltar ?? '',
      orden: String(d.orden ?? 100),
      destacada_home: !!d.destacada_home,
      destacada_ficha: !!d.destacada_ficha,
      en_pagina_criticas: d.en_pagina_criticas !== false,
    };
    await guardar({ name: `${d.medio} · ${d.obra}`, slug, parent_id: carpetaId, content, fullSlug: `criticas/${slug}` });
    console.log(`✓ Crítica ${slug}`);
  }
}

async function nosotros() {
  const es = leerMd(path.join(RAIZ, 'src/content/paginas/nosotros.es.md'));
  const en = leerMd(path.join(RAIZ, 'src/content/paginas/nosotros.en.md'));
  const fotos = fs.readdirSync(path.join(RAIZ, 'src/assets/nosotros')).filter((f) => f.startsWith('familia-')).sort((a, b) => parseInt(a.slice(8)) - parseInt(b.slice(8)));
  const familia = [];
  for (const f of fotos) familia.push(await asset(`src/assets/nosotros/${f}`));
  await guardar({
    name: 'Nosotros',
    slug: 'nosotros',
    content: {
      component: 'nosotros',
      titulo: es.data.titulo, titulo__i18n__en: en.data.titulo ?? '',
      descripcion: es.data.descripcion ?? '', descripcion__i18n__en: en.data.descripcion ?? '',
      texto: es.body, texto__i18n__en: en.body,
      foto: await asset('src/assets/nosotros/concha-alhambra.jpg'),
      familia: familia.filter(Boolean),
    },
  });
  console.log('✓ Página Nosotros');
}

async function ajustes() {
  // Los textos ya editados en Storyblok se respetan: solo se rellenan los campos nuevos.
  const ya = await buscar('ajustes');
  const previo = ya ? (await mapi(`${S}/stories/${ya.id}`)).story.content : {};
  const content = { component: 'ajustes' };
  for (const x of textosPlanos()) {
    content[x.nombre] = x.es;
    if (!x.sinTraducir) content[`${x.nombre}__i18n__en`] = x.en;
  }
  content.og_defecto = await asset('public/og.jpg');
  content.org_temas = ['Ópera', 'Opera', 'Música clásica', 'Artist management'].join('\n');
  for (const [k, v] of Object.entries(previo)) if (v !== '' && v !== null && v !== undefined && !(v?.fieldtype === 'asset' && !v.filename)) content[k] = v;
  await guardar({ name: 'Textos y ajustes', slug: 'ajustes', content });
  console.log('✓ Textos y ajustes');
}

await idioma();
await bloques();
if (process.env.SOLO_ESQUEMA) {
  // Actualiza bloques y textos nuevos sin tocar artistas, críticas ni Nosotros.
  await ajustes();
  console.log('\nListo (solo esquema y textos nuevos).');
  process.exit(0);
}
const uuids = await artistas(await carpeta('artistas', 'Artistas'));
await criticas(await carpeta('criticas', 'Críticas'), uuids);
await nosotros();
await ajustes();
console.log('\nListo. Revisa el espacio en Storyblok.');
