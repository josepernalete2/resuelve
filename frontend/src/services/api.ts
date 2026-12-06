import type {
  ActualizarHogarPayload,
  AgregarFaltantesRecetaResponse,
  AgregarItemListaPayload,
  AjustarProductoPayload,
  CategoriaProducto,
  CocinarRecetaResponse,
  CrearMiembroPayload,
  CrearProductoPayload,
  CrearRecetaPayload,
  DiagnosticoAgenteResponse,
  FamiliaResponse,
  FinalizarCompraResponse,
  GastosMesResponse,
  Hogar,
  InvitacionInfoResponse,
  ItemCompradoFinalizarPayload,
  ListaCompraItemConProducto,
  ListaComprasResponse,
  MiembroHogar,
  MutacionProductoResponse,
  Producto,
  Receta,
  RespuestaChatAgente,
  SugerenciasRecetasResponse,
} from '../types/api';

const API_BASE = '/api';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      (data && typeof data.error === 'string' && data.error) ||
      `Error ${response.status} al comunicarse con el servidor.`;
    throw new Error(message);
  }

  return data as T;
}

export const api = {
  // Hogar
  getHogar: () => request<Hogar>('/hogar'),
  updateHogar: (payload: ActualizarHogarPayload) =>
    request<Hogar>('/hogar', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  // Familia multi-usuario + enlace del principal
  getFamilia: () => request<FamiliaResponse>('/familia'),
  crearMiembro: (payload: CrearMiembroPayload) =>
    request<MiembroHogar>('/familia/miembros', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  actualizarMiembro: (id: string, payload: Partial<CrearMiembroPayload>) =>
    request<MiembroHogar>(`/familia/miembros/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  eliminarMiembro: (id: string) =>
    request<void>(`/familia/miembros/${id}`, {
      method: 'DELETE',
    }),
  regenerarEnlaceFamiliar: () =>
    request<{ codigoInvitacion: string }>('/familia/regenerar-enlace', {
      method: 'POST',
    }),
  consultarInvitacion: (codigo: string) =>
    request<InvitacionInfoResponse>(
      `/familia/invitacion/${encodeURIComponent(codigo)}`,
    ),
  unirseAFamilia: (codigo: string, payload: CrearMiembroPayload) =>
    request<{ hogarId: string; hogarNombre: string; miembro: MiembroHogar }>(
      '/familia/unirse',
      {
        method: 'POST',
        body: JSON.stringify({ codigo, ...payload }),
      },
    ),

  // Productos / Inventario
  getProductos: (categoria?: CategoriaProducto) => {
    const qs = categoria ? `?categoria=${encodeURIComponent(categoria)}` : '';
    return request<Producto[]>(`/productos${qs}`);
  },
  crearProducto: (payload: CrearProductoPayload) =>
    request<MutacionProductoResponse>('/productos', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  ajustarProducto: (id: string, payload: AjustarProductoPayload) =>
    request<MutacionProductoResponse>(`/productos/${id}/ajustar`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  eliminarProducto: (id: string) =>
    request<void>(`/productos/${id}`, {
      method: 'DELETE',
    }),

  // Recetas
  getSugerenciasRecetas: (personas?: number) => {
    const qs = personas ? `?personas=${personas}` : '';
    return request<SugerenciasRecetasResponse>(`/recetas/sugerencias${qs}`);
  },
  crearReceta: (payload: CrearRecetaPayload) =>
    request<Receta>('/recetas', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  cocinarReceta: (
    id: string,
    personas: number,
    reportadoPorId?: string | null,
  ) =>
    request<CocinarRecetaResponse>(`/recetas/${id}/cocinar`, {
      method: 'POST',
      body: JSON.stringify({ personas, reportadoPorId }),
    }),

  // Lista de Compras (hoja única compartida)
  getListaCompras: () => request<ListaComprasResponse>('/lista-compras'),
  agregarItemLista: (payload: AgregarItemListaPayload) =>
    request<ListaCompraItemConProducto>('/lista-compras', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  agregarFaltantesReceta: (
    recetaId: string,
    personas: number,
    reportadoPorId?: string | null,
  ) =>
    request<AgregarFaltantesRecetaResponse>('/lista-compras', {
      method: 'POST',
      body: JSON.stringify({ recetaId, personas, reportadoPorId }),
    }),
  actualizarItemLista: (
    id: string,
    payload: {
      cantidadAComprar?: number;
      precioEstimadoUnitario?: number;
      comprado?: boolean;
    },
  ) =>
    request<ListaCompraItemConProducto>(`/lista-compras/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  eliminarItemLista: (id: string) =>
    request<void>(`/lista-compras/${id}`, {
      method: 'DELETE',
    }),
  finalizarCompra: (
    items: ItemCompradoFinalizarPayload[],
    pagadoPorId?: string | null,
  ) =>
    request<FinalizarCompraResponse>('/lista-compras/finalizar', {
      method: 'POST',
      body: JSON.stringify({ items, pagadoPorId }),
    }),

  // Gastos
  getGastosMes: (anio?: number, mes?: number) => {
    const params = new URLSearchParams();
    if (anio !== undefined) params.set('anio', String(anio));
    if (mes !== undefined) params.set('mes', String(mes));
    const qs = params.toString();
    return request<GastosMesResponse>(`/gastos${qs ? `?${qs}` : ''}`);
  },

  // Agente Resuelve
  getDiagnosticoAgente: (personas?: number) => {
    const qs = personas ? `?personas=${personas}` : '';
    return request<DiagnosticoAgenteResponse>(`/agente/diagnostico${qs}`);
  },
  consultarAgente: (payload: {
    mensaje: string;
    personas?: number;
    miembroId?: string | null;
  }) =>
    request<RespuestaChatAgente>('/agente/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
