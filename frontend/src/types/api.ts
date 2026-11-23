export type CategoriaProducto = 'ALIMENTOS' | 'ASEO_LIMPIEZA' | 'MASCOTAS';

export type UnidadMedida = 'KG' | 'G' | 'L' | 'ML' | 'UNIDAD' | 'PAQUETE';

export type EstadoRapido = 'LLENO' | 'MEDIO' | 'BAJO';

export type DificultadReceta = 'BASICA' | 'INTERMEDIA' | 'ELABORADA';

export type EpocaReceta = 'DIARIO' | 'NAVIDAD' | 'SEMANA_SANTA' | 'FAMILIAR';

export type EstadoDisponibilidadReceta =
  | 'LISTA_PARA_COCINAR'
  | 'CASI_LISTA'
  | 'FALTAN_INGREDIENTES';

export interface Hogar {
  id: string;
  nombre: string;
  cantidadPersonasBase: number;
  activarAseo: boolean;
  activarMascotas: boolean;
  monedaPrincipal: string;
  tasaCambioReferencia: number;
  createdAt: string;
  updatedAt: string;
}

export interface ActualizarHogarPayload {
  nombre?: string;
  cantidadPersonasBase?: number;
  activarAseo?: boolean;
  activarMascotas?: boolean;
  monedaPrincipal?: string;
  tasaCambioReferencia?: number;
}

export interface Producto {
  id: string;
  hogarId: string;
  nombre: string;
  categoria: CategoriaProducto;
  esComestible: boolean;
  cantidadActual: number;
  unidad: UnidadMedida;
  stockMinimo: number;
  estadoRapido: EstadoRapido | null;
  ultimoPrecioUnitario: number;
  updatedAt: string;
}

export interface CrearProductoPayload {
  nombre: string;
  categoria: CategoriaProducto;
  esComestible?: boolean;
  cantidadActual: number;
  unidad: UnidadMedida;
  stockMinimo: number;
  estadoRapido?: EstadoRapido | null;
  ultimoPrecioUnitario?: number;
}

export interface AjustarProductoPayload {
  delta?: number;
  cantidadActual?: number;
  estadoRapido?: EstadoRapido | null;
}

export interface ListaCompraItemBasico {
  id: string;
  hogarId: string;
  productoId: string;
  cantidadAComprar: number;
  precioEstimadoUnitario: number;
  comprado: boolean;
  origen: 'STOCK_BAJO' | 'RECETA' | 'MANUAL';
}

export interface MutacionProductoResponse {
  producto: Producto;
  agregadoAListaCompra: ListaCompraItemBasico | null;
}

export interface RecetaIngrediente {
  id: string;
  recetaId: string;
  productoId: string | null;
  nombreIngrediente: string;
  cantidadRequerida: number;
  unidad: UnidadMedida;
}

export interface Receta {
  id: string;
  hogarId: string | null;
  nombre: string;
  descripcion: string;
  dificultad: DificultadReceta;
  epoca: EpocaReceta;
  porcionesBase: number;
  pasos: string[];
  ingredientes: RecetaIngrediente[];
}

export interface DetalleIngredienteEvaluado {
  ingredienteId: string;
  productoId: string | null;
  nombreIngrediente: string;
  nombreProducto: string | null;
  cantidadRequerida: number;
  cantidadDisponible: number;
  cantidadFaltante: number;
  unidad: UnidadMedida;
  unidadCompatible: boolean;
  disponible: boolean;
}

export interface SugerenciaReceta {
  receta: Receta;
  personasSolicitadas: number;
  factorEscala: number;
  estado: EstadoDisponibilidadReceta;
  porcentajeDisponibilidad: number;
  totalIngredientes: number;
  ingredientesDisponibles: number;
  ingredientesFaltantesCount: number;
  ingredientesFaltantes: DetalleIngredienteEvaluado[];
  detalleIngredientes: DetalleIngredienteEvaluado[];
}

export interface SugerenciasRecetasResponse {
  personas: number;
  hogarPersonasBase: number;
  totalRecetas: number;
  resumen: {
    listasParaCocinar: number;
    casiListas: number;
    faltanIngredientes: number;
  };
  sugerencias: SugerenciaReceta[];
}

export interface GastosMesResponse {
  anio: number;
  mes: number;
  monedaPrincipal: string;
  tasaCambioReferencia: number;
  totalMes: number;
  totalMesMonedaLocal: number;
  totalesPorCategoria: Record<CategoriaProducto, number>;
  cantidadRegistros: number;
  gastos: Array<{
    id: string;
    fecha: string;
    montoTotal: number;
    categoria: string;
  }>;
}
