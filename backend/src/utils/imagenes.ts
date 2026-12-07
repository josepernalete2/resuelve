import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { CategoriaProducto, EpocaReceta } from '@prisma/client';
import { AppError } from './errors';
import { normalizarNombre } from './units';

export type CategoriaVisualReceta =
  | 'DESAYUNO'
  | 'ALMUERZO'
  | 'POSTRE'
  | 'CENA';

const FALLBACKS_RECETA: Record<CategoriaVisualReceta, string> = {
  DESAYUNO:
    'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=900&q=80',
  ALMUERZO:
    'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=900&q=80',
  POSTRE:
    'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=900&q=80',
  CENA:
    'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=80',
};

const FALLBACKS_PLATO_ESPECIFICO: Array<{ keywords: string[]; url: string }> = [
  {
    keywords: ['pasta', 'espagueti', 'boloñesa', 'bolonesa', 'macarron'],
    url: 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=900&q=80',
  },
  {
    keywords: ['pollo'],
    url: 'https://images.unsplash.com/photo-1604908554025-e477d54e85e0?auto=format&fit=crop&w=900&q=80',
  },
  {
    keywords: ['arepa', 'perico'],
    url: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=900&q=80',
  },
  {
    keywords: ['cachapa', 'empanada', 'tequeno'],
    url: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=900&q=80',
  },
  {
    keywords: ['quesillo', 'torta', 'dulce', 'panqueca', 'postre', 'merienda'],
    url: FALLBACKS_RECETA.POSTRE,
  },
  {
    keywords: ['sopa', 'crema', 'caldo'],
    url: FALLBACKS_RECETA.CENA,
  },
];

const FALLBACKS_PRODUCTO: Record<CategoriaProducto, string> = {
  ALIMENTOS:
    'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80',
  ASEO_LIMPIEZA:
    'https://images.unsplash.com/photo-1583947215259-38e31be8751f?auto=format&fit=crop&w=600&q=80',
  MASCOTAS:
    'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=600&q=80',
};

export function inferirCategoriaVisualReceta(
  nombre: string,
  descripcion = '',
  epoca?: EpocaReceta,
): CategoriaVisualReceta {
  const texto = normalizarNombre(`${nombre} ${descripcion}`);

  if (
    texto.includes('dulce') ||
    texto.includes('postre') ||
    texto.includes('torta') ||
    texto.includes('quesillo') ||
    texto.includes('merienda') ||
    texto.includes('galleta') ||
    texto.includes('chocolate')
  ) {
    return 'POSTRE';
  }

  if (
    texto.includes('desayuno') ||
    texto.includes('arepa') ||
    texto.includes('perico') ||
    texto.includes('huevo') ||
    texto.includes('cachapa') ||
    texto.includes('empanada') ||
    texto.includes('panqueca')
  ) {
    return 'DESAYUNO';
  }

  if (
    texto.includes('cena') ||
    texto.includes('sopa') ||
    texto.includes('crema') ||
    texto.includes('liger') ||
    texto.includes('sandwich')
  ) {
    return 'CENA';
  }

  if (epoca === 'FAMILIAR' || epoca === 'NAVIDAD' || epoca === 'SEMANA_SANTA') {
    return 'ALMUERZO';
  }

  return 'ALMUERZO';
}

/**
 * Garantiza que toda receta tenga siempre una URL de imagen válida:
 * usa imagenUrl personalizada si existe, o asigna un fallback visual coherente
 * según el plato o su categoría (desayuno, almuerzo, postre, cena).
 */
export function resolverImagenReceta(receta: {
  imagenUrl?: string | null;
  nombre: string;
  descripcion?: string;
  epoca?: EpocaReceta;
}): string {
  if (receta.imagenUrl && receta.imagenUrl.trim().length > 0) {
    return receta.imagenUrl.trim();
  }

  const norm = normalizarNombre(receta.nombre);
  for (const item of FALLBACKS_PLATO_ESPECIFICO) {
    if (item.keywords.some((k) => norm.includes(k))) {
      return item.url;
    }
  }

  const cat = inferirCategoriaVisualReceta(
    receta.nombre,
    receta.descripcion,
    receta.epoca,
  );
  return FALLBACKS_RECETA[cat];
}

export function resolverImagenProducto(producto: {
  imagenUrl?: string | null;
  categoria: CategoriaProducto;
}): string {
  if (producto.imagenUrl && producto.imagenUrl.trim().length > 0) {
    return producto.imagenUrl.trim();
  }
  return FALLBACKS_PRODUCTO[producto.categoria];
}

const MIME_EXTENSION: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export interface SubirImagenInput {
  base64: string;
  mimeType: string;
  carpeta?: 'recetas' | 'productos';
  originUrl?: string;
}

/**
 * Sube una imagen optimizada a Supabase Storage cuando las variables
 * SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY están configuradas;
 * de lo contrario, la persiste localmente en /uploads para entorno local.
 */
export async function subirImagenOptimizada(
  input: SubirImagenInput,
): Promise<{ url: string; proveedor: 'supabase' | 'local' }> {
  const mime = input.mimeType?.toLowerCase().trim();
  const ext = MIME_EXTENSION[mime];
  if (!ext) {
    throw new AppError(
      400,
      'Formato de imagen no soportado. Usa JPG, PNG o WEBP.',
    );
  }

  const limpioBase64 = input.base64.replace(/^data:image\/\w+;base64,/, '');
  const buffer = Buffer.from(limpioBase64, 'base64');

  if (buffer.length === 0) {
    throw new AppError(400, 'El archivo de imagen está vacío.');
  }
  if (buffer.length > 5 * 1024 * 1024) {
    throw new AppError(
      400,
      'La imagen supera el límite de 5 MB. Intenta con una foto más ligera.',
    );
  }

  const carpeta = input.carpeta === 'productos' ? 'productos' : 'recetas';
  const nombreUnico = `${carpeta}/${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;

  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.SUPABASE_ANON_KEY?.trim();
  const bucket = process.env.SUPABASE_STORAGE_BUCKET?.trim() || 'resuelve-media';

  if (supabaseUrl && supabaseKey) {
    const endpoint = `${supabaseUrl.replace(/\/$/, '')}/storage/v1/object/${bucket}/${nombreUnico}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${supabaseKey}`,
        apikey: supabaseKey,
        'Content-Type': mime,
        'x-upsert': 'true',
      },
      body: buffer,
    });

    if (!res.ok) {
      const detalle = await res.text().catch(() => '');
      throw new AppError(
        502,
        `No se pudo subir la imagen a Supabase Storage (${res.status}).`,
        detalle,
      );
    }

    const publicUrl = `${supabaseUrl.replace(/\/$/, '')}/storage/v1/object/public/${bucket}/${nombreUnico}`;
    return { url: publicUrl, proveedor: 'supabase' };
  }

  // Fallback local automático en /backend/uploads
  const uploadsRoot = path.resolve(process.cwd(), 'uploads', carpeta);
  await fs.mkdir(uploadsRoot, { recursive: true });
  const archivoNombre = path.basename(nombreUnico);
  await fs.writeFile(path.join(uploadsRoot, archivoNombre), buffer);

  const prefijo = input.originUrl ? input.originUrl.replace(/\/$/, '') : '';
  return {
    url: `${prefijo}/uploads/${carpeta}/${archivoNombre}`,
    proveedor: 'local',
  };
}
