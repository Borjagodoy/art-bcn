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
      if (ruta.length === 0 && SIN_USO.has(k)) continue;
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

/** Textos de i18n.ts que la web ya no usa: no se llevan a Storyblok. */
const SIN_USO = new Set(['heroSub', 'programando', 'programandoCorto', 'programandoTexto', 'solicitar', 'llamar', 'cifras', 'vocesIntro', 'todos', 'sobre', 'enLa', 'dossier', 'masCuerda', 'anterior', 'siguiente', 'volver', 'marca', 'cvEn']);

/** Nombre visible de cada texto en Storyblok. */
const ETIQUETAS = {
  'nav.inicio': 'Menú · Inicio', 'nav.artistas': 'Menú · Artistas', 'nav.criticas': 'Menú · Críticas', 'nav.nosotros': 'Menú · Nosotros',
  menu: 'Nombre del menú (lectores de pantalla)', saltar: 'Enlace "saltar al contenido"', otroIdioma: 'Enlace al otro idioma', logo: 'Texto alternativo del logo',
  pie: 'Pie · texto legal', sector: 'Descripción de la agencia (para Google)',
  'contacto.email': 'Email', 'contacto.emailGeneral': 'Email general', 'contacto.telefono': 'Teléfono (como se ve)', 'contacto.telefonoHref': 'Teléfono (solo números, para llamar)', 'contacto.ciudad': 'Ciudad', 'contacto.fundadora': 'Fundadora',
  bio: 'Título "Biografía"', repertorio: 'Título "Repertorio"', videos: 'Título "Vídeos"', verVideo: 'Botón "Ver vídeo"', criticasDe: 'Título "Críticas"', cv: 'Enlace "Descargar CV"', web: 'Enlace "Web oficial"', verMas: 'Enlace "Ver más…" ({cuerda} = la cuerda)', proximamente: 'Texto si no hay biografía',
  'notas.espana': 'Nota · Representación en España', 'notas.general-manager': 'Nota · General manager', 'notas.opera': 'Nota · Representación en ópera',
  noEncontrada: 'Título', noEncontradaTexto: 'Texto', volverInicio: 'Botón "Volver al inicio"', verArtistas: 'Botón "Descubre a nuestros artistas"',
  claim: 'Frase principal', nuestrasVoces: 'Título del carrusel', verTodos: 'Enlace "Ver todos los artistas"', dice: 'Título de las críticas', leerMas: 'Enlace "Leer todas las críticas"',
  nosotrosTitulo: 'Frase destacada', nosotrosResumen: 'Texto ({fundacion} y {fundadora} se rellenan solos)', nosotrosLeer: 'Enlace "Conócenos"',
  artistasTitulo: 'Título', artistasIntro: 'Introducción', criticasTitulo: 'Título', criticasIntro: 'Introducción', familia: 'Título',
  'meta.home': 'Título para Google', 'meta.homeDesc': 'Descripción para Google', 'meta.artistas': 'Título para Google', 'meta.artistasDesc': 'Descripción para Google', 'meta.criticas': 'Título para Google', 'meta.criticasDesc': 'Descripción para Google',
};
const etiqueta = (ruta) => ETIQUETAS[ruta.join('.')] ?? (ruta[0] === 'cuerdas' ? `Cuerda · ${t.es.cuerdas[ruta[1]]}` : ruta[0] === 'cuerdasPlural' ? `Cuerda en plural · ${t.es.cuerdasPlural[ruta[1]]}` : ruta.join(' · '));

/**
 * Bloques de sección: cada página de la web está hecha de una lista de secciones que se editan,
 * se reordenan y se quitan desde Storyblok. Las claves normales son textos de i18n.ts; las que empiezan
 * por @ son campos especiales (ver ESPECIALES). El diseño de cada sección no cambia.
 */
export const SECCIONES = {
  portada: { nombre: 'Portada', icono: 'block-image', claves: ['claim'] },
  carrusel_artistas: { nombre: 'Carrusel de artistas', icono: 'block-carousel', claves: ['nuestrasVoces', 'verTodos', '@carrusel'] },
  criticas_destacadas: { nombre: 'Críticas destacadas', icono: 'block-quote', claves: ['dice', 'leerMas'] },
  resumen_nosotros: { nombre: 'Resumen de Nosotros', icono: 'block-text-c', claves: ['nosotrosTitulo', 'nosotrosResumen', 'nosotrosLeer'] },
  cabecera_artistas: { nombre: 'Cabecera', icono: 'block-text-c', claves: ['artistasTitulo', 'artistasIntro'] },
  cabecera_criticas: { nombre: 'Cabecera', icono: 'block-text-c', claves: ['criticasTitulo', 'criticasIntro'] },
  criticas_artista: { nombre: 'Artista y sus críticas', icono: 'block-quote', claves: ['@artista', '@criticas'] },
  texto_con_foto: { nombre: 'Texto con foto', icono: 'block-image', claves: ['@foto', '@texto'] },
  galeria_fotos: { nombre: 'Galería de fotos', icono: 'block-image', claves: ['familia', '@fotos'] },
};

/**
 * Páginas de la web. secciones: las que se pueden añadir, en su orden por defecto.
 * story: slug completo (la de artistas es la página de inicio de su carpeta).
 */
export const PAGINAS = {
  inicio: {
    componente: 'pagina_inicio', nombre: 'Inicio', story: 'inicio', ruta: '/',
    secciones: ['portada', 'carrusel_artistas', 'criticas_destacadas', 'resumen_nosotros'],
    seo: ['meta.home', 'meta.homeDesc', '@og'],
  },
  artistas: {
    componente: 'pagina_artistas', nombre: 'Página de artistas', story: 'artistas/', carpeta: 'artistas', ruta: 'artistas/',
    secciones: ['cabecera_artistas'],
    seo: ['meta.artistas', 'meta.artistasDesc', '@og'],
  },
  criticas: {
    componente: 'pagina_criticas', nombre: 'Críticas', story: 'criticas', ruta: 'criticas/',
    secciones: ['cabecera_criticas', 'criticas_artista'],
    seo: ['meta.criticas', 'meta.criticasDesc', '@og'],
  },
};
/** Secciones de la página Nosotros (tiene además título, descripción y su bloque SEO). */
export const SECCIONES_NOSOTROS = ['texto_con_foto', 'galeria_fotos'];

/** Pestañas de "Textos y ajustes": solo lo común a toda la web. */
const PESTANAS_AJUSTES = {
  'Menú y cabecera': (r) => ['nav', 'menu', 'saltar', 'otroIdioma', 'logo'].includes(r[0]),
  'Pie y contacto': (r) => ['pie', 'sector', 'contacto'].includes(r[0]),
  'Fichas de artista': (r) => ['bio', 'repertorio', 'videos', 'verVideo', 'criticasDe', 'cv', 'web', 'verMas', 'proximamente', 'notas', 'cuerdas', 'cuerdasPlural'].includes(r[0]),
  'Página no encontrada': (r) => ['noEncontrada', 'noEncontradaTexto', 'volverInicio', 'verArtistas'].includes(r[0]),
};

const enPagina = new Set([...Object.values(SECCIONES).flatMap((x) => x.claves), ...Object.values(PAGINAS).flatMap((p) => p.seo)]);
/** Textos que se editan en "Textos y ajustes". */
export const textosAjustes = () => textosPlanos().filter((x) => !enPagina.has(x.ruta.join('.')));
/** Texto concreto por clave ("meta.home"). */
export const texto = (clave) => textosPlanos().find((x) => x.ruta.join('.') === clave);

const campoTexto = (x, pos) => ({
  type: x.es.length > 90 ? 'textarea' : 'text',
  display_name: etiqueta(x.ruta),
  translatable: !x.sinTraducir,
  required: true,
  default_value: x.es,
  pos,
});

export const ESPECIALES = {
  '@carrusel': { nombre: 'artistas', def: { type: 'options', source: 'internal_stories', folder_slug: 'artistas/', display_name: 'Artistas del carrusel, en orden (vacío = todos, alternando voces)' } },
  '@artista': { nombre: 'artista', def: { type: 'option', source: 'internal_stories', folder_slug: 'artistas/', required: true, display_name: 'Artista' } },
  '@criticas': { nombre: 'criticas', def: { type: 'bloks', restrict_components: true, component_whitelist: ['critica'], display_name: 'Críticas (en el orden en que salen)' } },
  '@texto': { nombre: 'texto', def: { type: 'markdown', required: true, translatable: true, rich_markdown: false, display_name: 'Texto' } },
  '@foto': { nombre: 'foto', def: { type: 'asset', filetypes: ['images'], required: true, display_name: 'Foto' } },
  '@fotos': { nombre: 'fotos', def: { type: 'multiasset', filetypes: ['images'], display_name: 'Fotos' } },
  '@og': { nombre: 'og_imagen', def: { type: 'asset', filetypes: ['images'], display_name: 'Imagen al compartir en redes (1200×630)' } },
};

/** Campos de una lista de claves (textos de i18n.ts o especiales), con su posición. */
function camposDe(claves, pos = 0) {
  const out = [];
  for (const c of claves) {
    if (ESPECIALES[c]) { out.push([ESPECIALES[c].nombre, { ...ESPECIALES[c].def, pos: pos++ }]); continue; }
    const x = texto(c);
    if (x) out.push([x.nombre, campoTexto(x, pos++)]);
  }
  return out;
}

function esquemaConPestanas(pestanas) {
  const esquema = {};
  let pos = 0;
  for (const [nombre, claves] of Object.entries(pestanas)) {
    const campos = camposDe(claves);
    esquema[`tab_${campo([nombre])}`] = { type: 'tab', display_name: nombre, keys: campos.map(([k]) => k), pos: pos++ };
    for (const [k, v] of campos) esquema[k] = { ...v, pos: pos++ };
  }
  return esquema;
}

const campoSecciones = (lista, pos) => ({
  type: 'bloks', restrict_components: true, component_whitelist: lista, pos,
  display_name: 'Secciones de la página (arrastra para cambiar el orden)',
});

const opciones = (lista) => lista.map((v) => ({ name: t.es.cuerdas[v] ?? v, value: v }));

const campoSeo = (pos) => ({
  seo: { type: 'bloks', restrict_components: true, component_whitelist: ['seo'], maximum: 1, pos, display_name: 'SEO (opcional)' },
});

/** Esquema de bloques de Storyblok. Cada clave es un componente. */
export function componentes() {
  const pestanas = {};
  for (const x of textosAjustes()) {
    const tab = Object.entries(PESTANAS_AJUSTES).find(([, f]) => f(x.ruta))?.[0] ?? 'Otros textos';
    (pestanas[tab] ??= []).push(x.ruta.join('.'));
  }
  const esquemaAjustes = esquemaConPestanas(pestanas);
  let pos = 1000;
  const seoGlobal = {
    og_defecto: { type: 'asset', filetypes: ['images'], display_name: 'Imagen para redes por defecto (1200×630)' },
    noindex_todo: { type: 'boolean', display_name: 'Ocultar TODA la web en Google (para pruebas)' },
    org_redes: { type: 'textarea', display_name: 'Perfiles de la agencia en redes (un enlace por línea, para Google)' },
    org_temas: { type: 'textarea', display_name: 'Temas de la agencia para Google (uno por línea)' },
  };
  esquemaAjustes.tab_seo_general = { type: 'tab', display_name: 'SEO general', keys: Object.keys(seoGlobal), pos: pos++ };
  for (const [k, v] of Object.entries(seoGlobal)) esquemaAjustes[k] = { ...v, pos: pos++ };

  const paginas = Object.values(PAGINAS).map((p) => {
    const seo = camposDe(p.seo, 3);
    return {
      name: p.componente,
      display_name: p.nombre,
      is_root: true,
      is_nestable: false,
      grupo: 'Páginas',
      schema: {
        tab_contenido: { type: 'tab', display_name: 'Contenido', keys: ['secciones'], pos: 0 },
        secciones: campoSecciones(p.secciones, 1),
        tab_seo: { type: 'tab', display_name: 'SEO', keys: seo.map(([k]) => k), pos: 2 },
        ...Object.fromEntries(seo),
      },
    };
  });
  const secciones = Object.entries(SECCIONES).map(([name, x]) => ({
    name,
    display_name: x.nombre,
    is_root: false,
    is_nestable: true,
    grupo: 'Secciones de página',
    icon: x.icono,
    preview_field: camposDe(x.claves).find(([, v]) => v.type === 'text')?.[0],
    schema: Object.fromEntries(camposDe(x.claves)),
  }));

  return [
    ...paginas,
    ...secciones,
    {
      name: 'artista',
      display_name: 'Artista',
      grupo: 'Páginas',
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
      grupo: 'Partes de un bloque',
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
      grupo: 'Partes de un bloque',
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
      grupo: 'Partes de un bloque',
      display_name: 'Crítica',
      is_root: false,
      is_nestable: true,
      preview_field: 'medio',
      schema: {
        medio: { type: 'text', required: true, pos: 1, display_name: 'Medio' },
        autor: { type: 'text', pos: 2, display_name: 'Autor de la crítica' },
        obra: { type: 'text', required: true, translatable: true, pos: 3, display_name: 'Obra' },
        teatro: { type: 'text', required: true, translatable: true, pos: 4, display_name: 'Teatro' },
        fecha: { type: 'datetime', disable_time: true, required: true, pos: 5, display_name: 'Fecha' },
        cita: { type: 'textarea', required: true, translatable: true, pos: 6, display_name: 'Cita' },
        resaltar: { type: 'text', pos: 7, display_name: 'Texto en negrita (si no es el nombre del artista)' },
        destacada_home: { type: 'boolean', pos: 9, display_name: 'Sale en la portada' },
        destacada_ficha: { type: 'boolean', pos: 10, display_name: 'Destacada en la ficha del artista' },
        en_pagina_criticas: { type: 'boolean', pos: 11, display_name: 'Sale en la página de críticas', default_value: 'true' },
      },
    },
    {
      name: 'nosotros',
      display_name: 'Nosotros',
      grupo: 'Páginas',
      is_root: true,
      is_nestable: false,
      preview_field: 'titulo',
      schema: {
        titulo: { type: 'text', required: true, translatable: true, pos: 0, display_name: 'Título' },
        descripcion: { type: 'textarea', translatable: true, pos: 1, display_name: 'Descripción para Google' },
        secciones: campoSecciones(SECCIONES_NOSOTROS, 2),
        ...campoSeo(3),
      },
    },
    {
      name: 'ajustes',
      display_name: 'Textos y ajustes comunes',
      grupo: 'Páginas',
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
