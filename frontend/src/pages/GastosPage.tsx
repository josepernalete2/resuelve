import {
  ChevronDown,
  ChevronUp,
  PawPrint,
  Receipt,
  Sparkles,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useHogar } from '../context/HogarContext';
import { api } from '../services/api';
import type {
  CategoriaGasto,
  CategoriaProducto,
  GastosMesResponse,
} from '../types/api';

const CATEGORIAS_DESGLOSE: Array<{
  id: CategoriaProducto;
  label: string;
  barColor: string;
  badgeBg: string;
  badgeText: string;
  icon: typeof UtensilsCrossed;
}> = [
  {
    id: 'ALIMENTOS',
    label: 'Alimentos',
    barColor: 'bg-[#5C7C5E]',
    badgeBg: 'bg-[#EEF3EE]',
    badgeText: 'text-[#5C7C5E]',
    icon: UtensilsCrossed,
  },
  {
    id: 'ASEO_LIMPIEZA',
    label: 'Aseo y Limpieza',
    barColor: 'bg-[#D97757]',
    badgeBg: 'bg-[#FDF2EE]',
    badgeText: 'text-[#D97757]',
    icon: Sparkles,
  },
  {
    id: 'MASCOTAS',
    label: 'Mascotas',
    barColor: 'bg-[#8C7A6B]',
    badgeBg: 'bg-[#F4EFEA]',
    badgeText: 'text-[#6E6A63]',
    icon: PawPrint,
  },
];

const ETIQUETA_CATEGORIA_GASTO: Record<CategoriaGasto, string> = {
  ALIMENTOS: 'Alimentos',
  ASEO_LIMPIEZA: 'Aseo y Limpieza',
  MASCOTAS: 'Mascotas',
  MIXTO: 'Mixto',
};

function formatearFecha(iso: string): string {
  return new Intl.DateTimeFormat('es-VE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

export default function GastosPage() {
  const { hogar } = useHogar();
  const [datos, setDatos] = useState<GastosMesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [abiertos, setAbiertos] = useState<Record<string, boolean>>({});

  const cargarGastos = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.getGastosMes();
      setDatos(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo cargar el historial de gastos.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void cargarGastos();
  }, [cargarGastos]);

  function toggleDetalle(id: string) {
    setAbiertos((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  const nombreMes = new Intl.DateTimeFormat('es-VE', {
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const totalMes = datos?.totalMes ?? 0;
  const tasa =
    hogar?.tasaCambioReferencia ?? datos?.tasaCambioReferencia ?? 1;

  return (
    <div className="space-y-6">
      {/* Cabecera */}
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#5C7C5E] mb-1 capitalize">
          {nombreMes}
        </p>
        <h1 className="text-2xl sm:text-3xl font-semibold text-[#2F2E2C]">
          Control de gastos
        </h1>
        <p className="text-sm text-[#6E6A63] mt-1">
          Resumen claro de lo invertido en casa durante este mes.
        </p>
      </header>

      {error && (
        <div className="p-4 rounded-2xl bg-[#FDF2EE] border border-[#D97757]/30 text-sm text-[#C26344]">
          {error}
        </div>
      )}

      {/* Resumen total del mes */}
      <section className="bg-white rounded-2xl border border-[#E8E2D9] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#EEF3EE] text-[#5C7C5E] flex items-center justify-center shrink-0">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-[#6E6A63]">
              Total gastado este mes
            </p>
            {loading ? (
              <div className="h-9 w-36 bg-[#FAF7F2] rounded-lg animate-pulse mt-1" />
            ) : (
              <div className="flex items-baseline gap-2.5 flex-wrap">
                <p className="font-display text-3xl sm:text-4xl font-semibold text-[#2F2E2C]">
                  ${totalMes.toFixed(2)}{' '}
                  <span className="text-sm font-sans font-medium text-[#6E6A63]">
                    {datos?.monedaPrincipal ?? 'USD'}
                  </span>
                </p>
                {tasa > 1 && (
                  <span className="text-xs font-medium text-[#6E6A63] bg-[#FAF7F2] border border-[#E8E2D9] px-2.5 py-1 rounded-full">
                    ≈ Bs{' '}
                    {(totalMes * tasa).toLocaleString('es-VE', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="text-xs text-[#6E6A63] bg-[#FAF7F2] border border-[#E8E2D9] px-3.5 py-2 rounded-xl self-start sm:self-auto">
          <strong className="text-[#2F2E2C]">
            {datos?.cantidadRegistros ?? 0}
          </strong>{' '}
          {(datos?.cantidadRegistros ?? 0) === 1
            ? 'compra registrada'
            : 'compras registradas'}
        </div>
      </section>

      {/* Desglose visual por categoría */}
      <section className="bg-white rounded-2xl border border-[#E8E2D9] p-5 sm:p-6 space-y-4">
        <h2 className="text-lg font-semibold text-[#2F2E2C]">
          Desglose por categoría
        </h2>

        <div className="space-y-4">
          {CATEGORIAS_DESGLOSE.map(
            ({ id, label, barColor, badgeBg, badgeText, icon: Icon }) => {
              const monto = datos?.totalesPorCategoria[id] ?? 0;
              const porcentaje =
                totalMes > 0 ? Math.round((monto / totalMes) * 100) : 0;

              return (
                <div key={id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="inline-flex items-center gap-2 font-medium text-[#2F2E2C]">
                      <span
                        className={`w-7 h-7 rounded-lg ${badgeBg} ${badgeText} flex items-center justify-center`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      {label}
                    </span>
                    <span className="font-semibold text-[#2F2E2C]">
                      ${monto.toFixed(2)}{' '}
                      <span className="text-xs font-normal text-[#6E6A63]">
                        ({porcentaje}%)
                      </span>
                    </span>
                  </div>

                  <div className="h-2.5 w-full rounded-full bg-[#FAF7F2] overflow-hidden border border-[#E8E2D9]/60">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{ width: `${porcentaje}%` }}
                    />
                  </div>
                </div>
              );
            },
          )}
        </div>
      </section>

      {/* Historial cronológico de compras */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-[#2F2E2C]">
          Historial de compras del mes
        </h2>

        {loading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-20 bg-white rounded-2xl border border-[#E8E2D9] animate-pulse"
              />
            ))}
          </div>
        ) : !datos || datos.gastos.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E8E2D9] p-8 text-center space-y-2">
            <Receipt className="w-8 h-8 mx-auto text-[#5C7C5E]" />
            <p className="text-sm font-semibold text-[#2F2E2C]">
              Aún no hay gastos registrados este mes
            </p>
            <p className="text-xs text-[#6E6A63]">
              Al finalizar una compra desde tu Lista de Compras, aparecerá aquí
              automáticamente con su detalle.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {datos.gastos.map((gasto) => {
              const abierto = !!abiertos[gasto.id];
              const detalleItems = Array.isArray(gasto.detalle)
                ? gasto.detalle
                : [];

              return (
                <article
                  key={gasto.id}
                  className="bg-white rounded-2xl border border-[#E8E2D9] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => toggleDetalle(gasto.id)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#FAF7F2]/60 transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#EEF3EE] text-[#5C7C5E]">
                          {ETIQUETA_CATEGORIA_GASTO[gasto.categoria] ??
                            gasto.categoria}
                        </span>
                        <span className="text-xs text-[#6E6A63]">
                          {formatearFecha(gasto.fecha)}
                        </span>
                      </div>
                      <p className="text-xs text-[#6E6A63]">
                        {detalleItems.length}{' '}
                        {detalleItems.length === 1
                          ? 'producto comprado'
                          : 'productos comprados'}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <p className="font-display text-xl font-semibold text-[#2F2E2C]">
                          ${gasto.montoTotal.toFixed(2)}
                        </p>
                        {tasa > 1 && (
                          <p className="text-[11px] text-[#6E6A63]">
                            Bs{' '}
                            {(gasto.montoTotal * tasa).toLocaleString('es-VE', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </p>
                        )}
                      </div>
                      {abierto ? (
                        <ChevronUp className="w-5 h-5 text-[#6E6A63]" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-[#6E6A63]" />
                      )}
                    </div>
                  </button>

                  {abierto && detalleItems.length > 0 && (
                    <div className="px-5 pb-4 pt-2 border-t border-[#E8E2D9] bg-[#FAF7F2]/60">
                      <ul className="divide-y divide-[#E8E2D9]">
                        {detalleItems.map((item, idx) => (
                          <li
                            key={`${gasto.id}-${idx}`}
                            className="py-2 flex items-center justify-between text-xs sm:text-sm gap-3"
                          >
                            <div>
                              <span className="font-medium text-[#2F2E2C]">
                                {item.nombre}
                              </span>
                              <span className="text-[#6E6A63] ml-2">
                                {item.cantidad} {item.unidad?.toLowerCase()} × $
                                {Number(item.precioUnitario).toFixed(2)}
                              </span>
                            </div>
                            <span className="font-semibold text-[#2F2E2C] shrink-0">
                              ${Number(item.subtotal).toFixed(2)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
