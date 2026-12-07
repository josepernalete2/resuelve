import type { CategoriaProducto } from '../types/api';

const FALLBACKS_RECETA = {
  DESAYUNO:
    'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=900&q=80',
  ALMUERZO:
    'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=900&q=80',
  POSTRE:
    'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=900&q=80',
  CENA:
    'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=80',
  PASTA:
    'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=900&q=80',
  POLLO:
    'https://images.unsplash.com/photo-1604908554025-e477d54e85e0?auto=format&fit=crop&w=900&q=80',
  AREPA:
    'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=900&q=80',
};

/**
 * Devuelve siempre una imagen válida para una receta (prioriza imagenUrl de BD
 * y si falta o falla aplica fallback por categoría/plato).
 */
export function obtenerFotoReceta(
  nombre: string,
  imagenUrl?: string | null,
  forzarFallback = false,
): string {
  if (!forzarFallback && imagenUrl && imagenUrl.trim().length > 0) {
    return imagenUrl.trim();
  }
  const n = nombre.toLowerCase();
  if (n.includes('dulce') || n.includes('quesillo') || n.includes('postre') || n.includes('torta')) {
    return FALLBACKS_RECETA.POSTRE;
  }
  if (n.includes('arepa') && n.includes('perico')) return FALLBACKS_RECETA.DESAYUNO;
  if (n.includes('arepa') || n.includes('cachapa')) return FALLBACKS_RECETA.AREPA;
  if (n.includes('pasta') || n.includes('espagueti')) return FALLBACKS_RECETA.PASTA;
  if (n.includes('pollo')) return FALLBACKS_RECETA.POLLO;
  if (n.includes('sopa') || n.includes('cena')) return FALLBACKS_RECETA.CENA;
  if (n.includes('huevo') || n.includes('desayuno')) return FALLBACKS_RECETA.DESAYUNO;
  return FALLBACKS_RECETA.ALMUERZO;
}

/**
 * SVG data URI cálido como último respaldo offline garantizado (jamás cuadro vacío).
 */
export function obtenerSvgRespaldo(titulo: string): string {
  const inicial = (titulo.trim()[0] ?? '🍲').toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#EEF3EE"/><stop offset="50%" stop-color="#FAF7F2"/><stop offset="100%" stop-color="#FDF2EE"/></linearGradient></defs><rect width="800" height="500" fill="url(#g)"/><circle cx="400" cy="250" r="88" fill="#5C7C5E" fill-opacity="0.14"/><text x="400" y="275" font-family="Georgia,serif" font-size="76" font-weight="bold" fill="#5C7C5E" text-anchor="middle">${inicial}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const EMOJI_POR_CATEGORIA: Record<CategoriaProducto, string> = {
  ALIMENTOS: '🥩',
  ASEO_LIMPIEZA: '🫧',
  MASCOTAS: '🐶',
};
