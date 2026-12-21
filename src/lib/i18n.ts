import textos from './textos.json' with { type: 'json' };

export type Lang = 'es' | 'en';

/** Textos editados en Storyblok (src/lib/textos.json, lo escribe scripts/storyblok/bajar.mjs) por encima de los de este archivo. */
function mezclar<T>(base: T, extra: unknown): T {
  if (!extra || typeof extra !== 'object') return base;
  const out: any = { ...base };
  for (const [k, v] of Object.entries(extra)) {
    if (!(k in out)) continue;
    out[k] = Array.isArray(v) ? v : v && typeof v === 'object' ? mezclar(out[k], v) : typeof v === typeof out[k] ? v : out[k];
  }
  return out;
}


export const CONTACTO = mezclar({
  email: 'hola@artistsbcn.com',
  emailGeneral: 'hola@artistsbcn.com',
  telefono: '+34 636 903 506',
  telefonoHref: '+34636903506',
  ciudad: 'Barcelona',
  fundacion: 2010,
  fundadora: 'Concha Alhambra',
}, textos.contacto);

/** SEO global editable en Storyblok (ajustes, pestaña SEO). */
export const SEO = mezclar(
  {
    og: { defecto: '/og.jpg', inicio: '', artistas: '', criticas: '' },
    noindex_todo: false,
    redes: [] as string[],
    temas: ['Ópera', 'Opera', 'Música clásica', 'Artist management'],
    noindex_rutas: [] as string[],
  },
  (textos as any).seo,
);

export const CUERDAS = ['soprano', 'mezzosoprano', 'tenor', 'baritono', 'bajo-baritono', 'direccion'] as const;
export type Cuerda = (typeof CUERDAS)[number];

const es = {
  locale: 'es_ES',
  nav: { inicio: 'Inicio', artistas: 'Artistas', criticas: 'Críticas', nosotros: 'Nosotros' },
  menu: 'Principal',
  saltar: 'Saltar al contenido',
  otroIdioma: 'English',
  logo: 'artists.bcn management, inicio',
  marca: 'artists.bcn management',
  sector: 'Representación de artistas líricos y sinfónicos',
  claim: 'Acompañamos al talento. Construimos carreras.',
  heroSub:
    'Sopranos, mezzos, tenores, barítonos y dirección musical para teatros, festivales y orquestas. Desde Barcelona, al mundo, desde 2010.',
  verArtistas: 'Descubre a nuestros artistas',
  programando: '¿Estás programando una temporada?',
  programandoCorto: 'Para programadores',
  programandoTexto:
    'Te enviamos información, repertorio, vídeos y disponibilidad de cualquiera de nuestros artistas. Respondemos en menos de 48 horas.',
  solicitar: 'Solicitar información',
  llamar: 'Llamar',
  cifras: { artistas: 'artistas', cuerdas: 'cuerdas y dirección', criticas: 'críticas recientes', anios: 'años construyendo carreras' },
  nuestrasVoces: 'Nuestras voces',
  vocesIntro: 'Un elenco cuidado, voz a voz. Pasa por encima de cada retrato para conocerles.',
  todos: 'Todos',
  verTodos: 'Ver todos los artistas',
  dice: 'Lo que dice la crítica',
  leerMas: 'Leer todas las críticas',
  sobre: 'sobre',
  enLa: 'en',
  nosotrosTitulo: 'No somos sólo una agencia',
  nosotrosLeer: 'Conócenos',
  nosotrosResumen:
    'nace en Barcelona en {fundacion}, de la mano de {fundadora}. Desde el primer día trabajamos junto a cada artista, con cercanía y honestidad, porque creemos que una carrera se construye en equipo.',
  familia: 'Os presento a parte de mi familia… ¡Sois bienvenidos!',
  artistasTitulo: 'Artistas',
  artistasIntro: 'Voces y batutas que representamos en exclusiva o como agencia general. Elige una cuerda o recorre el elenco completo.',
  criticasTitulo: 'Críticas',
  criticasIntro: 'Lo que la prensa especializada escribe de nuestros artistas, producción a producción.',
  bio: 'Biografía',
  repertorio: 'Repertorio',
  videos: 'Vídeos',
  verVideo: 'Ver vídeo',
  criticasDe: 'Críticas',
  cv: 'Descargar CV',
  cvEn: 'CV en inglés',
  dossier: 'Solicitar dossier',
  web: 'Web oficial',
  masCuerda: 'Más voces de la cuerda',
  verMas: 'Ver más {cuerda}',
  anterior: 'Anterior',
  siguiente: 'Siguiente',
  volver: 'Todos los artistas',
  proximamente: 'Biografía próximamente.',
  notas: { espana: 'Representación en España', 'general-manager': 'General manager', opera: 'Representación en ópera' },
  cuerdas: {
    soprano: 'Soprano', mezzosoprano: 'Mezzosoprano', tenor: 'Tenor', baritono: 'Barítono', 'bajo-baritono': 'Bajo barítono', direccion: 'Dirección de orquesta',
  } as Record<Cuerda, string>,
  cuerdasPlural: {
    soprano: 'Sopranos', mezzosoprano: 'Mezzosopranos', tenor: 'Tenores', baritono: 'Barítonos', 'bajo-baritono': 'Bajos barítonos', direccion: 'Dirección de orquesta',
  } as Record<Cuerda, string>,
  pie: 'Representación artística',
  noEncontrada: 'Esta página no existe',
  noEncontradaTexto: 'Puede que el enlace haya cambiado. Vuelve al inicio o descubre a nuestros artistas.',
  volverInicio: 'Volver al inicio',
  meta: {
    home: 'artists.bcn · Agencia de representación de artistas líricos en Barcelona',
    homeDesc:
      'Agencia de management de cantantes de ópera y directores de orquesta en Barcelona desde 2010. Sopranos, mezzos, tenores, barítonos y bajos para teatros y festivales.',
    artistas: 'Artistas: cantantes de ópera y directores · artists.bcn',
    artistasDesc: 'Sopranos, mezzosopranos, tenores, barítonos, bajos barítonos y directores de orquesta representados por artists.bcn. Biografía, repertorio, vídeos y CV.',
    criticas: 'Críticas de prensa · artists.bcn',
    criticasDesc: 'Críticas recientes de nuestros artistas en el Teatro Real, el Liceu, el Teatro Colón y otros escenarios.',
  },
};

const en: typeof es = {
  locale: 'en_GB',
  nav: { inicio: 'Home', artistas: 'Artists', criticas: 'Reviews', nosotros: 'About us' },
  menu: 'Main',
  saltar: 'Skip to content',
  otroIdioma: 'Español',
  logo: 'artists.bcn management, home',
  marca: 'artists.bcn management',
  sector: 'Opera and concert artist management',
  claim: 'We stand by talent. We build careers.',
  heroSub:
    'Sopranos, mezzos, tenors, baritones and conductors for opera houses, festivals and orchestras. From Barcelona to the world, since 2010.',
  verArtistas: 'Meet our artists',
  programando: 'Are you programming a season?',
  programandoCorto: 'For programmers',
  programandoTexto:
    'We will send you information, repertoire, videos and availability for any of our artists. We reply within 48 hours.',
  solicitar: 'Request information',
  llamar: 'Call',
  cifras: { artistas: 'artists', cuerdas: 'voice types and conducting', criticas: 'recent reviews', anios: 'years building careers' },
  nuestrasVoces: 'Our voices',
  vocesIntro: 'A carefully chosen roster, voice by voice. Hover over each portrait to meet them.',
  todos: 'All',
  verTodos: 'See all artists',
  dice: 'What the critics say',
  leerMas: 'Read all reviews',
  sobre: 'on',
  enLa: 'at',
  nosotrosTitulo: 'More than an agency',
  nosotrosLeer: 'About us',
  nosotrosResumen:
    'was founded in Barcelona in {fundacion} by {fundadora}. From day one, we have worked side by side with every artist, with closeness and honesty, because we believe a career is built as a team.',
  familia: 'Meet some of my family… You’re all welcome!',
  artistasTitulo: 'Artists',
  artistasIntro: 'Singers and conductors we represent worldwide or as general management. Choose a voice type or browse the full roster.',
  criticasTitulo: 'Reviews',
  criticasIntro: 'What the specialist press writes about our artists, production by production.',
  bio: 'Biography',
  repertorio: 'Repertoire',
  videos: 'Videos',
  verVideo: 'Watch video',
  criticasDe: 'Reviews',
  cv: 'Download CV',
  cvEn: 'CV in Spanish',
  dossier: 'Request press kit',
  web: 'Official website',
  masCuerda: 'More voices',
  verMas: 'See more {cuerda}',
  anterior: 'Previous',
  siguiente: 'Next',
  volver: 'All artists',
  proximamente: 'Biography coming soon.',
  notas: { espana: 'Management in Spain', 'general-manager': 'General manager', opera: 'Opera management' },
  cuerdas: {
    soprano: 'Soprano', mezzosoprano: 'Mezzo-soprano', tenor: 'Tenor', baritono: 'Baritone', 'bajo-baritono': 'Bass-baritone', direccion: 'Conductor',
  },
  cuerdasPlural: {
    soprano: 'Sopranos', mezzosoprano: 'Mezzo-sopranos', tenor: 'Tenors', baritono: 'Baritones', 'bajo-baritono': 'Bass-baritones', direccion: 'Conductors',
  },
  pie: 'Artist management',
  noEncontrada: 'Page not found',
  noEncontradaTexto: 'The link may have changed. Go back home or meet our artists.',
  volverInicio: 'Back to home',
  meta: {
    home: 'artists.bcn · Opera singer & conductor management, Barcelona',
    homeDesc:
      'Barcelona-based management for opera singers and conductors since 2010. Sopranos, mezzos, tenors, baritones and bass-baritones for opera houses and festivals.',
    artistas: 'Artists: opera singers and conductors · artists.bcn',
    artistasDesc: 'Sopranos, mezzo-sopranos, tenors, baritones, bass-baritones and conductors managed by artists.bcn. Biography, repertoire, videos and CV.',
    criticas: 'Press reviews · artists.bcn',
    criticasDesc: 'Recent reviews of our artists at Teatro Real, Liceu, Teatro Colón and other stages.',
  },
};

export const t = { es: mezclar(es, textos.es), en: mezclar(en, textos.en) };

/** Rutas equivalentes en cada idioma. */
const RUTAS = {
  inicio: { es: '/', en: '/en/' },
  artistas: { es: '/artistas/', en: '/en/artists/' },
  criticas: { es: '/criticas/', en: '/en/reviews/' },
  nosotros: { es: '/nosotros/', en: '/en/about/' },
} as const;
export type Ruta = keyof typeof RUTAS;

export const ruta = (r: Ruta, lang: Lang) => RUTAS[r][lang];
export const rutaArtista = (slug: string, lang: Lang) => `${RUTAS.artistas[lang]}${slug}/`;
export const rutaCuerda = (c: Cuerda, lang: Lang) => `${RUTAS.artistas[lang]}#${c}`;

export const mailto = (asunto: string) => `mailto:${CONTACTO.email}?subject=${encodeURIComponent(asunto)}`;

export const formatoFecha = (d: Date, lang: Lang) =>
  d.toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export const youtubeId = (url: string) => {
  const m = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
  return m ? m[1] : null;
};

export const fechaCorta = (d: Date) => { const p = (n: number) => String(n).padStart(2, '0'); return `${p(d.getUTCDate())}.${p(d.getUTCMonth() + 1)}.${String(d.getUTCFullYear()).slice(2)}`; };
