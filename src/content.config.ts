import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const CUERDAS = ['soprano', 'mezzosoprano', 'tenor', 'baritono', 'bajo-baritono', 'direccion'] as const;

const artistas = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/artistas' }),
  schema: ({ image }) =>
    z.object({
      nombre: z.string({ error: 'Falta el nombre del artista' }),
      lineas_nombre: z.array(z.string()).optional(),
      cuerda: z.enum(CUERDAS, { error: `La cuerda debe ser una de: ${CUERDAS.join(', ')}` }),
      rol: z.string(),
      rol_en: z.string().optional(),
      nota: z.enum(['espana', 'general-manager', 'opera']).optional(),
      orden: z.number().default(100),
      retrato: image(),
      banner: image(),
      foco_banner: z.string().default('60% 35%'),
      videos: z.array(z.url({ error: 'Cada vídeo debe ser un enlace completo (https://…)' })).default([]),
      web: z.url().optional(),
      web_en: z.url().optional(),
      cv_es: z.string().optional(),
      cv_en: z.string().optional(),
      repertorio: z
        .array(z.object({ tipo: z.string(), tipo_en: z.string().optional(), obras: z.array(z.string()), sb: z.string().optional() }))
        .default([]),
      publicado: z.boolean().default(true),
      sb: z.string().optional(),
      seo: z
        .object({
          sb: z.string().optional(),
          titulo: z.string().optional(),
          titulo_en: z.string().optional(),
          descripcion: z.string().optional(),
          descripcion_en: z.string().optional(),
          imagen: image().optional(),
          noindex: z.boolean().default(false),
          canonical: z.url().optional(),
        })
        .optional(),
    }),
});

const bios_en = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/artistas/en' }),
  schema: z.object({ nombre: z.string().optional() }),
});

const criticas = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/criticas' }),
  schema: z.object({
    artista: reference('artistas'),
    medio: z.string(),
    autor: z.string().optional(),
    obra: z.string(),
    obra_en: z.string().optional(),
    teatro: z.string(),
    teatro_en: z.string().optional(),
    fecha: z.coerce.date({ error: 'La fecha debe tener formato AAAA-MM-DD' }),
    orden: z.number().default(100),
    destacada_home: z.boolean().default(false),
    destacada_ficha: z.boolean().default(false),
    en_pagina_criticas: z.boolean().default(true),
    resaltar: z.string().optional(),
    cita_es: z.string(),
    sb: z.string().optional(),
    cita_en: z.string().optional(),
  }),
});

const paginas = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/paginas' }),
  schema: ({ image }) =>
    z.object({
      titulo: z.string(),
      descripcion: z.string().optional(),
      seo_titulo: z.string().optional(),
      seo_descripcion: z.string().optional(),
      seo_imagen: image().optional(),
      noindex: z.boolean().default(false),
      canonical: z.url().optional(),
      sb: z.string().optional(),
    }),
});

export const collections = { artistas, bios_en, criticas, paginas };
