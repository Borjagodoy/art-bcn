import textos from './textos.json' with { type: 'json' };

/**
 * Atributos para el clic-para-editar del editor visual de Storyblok (equivalen a storyblokEditable).
 * Solo hacen algo dentro de Storyblok, donde se carga el bridge; para el resto de visitas son inertes.
 */
export function blok(sb?: string): Record<string, string> {
  if (!sb) return {};
  try {
    const d = JSON.parse(sb);
    return { 'data-blok-c': sb, 'data-blok-uid': `${d.id}-${d.uid}` };
  } catch {
    return {};
  }
}

/** Bloque "Textos y ajustes": cabecera, pie, portada y títulos de los listados. */
export const AJUSTES = blok((textos as { _sb?: string })._sb);
