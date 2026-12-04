import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { CUERDAS, type Cuerda, type Lang } from './i18n';

export type Artista = CollectionEntry<'artistas'>;
export type Critica = CollectionEntry<'criticas'>;

export async function getArtistas() {
  const todos = await getCollection('artistas', ({ data }) => data.publicado);
  return todos.sort(
    (a, b) => CUERDAS.indexOf(a.data.cuerda) - CUERDAS.indexOf(b.data.cuerda) || a.data.orden - b.data.orden,
  );
}

export async function getCriticas() {
  const todas = await getCollection('criticas');
  return todas.sort((a, b) => a.data.orden - b.data.orden);
}

export async function bioDe(a: Artista, lang: Lang) {
  if (lang === 'en') {
    const en = await getEntry('bios_en', a.id);
    if (en?.body?.trim()) return en.body;
  }
  return a.body ?? '';
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Markdown mínimo de las bios: párrafos, *cursiva* y el nombre del artista en negrita la primera vez. */
export function bioHtml(texto: string, nombre: string) {
  let hecho = false;
  return texto
    .trim()
    .split(/\n\s*\n/)
    .map((p) => {
      let h = esc(p.trim()).replace(/\*([^*]+)\*/g, '<i>$1</i>');
      if (!hecho && h.includes(nombre)) {
        h = h.replace(nombre, `<b>${nombre}</b>`);
        hecho = true;
      }
      return `<p>${h}</p>`;
    })
    .join('');
}

/** Primera frase de la bio, para meta descriptions. */
export function resumen(texto: string, max = 155) {
  const limpio = texto.replace(/\*/g, '').replace(/\s+/g, ' ').trim();
  if (limpio.length <= max) return limpio;
  const corte = limpio.slice(0, max);
  return corte.slice(0, corte.lastIndexOf(' ')) + '…';
}

export function citaHtml(c: Critica, a: Artista | undefined, lang: Lang) {
  const t = lang === 'en' && c.data.cita_en ? c.data.cita_en : c.data.cita_es;
  const n = [c.data.resaltar, a?.data.nombre].find((x) => x && t.includes(x));
  const h = esc(t);
  return n ? h.replace(esc(n), `<b>${esc(n)}</b>`) : h;
}

export const obraDe = (c: Critica, lang: Lang) => (lang === 'en' && c.data.obra_en) || c.data.obra;
export const teatroDe = (c: Critica, lang: Lang) => (lang === 'en' && c.data.teatro_en) || c.data.teatro;

/** "Título (Rol)" -> partes para pintar el repertorio. */
export function obraPartes(o: string) {
  const m = o.match(/^(.*?)\s*\((.*)\)$/);
  if (m) return { titulo: m[1], extra: m[2], tipo: 'rol' as const };
  const n = o.replace(/^\*(.+)\*(.*)$/, '$1|$2').split(/\|/);
  if (n.length === 2) return { titulo: n[0], extra: n[1].replace(/^,\s*/, ''), tipo: 'autor' as const };
  const k = o.match(/^(.*?),\s*(.*)$/);
  if (k) return { titulo: k[1], extra: k[2], tipo: 'autor' as const };
  return { titulo: o, extra: '', tipo: 'rol' as const };
}

export const porCuerda = (artistas: Artista[]) =>
  CUERDAS.map((c) => ({ cuerda: c as Cuerda, lista: artistas.filter((a) => a.data.cuerda === c) })).filter(
    (g) => g.lista.length,
  );

/** Alterna voces femeninas y masculinas para el muro de retratos. */
export function mezcla(artistas: Artista[]) {
  const W = artistas.filter((x) => x.data.cuerda === 'soprano' || x.data.cuerda === 'mezzosoprano');
  const M = artistas.filter((x) => !W.includes(x));
  const o: Artista[] = [];
  let i = 0, j = 0;
  while (i < W.length || j < M.length) {
    if (j >= M.length || (i < W.length && (i + 0.5) / W.length <= (j + 0.5) / M.length + 1e-4)) o.push(W[i++]);
    else o.push(M[j++]);
  }
  return o;
}
