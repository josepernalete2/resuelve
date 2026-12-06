import {
  ChevronDown,
  ChevronUp,
  PawPrint,
  Receipt,
  Sparkles,
  Users,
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
    barColor: 'bg-sage',
    badgeBg: 'bg-sage-soft',
    badgeText: 'text-sage',
    icon: UtensilsCrossed,
  },
  {
    id: 'ASEO_LIMPIEZA',
    label: 'Aseo y Limpieza',
    barColor: 'bg-terra',
    badgeBg: 'bg-terra-soft',
    badgeText: 'text-terra',
    icon: Sparkles,
  },
  {
    id: 'MASCOTAS',
    label: 'Mascotas',
    barColor: 'bg-cocoa',
    badgeBg: 'bg-cocoa-soft',
    badgeText: 'text-muted',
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
  const { hogar, miembroActivo } = useHogar();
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
        <p className="text-xs font-semibold uppercase tracking-wider text-sage mb-1 capitalize">
          {nombreMes}
        </p>
        <h1 className="text-2xl sm:text-3xl font-semibold text-ink">
          Control de gastos
        </h1>
        <p className="text-sm text-muted mt-1">
          Resumen general del hogar y aportes individuales de cada familiar.
        </p>
      </header>

      {error && (
        <div className="p-4 rounded-2xl bg-terra-soft border border-terra/30 text-sm text-terra-dark">
          {error}
        </div>
      )}

      {/* Resumen total del mes */}
      <section className="bg-surface rounded-2xl border border-line p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-sage-soft text-sage flex items-center justify-center shrink-0">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted">
              Total gastado este mes en casa
            </p>
            {loading ? (
              <div className="h-9 w-36 bg-cream rounded-lg animate-pulse mt-1" />
            ) : (
              <div className="flex items-baseline gap-2.5 flex-wrap">
                <p className="font-tech text-3xl sm:text-4xl font-bold text-ink">
                  ${totalMes.toFixed(2)}{' '}
                  <span className="text-sm font-sans font-medium text-muted">
                    {datos?.monedaPrincipal ?? 'USD'}
                  </span>
                </p>
                {tasa > 1 && (
                  <span className="text-xs font-medium font-tech text-muted bg-cream border border-line px-2.5 py-1 rounded-full">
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

        <div className="text-xs text-muted bg-cream border border-line px-3.5 py-2 rounded-xl self-start sm:self-auto">
          <strong className="text-ink font-tech">
            {datos?.cantidadRegistros ?? 0}
          </strong>{' '}
          {(datos?.cantidadRegistros ?? 0) === 1
            ? 'compra registrada'
            : 'compras registradas'}
        </div>
      </section>

      {/* Control individual por miembro de la familia */}
      {datos && datos.gastosPorMiembro.length > 0 && (
        <section className="bg-surface rounded-2xl border border-line p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-sage" />
            <h2 className="text-lg font-semibold text-ink">
              Gastos por cada familiar
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {datos.gastosPorMiembro.map((m, idx) => {
              const esYo = m.miembroId && m.miembroId === miembroActivo?.id;
              return (
                <div
                  key={m.miembroId ?? `comun-${idx}`}
                  className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                    esYo
                      ? 'bg-sage-soft/50 border-sage/40'
                      : 'bg-cream/60 border-line'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-2xl shrink-0">{m.avatarEmoji}</span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink truncate">
                        {m.nombre} {esYo ? '(Tú)' : ''}
                      </p>
                      <p className="text-[11px] text-muted">
                        {m.cantidadCompras}{' '}
                        {m.cantidadCompras === 1 ? 'compra' : 'compras'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-tech text-base font-bold text-ink">
                      ${m.totalUSD.toFixed(2)}
                    </p>
                    {tasa > 1 && (
                      <p className="font-tech text-[10px] text-muted">
                        Bs {(m.totalUSD * tasa).toFixed(2)}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Desglose visual por categoría */}
      <section className="bg-surface rounded-2xl border border-line p-5 sm:p-6 space-y-4">
        <h2 className="text-lg font-semibold text-ink">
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
                    <span className="inline-flex items-center gap-2 font-medium text-ink">
                      <span
                        className={`w-7 h-7 rounded-lg ${badgeBg} ${badgeText} flex items-center justify-center`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      {label}
                    </span>
                    <span className="font-semibold font-tech text-ink">
                      ${monto.toFixed(2)}{' '}
                      <span className="text-xs font-normal text-muted">
                        ({porcentaje}%)
                      </span>
                    </span>
                  </div>

                  <div className="h-2.5 w-full rounded-full bg-cream overflow-hidden border border-line/60">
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
        <h2 className="text-lg font-semibold text-ink">
          Historial de compras del mes
        </h2>

        {loading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-20 bg-surface rounded-2xl border border-line animate-pulse"
              />
            ))}
          </div>
        ) : !datos || datos.gastos.length === 0 ? (
          <div className="bg-surface rounded-2xl border border-line p-8 text-center space-y-2">
            <Receipt className="w-8 h-8 mx-auto text-sage" />
            <p className="text-sm font-semibold text-ink">
              Aún no hay gastos registrados este mes
            </p>
            <p className="text-xs text-muted">
              Al finalizar una compra desde tu Lista de Compras, aparecerá aquí
              automáticamente con el familiar que la pagó.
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
                  className="bg-surface rounded-2xl border border-line overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => toggleDetalle(gasto.id)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-cream/60 transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-sage-soft text-sage">
                          {ETIQUETA_CATEGORIA_GASTO[gasto.categoria] ??
                            gasto.categoria}
                        </span>
                        {gasto.pagadoPor && (
                          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-terra-soft text-terra">
                            {gasto.pagadoPor.avatarEmoji}{' '}
                            {gasto.pagadoPor.nombre}
                          </span>
                        )}
                        <span className="text-xs text-muted">
                          {formatearFecha(gasto.fecha)}
                        </span>
                      </div>
                      <p className="text-xs text-muted">
                        {detalleItems.length}{' '}
                        {detalleItems.length === 1
                          ? 'producto comprado'
                          : 'productos comprados'}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <p className="font-tech text-xl font-bold text-ink">
                          ${gasto.montoTotal.toFixed(2)}
                        </p>
                        {tasa > 1 && (
                          <p className="font-tech text-[11px] text-muted">
                            Bs{' '}
                            {(gasto.montoTotal * tasa).toLocaleString('es-VE', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </p>
                        )}
                      </div>
                      {abierto ? (
                        <ChevronUp className="w-5 h-5 text-muted" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-muted" />
                      )}
                    </div>
                  </button>

                  {abierto && detalleItems.length > 0 && (
                    <div className="px-5 pb-4 pt-2 border-t border-line bg-cream/60">
                      <ul className="divide-y divide-line">
                        {detalleItems.map((item, idx) => (
                          <li
                            key={`${gasto.id}-${idx}`}
                            className="py-2 flex items-center justify-between text-xs sm:text-sm gap-3"
                          >
                            <div>
                              <span className="font-medium text-ink">
                                {item.nombre}
                              </span>
                              <span className="text-muted ml-2 font-tech">
                                {item.cantidad} {item.unidad?.toLowerCase()} × $
                                {Number(item.precioUnitario).toFixed(2)}
                              </span>
                            </div>
                            <span className="font-semibold font-tech text-ink shrink-0">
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
