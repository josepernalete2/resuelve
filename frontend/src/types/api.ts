export type CategoriaProducto = 'ALIMENTOS' | 'ASEO_LIMPIEZA' | 'MASCOTAS';

export type CategoriaGasto = CategoriaProducto | 'MIXTO';

export type UnidadMedida = 'KG' | 'G' | 'L' | 'ML' | 'UNIDAD' | 'PAQUETE';

export type EstadoRapido = 'LLENO' | 'MEDIO' | 'BAJO';

export type DificultadReceta = 'BASICA' | 'INTERMEDIA' | 'ELABORADA';

export type EpocaReceta = 'DIARIO' | 'NAVIDAD' | 'SEMANA_SANTA' | 'FAMILIAR';

export type OrigenListaCompra = 'STOCK_BAJO' | 'RECETA' | 'MANUAL';

export type RolMiembro = 'PRINCIPAL' | 'MIEMBRO';

export type EstadoDisponibilidadReceta =
  | 'LISTA_PARA_COCINAR'
  | 'CASI_LISTA'
  | 'FALTAN_INGREDIENTES';

export interface Hogar {
  id: string;
  nombre: string;
  codigoInvitacion?: string | null;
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

export interface MiembroHogar {
  id: string;
  hogarId: string;
  authUserId: string | null;
  email: string | null;
  nombre: string;
  avatarEmoji: string;
  rol: RolMiembro;
  alergias: string[];
  noLeGusta: string[];
  createdAt: string;
  updatedAt: string;
}

export interface FamiliaResponse {
  hogarId: string;
  hogarNombre: string;
  codigoInvitacion: string;
  miembros: MiembroHogar[];
}

export interface CrearMiembroPayload {
  nombre: string;
  email?: string | null;
  authUserId?: string | null;
  avatarEmoji?: string;
  alergias?: string[];
  noLeGusta?: string[];
}

export interface InvitacionInfoResponse {
  hogarId: string;
  hogarNombre: string;
  codigoInvitacion: string;
  anfitrionPrincipal: string;
  miembrosActuales: Array<{
    id: string;
    nombre: string;
    avatarEmoji: string;
    rol: RolMiembro;
  }>;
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
  densidad: number | null;
  aliases: string[];
  imagenUrl: string | null;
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
  densidad?: number | null;
  aliases?: string[];
  imagenUrl?: string | null;
  reportadoPorId?: string | null;
}

export interface AjustarProductoPayload {
  delta?: number;
  cantidadActual?: number;
  estadoRapido?: EstadoRapido | null;
  reportadoPorId?: string | null;
}

export interface ResumenMiembroBasico {
  id: string;
  nombre: string;
  avatarEmoji: string;
}

export interface ListaCompraItemBasico {
  id: string;
  hogarId: string;
  productoId: string;
  reportadoPorId?: string | null;
  nota?: string | null;
  cantidadAComprar: number;
  precioEstimadoUnitario: number;
  comprado: boolean;
  origen: OrigenListaCompra;
}

export interface ListaCompraItemConProducto extends ListaCompraItemBasico {
  producto: Producto;
  reportadoPor?: ResumenMiembroBasico | null;
  subtotalEstimado: number;
}

export interface ListaComprasResponse {
  monedaPrincipal: string;
  tasaCambioReferencia: number;
  totalItems: number;
  presupuestoEstimadoTotal: number;
  presupuestoEstimadoMonedaLocal: number;
  categorias: Record<CategoriaProducto, ListaCompraItemConProducto[]>;
}

export interface AgregarItemListaPayload {
  productoId: string;
  cantidadAComprar: number;
  precioEstimadoUnitario?: number;
  origen?: OrigenListaCompra;
  reportadoPorId?: string | null;
  nota?: string | null;
}

export interface ItemCompradoFinalizarPayload {
  itemId: string;
  precioRealUnitario?: number;
  cantidadComprada?: number;
}

export interface FinalizarCompraResponse {
  gasto: GastoRegistro;
  itemsProcesados: number;
  productosActualizados: Producto[];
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
  sustitutos?: string[];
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
  imagenUrl: string | null;
  ingredientes: RecetaIngrediente[];
}

export interface CrearRecetaPayload {
  nombre: string;
  descripcion: string;
  dificultad: DificultadReceta;
  epoca: EpocaReceta;
  porcionesBase: number;
  pasos: string[];
  imagenUrl?: string | null;
  ingredientes: Array<{
    productoId?: string | null;
    nombreIngrediente: string;
    cantidadRequerida: number;
    unidad: UnidadMedida;
    sustitutos?: string[];
  }>;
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
  tipoCoincidencia?: string | null;
  sustitutosSugeridos?: string[];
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

export interface CocinarRecetaResponse {
  recetaId: string;
  recetaNombre: string;
  personas: number;
  descuentos: Array<{
    productoId: string;
    nombre: string;
    cantidadDescontada: number;
    unidadProducto: UnidadMedida;
    stockAnterior: number;
    stockNuevo: number;
  }>;
  alertasListaCompra: ListaCompraItemBasico[];
  ingredientesNoDescontados: Array<{
    nombreIngrediente: string;
    motivo: string;
  }>;
}

export interface AgregarFaltantesRecetaResponse {
  recetaId?: string;
  recetaNombre?: string;
  personas?: number;
  mensaje?: string;
  itemsAgregados: ListaCompraItemBasico[];
  ingredientesSinProductoEnInventario: string[];
}

export interface DetalleProductoGasto {
  productoId?: string;
  nombre: string;
  categoria: CategoriaProducto;
  cantidad: number;
  unidad: string;
  precioUnitario: number;
  subtotal: number;
}

export interface GastoRegistro {
  id: string;
  hogarId: string;
  pagadoPorId?: string | null;
  pagadoPor?: ResumenMiembroBasico | null;
  fecha: string;
  montoTotal: number;
  categoria: CategoriaGasto;
  detalle: DetalleProductoGasto[];
}

export interface GastoPorMiembroResumen {
  miembroId: string | null;
  nombre: string;
  avatarEmoji: string;
  totalUSD: number;
  cantidadCompras: number;
}

export interface GastosMesResponse {
  anio: number;
  mes: number;
  monedaPrincipal: string;
  tasaCambioReferencia: number;
  totalMes: number;
  totalMesMonedaLocal: number;
  totalesPorCategoria: Record<CategoriaProducto, number>;
  gastosPorMiembro: GastoPorMiembroResumen[];
  cantidadRegistros: number;
  gastos: GastoRegistro[];
}

export interface DiagnosticoAgenteResponse {
  personas: number;
  resumenInventario: {
    totalProductos: number;
    comestibles: number;
    enAlerta: number;
    itemsEnListaCompras: number;
    presupuestoPendienteUSD: number;
  };
  recetasListas: Array<{
    id: string;
    nombre: string;
    imagenUrl?: string;
    dificultad: DificultadReceta;
    porcionesSolicitadas: number;
  }>;
  comprasEstrategicas: Array<{
    ingrediente: string;
    productoId: string | null;
    cantidadTotalSugerida: number;
    unidad: string;
    costoEstimadoUSD: number;
    recetasQueDesbloquea: string[];
  }>;
  alertasFamiliares: Array<{
    recetaId: string;
    recetaNombre: string;
    ingrediente: string;
    miembroNombre: string;
    miembroEmoji: string;
    tipo: 'ALERGIA' | 'NO_LE_GUSTA';
    sustitutosSugeridos: string[];
  }>;
  gastosResumen: {
    totalMesUSD: number;
    totalMesLocal: number;
    gastosPorMiembro: GastoPorMiembroResumen[];
  };
}

export type EstadoIngredientesAgente = 'tienes_todo' | 'faltan_pocos';

export interface RecetaSugeridaAgente {
  recetaId: string | null;
  titulo: string;
  imagenUrl: string;
  tiempoEstimado: string;
  estadoIngredientes: EstadoIngredientesAgente;
  ingredientesFaltantes: string[];
  resumen: string;
}

export interface ItemPropuestaDespensa {
  accion: 'SUMAR_EXISTENTE' | 'CREAR_NUEVO';
  productoId: string | null;
  nombre: string;
  categoria: CategoriaProducto;
  cantidad: number;
  unidad: UnidadMedida;
  stockActual: number;
  stockNuevo: number;
}

export interface PropuestaActualizacionDespensa {
  tituloConfirmacion: string;
  items: ItemPropuestaDespensa[];
}

export interface RespuestaChatAgente {
  respuesta: string;
  recetasSugeridas: RecetaSugeridaAgente[];
  propuestaDespensa?: PropuestaActualizacionDespensa | null;
  tarjetas?: Array<{
    titulo: string;
    subtitulo: string;
    etiqueta?: string;
    rutaDestino?: string;
  }>;
  sugerenciasPregunta: string[];
}

export interface ConfirmarDespensaResponse {
  actualizadosCount: number;
  productos: Producto[];
}

export interface SuscripcionPushPayload {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  miembroId?: string | null;
  authUserId?: string | null;
}

export interface SubirImagenPayload {
  base64: string;
  mimeType: string;
  carpeta: 'recetas' | 'productos';
}

export interface SubirImagenResponse {
  url: string;
  proveedor: 'supabase' | 'local';
}
