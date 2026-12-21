// Migración única: sube a Storyblok los bloques, las fotos, los CV y todo el contenido actual en Markdown.
// Uso: STORYBLOK_TOKEN=<personal access token> STORYBLOK_SPACE=<id del espacio> node scripts/storyblok/subir.mjs
// Se puede repetir sin miedo: actualiza lo que ya existe en vez de duplicarlo.
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import sharp from 'sharp';
import { randomUUID } from 'node:crypto';
import { ESPECIALES, PAGINAS, SECCIONES, SECCIONES_NOSOTROS, componentes, mapi, texto, textosAjustes } from './comun.mjs';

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
  const { component_groups: grupos } = await mapi(`${S}/component_groups`);
  const grupo = async (name) => {
    let g = grupos.find((x) => x.name === name);
    if (!g) { g = (await mapi(`${S}/component_groups`, { method: 'POST', body: { component_group: { name } } })).component_group; grupos.push(g); }
    return g.uuid;
  };
  for (const { grupo: nombreGrupo, ...c } of componentes()) {
    if (nombreGrupo) c.component_group_uuid = await grupo(nombreGrupo);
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
  const { story } = await mapi(`${S}/stories`, { method: 'POST', body: { story: { name, slug, is_folder: true, default_root: 'artista' } } });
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

/** Las críticas del repo agrupadas por artista, como bloques de la página Críticas. */
async function gruposDeCriticas() {
  const dir = path.join(RAIZ, 'src/content/criticas');
  const grupos = new Map();
  const todas = fs.readdirSync(dir).filter((x) => x.endsWith('.md')).map((f) => leerMd(path.join(dir, f)).data);
  todas.sort((x, y) => (x.orden ?? 100) - (y.orden ?? 100));
  for (const d of todas) {
    if (!grupos.has(d.artista)) grupos.set(d.artista, []);
    grupos.get(d.artista).push({
      component: 'critica',
      medio: d.medio,
      autor: d.autor ?? '',
      obra: d.obra,
      obra__i18n__en: d.obra_en ?? '',
      teatro: d.teatro,
      teatro__i18n__en: d.teatro_en ?? '',
      fecha: `${new Date(d.fecha).toISOString().slice(0, 10)} 00:00`,
      cita: d.cita_es,
      cita__i18n__en: d.cita_en ?? '',
      resaltar: d.resaltar ?? '',
      _uid: randomUUID(),
      destacada_home: !!d.destacada_home,
      destacada_ficha: !!d.destacada_ficha,
      en_pagina_criticas: d.en_pagina_criticas !== false,
    });
  }
  const out = [];
  for (const [slug, criticas] of grupos) {
    const st = await buscar(`artistas/${slug}`);
    if (!st) { console.warn(`  ! Críticas de ${slug}: el artista no existe en Storyblok`); continue; }
    out.push({ _uid: randomUUID(), component: 'criticas_artista', artista: st.uuid, criticas });
  }
  return out;
}

/** Secciones de Nosotros a partir de lo que haya: el repo, o la versión antigua del story (campos sueltos). */
async function seccionesNosotros(viejo, previoAjustes = {}) {
  let foto = viejo?.foto, fotos = viejo?.familia, textoEs = viejo?.texto, textoEn = viejo?.texto__i18n__en;
  if (!viejo) {
    const es = leerMd(path.join(RAIZ, 'src/content/paginas/nosotros.es.md'));
    const en = leerMd(path.join(RAIZ, 'src/content/paginas/nosotros.en.md'));
    textoEs = es.body; textoEn = en.body;
    foto = await asset('src/assets/nosotros/concha-alhambra.jpg');
    const archivos = fs.readdirSync(path.join(RAIZ, 'src/assets/nosotros')).filter((f) => f.startsWith('familia-')).sort((a, b) => parseInt(a.slice(8)) - parseInt(b.slice(8)));
    fotos = [];
    for (const f of archivos) fotos.push(await asset(`src/assets/nosotros/${f}`));
  }
  const fam = texto('familia');
  const de = (campoViejo, clave) => (lleno(viejo?.[campoViejo]) ? viejo[campoViejo] : lleno(previoAjustes[clave]) ? previoAjustes[clave] : undefined);
  return [
    { _uid: randomUUID(), component: 'texto_con_foto', foto, texto: textoEs ?? '', texto__i18n__en: textoEn ?? '' },
    {
      _uid: randomUUID(), component: 'galeria_fotos',
      [fam.nombre]: de('titulo_familia', fam.nombre) ?? fam.es,
      [`${fam.nombre}__i18n__en`]: de('titulo_familia__i18n__en', `${fam.nombre}__i18n__en`) ?? fam.en,
      fotos: (fotos ?? []).filter(Boolean),
    },
  ];
}

async function nosotros() {
  const es = leerMd(path.join(RAIZ, 'src/content/paginas/nosotros.es.md'));
  const en = leerMd(path.join(RAIZ, 'src/content/paginas/nosotros.en.md'));
  const { story: ya } = await contenidoDe('nosotros');
  await guardar({
    name: 'Nosotros',
    slug: 'nosotros',
    content: {
      component: 'nosotros',
      titulo: es.data.titulo, titulo__i18n__en: en.data.titulo ?? '',
      descripcion: es.data.descripcion ?? '', descripcion__i18n__en: en.data.descripcion ?? '',
      secciones: await seccionesNosotros(null),
      seo: ya?.content?.seo ?? [],
    },
  });
  console.log('✓ Página Nosotros');
}

/** Contenido actual de un story (o {} si no existe). */
async function contenidoDe(fullSlug) {
  const ya = await buscar(fullSlug);
  return ya ? { story: (await mapi(`${S}/stories/${ya.id}`)).story } : { story: null };
}
const lleno = (v) => v !== '' && v !== null && v !== undefined && !(v?.fieldtype === 'asset' && !v.filename) && !(Array.isArray(v) && !v.length);

async function ajustes() {
  // Los textos ya editados en Storyblok se respetan: solo se rellenan los campos nuevos y se quitan los que ya no se usan.
  const { story: ya } = await contenidoDe('ajustes');
  const previo = ya?.content ?? {};
  const content = { component: 'ajustes' };
  for (const x of textosAjustes()) {
    content[x.nombre] = lleno(previo[x.nombre]) ? previo[x.nombre] : x.es;
    if (!x.sinTraducir) content[`${x.nombre}__i18n__en`] = lleno(previo[`${x.nombre}__i18n__en`]) ? previo[`${x.nombre}__i18n__en`] : x.en;
  }
  content.og_defecto = lleno(previo.og_defecto) ? previo.og_defecto : await asset('public/og.jpg');
  content.noindex_todo = !!previo.noindex_todo;
  content.org_redes = previo.org_redes ?? '';
  content.org_temas = lleno(previo.org_temas) ? previo.org_temas : ['Ópera', 'Opera', 'Música clásica', 'Artist management'].join('\n');
  await guardar({ name: 'Textos y ajustes comunes', slug: 'ajustes', content, fullSlug: 'ajustes' });
  if (ya && ya.path !== '/') await mapi(`${S}/stories/${ya.id}`, { method: 'PUT', body: { story: { path: '/' }, publish: 1 } });
  console.log('✓ Textos y ajustes comunes');
  return previo;
}

/** Valor de un campo de texto: lo ya editado (en la propia página o en los antiguos ajustes) o el del repo. */
function valoresTexto(x, previo) {
  return {
    [x.nombre]: lleno(previo[x.nombre]) ? previo[x.nombre] : x.es,
    [`${x.nombre}__i18n__en`]: lleno(previo[`${x.nombre}__i18n__en`]) ? previo[`${x.nombre}__i18n__en`] : x.en,
  };
}

/** Bloque de sección nuevo, con los textos que ya hubiera. */
async function seccionNueva(tipo, previo) {
  if (tipo === 'criticas_artista') return gruposDeCriticas();
  const b = { _uid: randomUUID(), component: tipo };
  for (const c of SECCIONES[tipo].claves) {
    if (c === '@carrusel') b.artistas = previo.carrusel ?? [];
    else if (!ESPECIALES[c]) Object.assign(b, valoresTexto(texto(c), previo));
  }
  return [b];
}

/** Cada página es una lista de secciones. Si ya tiene secciones se respetan; si no, se crean con lo editado hasta ahora. */
async function paginas(previoAjustes) {
  for (const [clave, p] of Object.entries(PAGINAS)) {
    let parent_id = 0;
    let ya = null;
    if (p.carpeta) {
      const carp = await buscar(p.carpeta);
      parent_id = carp.id;
      const { stories } = await mapi(`${S}/stories?with_parent=${carp.id}&per_page=100`);
      ya = stories.find((x) => x.is_startpage);
      if (ya) ya = (await mapi(`${S}/stories/${ya.id}`)).story;
    } else {
      ya = (await contenidoDe(p.story)).story;
    }
    const previo = { ...previoAjustes, ...(ya?.content ?? {}) };
    const content = { component: p.componente };
    if (Array.isArray(ya?.content?.secciones) && ya.content.secciones.length) content.secciones = ya.content.secciones;
    else {
      content.secciones = [];
      for (const tipo of p.secciones) content.secciones.push(...(await seccionNueva(tipo, previo)));
    }
    for (const c of p.seo) {
      if (c === '@og') {
        const viejo = previoAjustes[`og_${clave}`];
        content.og_imagen = lleno(ya?.content?.og_imagen) ? ya.content.og_imagen : lleno(viejo) ? viejo : null;
      } else Object.assign(content, valoresTexto(texto(c), previo));
    }
    const story = { name: p.nombre, content, path: p.ruta };
    if (ya) await mapi(`${S}/stories/${ya.id}`, { method: 'PUT', body: { story, publish: 1, force_update: 1 } });
    else await mapi(`${S}/stories`, { method: 'POST', body: { story: { ...story, slug: p.carpeta ? 'index' : p.story, parent_id, is_startpage: !!p.carpeta }, publish: 1 } });
    console.log(`✓ ${p.nombre}`);
  }

  // Nosotros: de campos sueltos a secciones (texto con foto + galería).
  const { story: nos } = await contenidoDe('nosotros');
  if (nos && !nos.content.secciones?.length) {
    const v = nos.content;
    const content = {
      component: 'nosotros', _uid: v._uid,
      titulo: v.titulo, titulo__i18n__en: v.titulo__i18n__en ?? '',
      descripcion: v.descripcion ?? '', descripcion__i18n__en: v.descripcion__i18n__en ?? '',
      secciones: await seccionesNosotros(v, previoAjustes),
      seo: v.seo ?? [],
    };
    await mapi(`${S}/stories/${nos.id}`, { method: 'PUT', body: { story: { content, path: 'nosotros/' }, publish: 1, force_update: 1 } });
    console.log('✓ Nosotros por secciones');
  }
}

await idioma();
await bloques();
if (process.env.SOLO_ESQUEMA) {
  // Actualiza bloques, páginas y textos nuevos sin tocar artistas, críticas ni el texto de Nosotros.
  await paginas(await ajustes());
  console.log('\nListo (solo esquema y textos nuevos).');
  process.exit(0);
}
await artistas(await carpeta('artistas', 'Artistas'));
await nosotros();
await paginas(await ajustes());
console.log('\nListo. Revisa el espacio en Storyblok.');
