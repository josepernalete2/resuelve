import { Producto } from '@prisma/client';
import { normalizarNombre } from './units';

const STOPWORDS = new Set([
  'de',
  'del',
  'la',
  'las',
  'el',
  'los',
  'en',
  'para',
  'con',
  'sin',
  'tipo',
]);

/**
 * Grupos de sinónimos culinarios venezolanos deterministas.
 * Cualquier término dentro del mismo grupo se reconoce como equivalente.
 */
const GRUPOS_SINONIMOS: string[][] = [
  ['harina pan', 'harina de maiz', 'harina maiz', 'harina precocida', 'harina maiz blanco'],
  ['caraotas', 'caraotas negras', 'frijoles negros', 'porotos negros'],
  ['cambur', 'banana', 'banano', 'platano dulce'],
  ['lechosa', 'papaya'],
  ['auyama', 'calabaza', 'zapallo'],
  ['pimenton', 'pimiento', 'morron', 'chile dulce'],
  ['aji dulce', 'aji criollo', 'ajies dulces'],
  ['cebollin', 'cebolla en rama', 'cebolla larga', 'cebolla verde'],
  ['cilantro', 'culantro', 'cilantro fresco'],
  ['carne molida', 'carne de res molida', 'picadillo', 'res molida'],
  ['carne para mechar', 'falda de res', 'carne mechada'],
  ['pollo', 'presas de pollo', 'pechuga de pollo', 'muslos de pollo'],
  ['queso', 'queso blanco', 'queso llanero', 'queso duro', 'queso rallado'],
  ['mantequilla', 'margarina'],
  ['aceite', 'aceite vegetal', 'aceite de maiz', 'aceite de girasol'],
  ['huevo', 'huevos', 'huevos de gallina', 'carton de huevos'],
  ['pasta', 'espagueti', 'spaghetti', 'pasta corta', 'pasta larga', 'macarrones'],
  ['papel toilette', 'papel higienico', 'papel de bano'],
  ['perrarina', 'comida de perro', 'alimento para perro'],
  ['gatarina', 'comida de gato', 'alimento para gato'],
];

/**
 * Tabla determinista de sustitutos culinarios cuando un ingrediente falta,
 * no le gusta a un miembro o causa alergia.
 */
export const TABLA_SUSTITUTOS: Record<string, string[]> = {
  cebolla: ['cebollín', 'ajoporro (puerro)', 'ajo picado'],
  tomate: ['pasta de tomate diluida', 'pimentón rojo licuado'],
  queso: ['aguacate en trozos', 'tofu firme con sal (sin lactosa)'],
  leche: ['leche de almendras o coco', 'agua tibia (en masas)'],
  huevo: ['queso asado o aguacate (para relleno)', 'semillas de chía hidratadas (en mezclas)'],
  'carne molida': ['caraotas negras guisadas', 'lentejas', 'pollo desmechado'],
  pollo: ['carne molida', 'atún o sardinas', 'caraotas negras'],
  pasta: ['arroz blanco', 'arepas asadas', 'plátano sancochado'],
  arroz: ['pasta corta', 'yuca sancochada', 'arepas'],
  'harina pan': ['yuca cocida amasada', 'plátano verde rallado', 'arroz'],
  mantequilla: ['aceite vegetal', 'aguacate pisado'],
  aceite: ['mantequilla o margarina', 'caldo o agua para sofreír'],
};

const MAPA_SINONIMO_CANONICO = new Map<string, string>();
for (const grupo of GRUPOS_SINONIMOS) {
  const canonico = normalizarTextoBusqueda(grupo[0]);
  for (const variante of grupo) {
    MAPA_SINONIMO_CANONICO.set(normalizarTextoBusqueda(variante), canonico);
  }
}

export function singularizarPalabra(palabra: string): string {
  if (palabra.length <= 3) return palabra;
  if (palabra.endsWith('ces')) {
    return `${palabra.slice(0, -3)}z`; // nueces -> nuez
  }
  if (
    palabra.endsWith('es') &&
    !/[aeiou]$/.test(palabra.slice(0, -2))
  ) {
    return palabra.slice(0, -2); // limones -> limon, ajies -> aji
  }
  if (palabra.endsWith('s') && !palabra.endsWith('ss')) {
    return palabra.slice(0, -1); // huevos -> huevo, tomates -> tomate
  }
  return palabra;
}

export function normalizarTextoBusqueda(texto: string): string {
  const base = normalizarNombre(texto)
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!base) return '';

  const tokens = base
    .split(' ')
    .filter((t) => t.length > 0 && !STOPWORDS.has(t))
    .map(singularizarPalabra);

  return tokens.join(' ');
}

export function obtenerClaveCanonica(texto: string): string {
  const norm = normalizarTextoBusqueda(texto);
  return MAPA_SINONIMO_CANONICO.get(norm) ?? norm;
}

/**
 * Plegado fonético español determinista para tolerar errores comunes
 * de escritura en cocina (ej. "ceboya" <-> "cebolla", "auyama" <-> "ahuyama",
 * "bainilla" <-> "vainilla", "cilandro" / "zahanoria").
 */
export function normalizarFoneticoEspanol(texto: string): string {
  return normalizarTextoBusqueda(texto)
    .replace(/ll/g, 'y')
    .replace(/v/g, 'b')
    .replace(/z/g, 's')
    .replace(/c([ei])/g, 's$1')
    .replace(/qu([ei])/g, 'k$1')
    .replace(/h/g, '');
}

/**
 * Distancia de edición de Levenshtein determinista O(n*m) para nombres cortos.
 */
export function distanciaLevenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const costo = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + costo,
      );
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }

  return prev[b.length];
}

export function similitudTexto(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  return 1 - distanciaLevenshtein(a, b) / maxLen;
}

export type TipoCoincidencia =
  | 'ID_EXACTO'
  | 'NOMBRE_EXACTO'
  | 'ALIAS'
  | 'PLURAL_NORMALIZADO'
  | 'SINONIMO'
  | 'SUBCADENA_TOKEN'
  | 'FUZZY';

export interface ResultadoMatchProducto {
  producto: Producto;
  puntaje: number;
  tipo: TipoCoincidencia;
}

/**
 * Busca el mejor producto del inventario para un ingrediente dado,
 * evaluando en orden de precisión:
 * 1. productoId directo (1.0)
 * 2. Nombre exacto normalizado (1.0)
 * 3. Alias explícito del producto (0.98)
 * 4. Singularización / tokens sin stopwords (0.95)
 * 5. Grupo de sinónimos venezolanos (0.92)
 * 6. Contención de tokens principales >= 4 letras (0.86)
 * 7. Similitud Levenshtein >= 0.82 para tolerar errores tipográficos (0.82-0.90)
 */
export function buscarMejorProductoParaIngrediente(
  ingrediente: { productoId?: string | null; nombreIngrediente: string },
  productos: Producto[],
): ResultadoMatchProducto | null {
  if (productos.length === 0) return null;

  if (ingrediente.productoId) {
    const directo = productos.find((p) => p.id === ingrediente.productoId);
    if (directo) {
      return { producto: directo, puntaje: 1.0, tipo: 'ID_EXACTO' };
    }
  }

  const rawNorm = normalizarNombre(ingrediente.nombreIngrediente);
  const busqNorm = normalizarTextoBusqueda(ingrediente.nombreIngrediente);
  const busqCanon = obtenerClaveCanonica(ingrediente.nombreIngrediente);
  const busqFonetico = normalizarFoneticoEspanol(ingrediente.nombreIngrediente);
  if (!rawNorm && !busqNorm) return null;

  let mejor: ResultadoMatchProducto | null = null;

  const considerar = (
    producto: Producto,
    puntaje: number,
    tipo: TipoCoincidencia,
  ) => {
    if (!mejor || puntaje > mejor.puntaje) {
      mejor = { producto, puntaje, tipo };
    }
  };

  for (const prod of productos) {
    const prodRaw = normalizarNombre(prod.nombre);
    if (prodRaw === rawNorm) {
      return { producto: prod, puntaje: 1.0, tipo: 'NOMBRE_EXACTO' };
    }

    const aliases = Array.isArray(prod.aliases) ? prod.aliases : [];
    for (const alias of aliases) {
      const aliasRaw = normalizarNombre(alias);
      const aliasBusq = normalizarTextoBusqueda(alias);
      if (aliasRaw === rawNorm || (aliasBusq && aliasBusq === busqNorm)) {
        considerar(prod, 0.98, 'ALIAS');
      }
    }

    const prodBusq = normalizarTextoBusqueda(prod.nombre);
    if (prodBusq && prodBusq === busqNorm) {
      considerar(prod, 0.95, 'PLURAL_NORMALIZADO');
      continue;
    }

    const prodCanon = obtenerClaveCanonica(prod.nombre);
    if (prodCanon && prodCanon === busqCanon) {
      considerar(prod, 0.92, 'SINONIMO');
      continue;
    }

    for (const alias of aliases) {
      if (obtenerClaveCanonica(alias) === busqCanon) {
        considerar(prod, 0.91, 'SINONIMO');
      }
    }

    // Contención de tokens significativos (ej. "queso blanco rallado" <-> "queso")
    if (prodBusq.length >= 4 && busqNorm.length >= 4) {
      const tokensProd = prodBusq.split(' ');
      const tokensIng = busqNorm.split(' ');
      const todosProdEnIng = tokensProd.every((t) => tokensIng.includes(t));
      const todosIngEnProd = tokensIng.every((t) => tokensProd.includes(t));
      if (todosProdEnIng || todosIngEnProd) {
        considerar(prod, 0.86, 'SUBCADENA_TOKEN');
        continue;
      }
    }

    // Coincidencia fonética española exacta (ej. "ceboya" == "cebolla")
    const prodFonetico = normalizarFoneticoEspanol(prod.nombre);
    if (prodFonetico.length >= 4 && prodFonetico === busqFonetico) {
      considerar(prod, 0.89, 'FUZZY');
      continue;
    }

    // Fuzzy Levenshtein para errores tipográficos
    const candidatos = [
      prodBusq,
      ...aliases.map((a) => normalizarTextoBusqueda(a)),
    ].filter((c) => c.length >= 4);

    for (const cand of candidatos) {
      if (busqNorm.length >= 4) {
        const sim = Math.max(
          similitudTexto(busqNorm, cand),
          similitudTexto(busqFonetico, normalizarFoneticoEspanol(cand)),
        );
        if (sim >= 0.8) {
          considerar(prod, Number(sim.toFixed(3)), 'FUZZY');
        }
      }
    }
  }

  return mejor;
}

/**
 * Verifica si un ingrediente coincide con una restricción alimentaria
 * (alergia o disgusto) usando normalización, plurales y sinónimos.
 */
export function coincideConRestriccion(
  nombreIngrediente: string,
  restriccion: string,
): boolean {
  const ingBusq = normalizarTextoBusqueda(nombreIngrediente);
  const resBusq = normalizarTextoBusqueda(restriccion);
  if (!ingBusq || !resBusq) return false;

  if (ingBusq === resBusq) return true;
  if (obtenerClaveCanonica(nombreIngrediente) === obtenerClaveCanonica(restriccion)) {
    return true;
  }

  const tokensIng = ingBusq.split(' ');
  const tokensRes = resBusq.split(' ');
  return tokensRes.every((t) => tokensIng.includes(t));
}

export function sugerirSustitutosDeterministas(
  nombreIngrediente: string,
  sustitutosPropios?: string[],
): string[] {
  if (sustitutosPropios && sustitutosPropios.length > 0) {
    return sustitutosPropios;
  }
  const canon = obtenerClaveCanonica(nombreIngrediente);
  const norm = normalizarNombre(nombreIngrediente);
  return (
    TABLA_SUSTITUTOS[norm] ??
    TABLA_SUSTITUTOS[canon] ??
    Object.entries(TABLA_SUSTITUTOS).find(([k]) =>
      obtenerClaveCanonica(k) === canon || norm.includes(k),
    )?.[1] ??
    []
  );
}
