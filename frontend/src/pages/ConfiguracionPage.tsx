import {
  Check,
  DollarSign,
  Home,
  Minus,
  PawPrint,
  Plus,
  Sparkles,
  Users,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useHogar } from '../context/HogarContext';

const PRESETS_PERSONAS = [1, 2, 4, 6, 8];

export default function ConfiguracionPage() {
  const { hogar, loading, error: loadError, saveHogar } = useHogar();

  const [nombre, setNombre] = useState('Mi Hogar');
  const [personas, setPersonas] = useState(1);
  const [activarAseo, setActivarAseo] = useState(true);
  const [activarMascotas, setActivarMascotas] = useState(false);
  const [tasaCambio, setTasaCambio] = useState('1');

  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (hogar) {
      setNombre(hogar.nombre);
      setPersonas(hogar.cantidadPersonasBase);
      setActivarAseo(hogar.activarAseo);
      setActivarMascotas(hogar.activarMascotas);
      setTasaCambio(String(hogar.tasaCambioReferencia));
    }
  }, [hogar]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const tasaNum = Number(tasaCambio);
    if (Number.isNaN(tasaNum) || tasaNum <= 0) {
      setError('La tasa de cambio referencial debe ser un número mayor a 0.');
      return;
    }

    try {
      setSaving(true);
      setError(null);
      setSavedNotice(false);
      await saveHogar({
        nombre: nombre.trim() || 'Mi Hogar',
        cantidadPersonasBase: personas,
        activarAseo,
        activarMascotas,
        tasaCambioReferencia: tasaNum,
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar la configuración.',
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading && !hogar) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-56 bg-[#E8E2D9] rounded-xl" />
        <div className="h-64 bg-white rounded-2xl border border-[#E8E2D9]" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#5C7C5E] mb-1">
          Preferencias familiares
        </p>
        <h1 className="text-2xl sm:text-3xl font-semibold text-[#2F2E2C]">
          Configuración del hogar
        </h1>
        <p className="text-sm text-[#6E6A63] mt-1">
          Adapta Resuelve al tamaño de tu familia, las categorías que llevas en
          casa y tu tasa referencial.
        </p>
      </header>

      {(loadError || error) && (
        <div className="p-4 rounded-2xl bg-[#FDF2EE] border border-[#D97757]/30 text-sm text-[#C26344]">
          {error ?? loadError}
        </div>
      )}

      {savedNotice && (
        <div className="p-4 rounded-2xl bg-[#EEF3EE] border border-[#5C7C5E]/30 text-sm text-[#4A664C] flex items-center gap-2.5">
          <Check className="w-4 h-4 shrink-0" />
          <span>¡Listo! La configuración de tu hogar quedó guardada.</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Nombre del hogar */}
        <section className="bg-white rounded-2xl border border-[#E8E2D9] p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] flex items-center justify-center text-[#5C7C5E]">
              <Home className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#2F2E2C]">
                Nombre de la casa
              </h2>
              <p className="text-xs text-[#6E6A63]">
                Un toque personal para tu libreta del hogar.
              </p>
            </div>
          </div>

          <input
            type="text"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej. Casa Familia Pérez"
            className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-sm text-[#2F2E2C] focus:outline-none focus:border-[#5C7C5E] focus:bg-white transition-colors"
          />
        </section>

        {/* Selector de personas */}
        <section className="bg-white rounded-2xl border border-[#E8E2D9] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EEF3EE] flex items-center justify-center text-[#5C7C5E]">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#2F2E2C]">
                ¿Cuántas personas viven en casa?
              </h2>
              <p className="text-xs text-[#6E6A63]">
                Las recetas escalarán las cantidades automáticamente para este
                número de personas.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setPersonas((p) => Math.max(1, p - 1))}
                aria-label="Restar una persona"
                className="w-11 h-11 rounded-xl border border-[#E8E2D9] bg-[#FAF7F2] hover:bg-[#EEF3EE] hover:border-[#5C7C5E]/40 text-[#2F2E2C] flex items-center justify-center transition-colors"
              >
                <Minus className="w-4 h-4" />
              </button>

              <div className="min-w-[84px] text-center">
                <span className="font-display text-3xl font-semibold text-[#2F2E2C] block leading-none">
                  {personas}
                </span>
                <span className="text-xs text-[#6E6A63]">
                  {personas === 1 ? 'persona' : 'personas'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setPersonas((p) => p + 1)}
                aria-label="Sumar una persona"
                className="w-11 h-11 rounded-xl border border-[#E8E2D9] bg-[#FAF7F2] hover:bg-[#EEF3EE] hover:border-[#5C7C5E]/40 text-[#2F2E2C] flex items-center justify-center transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {PRESETS_PERSONAS.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPersonas(n)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                    personas === n
                      ? 'bg-[#5C7C5E] border-[#5C7C5E] text-white'
                      : 'bg-[#FAF7F2] border-[#E8E2D9] text-[#6E6A63] hover:text-[#2F2E2C]'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Toggles de pestañas opcionales */}
        <section className="bg-white rounded-2xl border border-[#E8E2D9] p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[#2F2E2C]">
              Secciones de tu despensa
            </h2>
            <p className="text-xs text-[#6E6A63]">
              Alimentos siempre está activo. Enciende solo las pestañas extra
              que necesites controlar.
            </p>
          </div>

          <div className="divide-y divide-[#E8E2D9]">
            {/* Toggle Aseo y Limpieza */}
            <div className="py-3.5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] flex items-center justify-center text-[#5C7C5E]">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#2F2E2C]">
                    Aseo y Limpieza
                  </p>
                  <p className="text-xs text-[#6E6A63]">
                    Papel toilette, jabón, detergente y productos del hogar.
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={activarAseo}
                onClick={() => setActivarAseo((v) => !v)}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  activarAseo ? 'bg-[#5C7C5E]' : 'bg-[#D8D1C7]'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-sm transition-transform ${
                    activarAseo ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Toggle Mascotas */}
            <div className="pt-3.5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] flex items-center justify-center text-[#D97757]">
                  <PawPrint className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#2F2E2C]">
                    Mascotas
                  </p>
                  <p className="text-xs text-[#6E6A63]">
                    Perrarina, gatarina, arena y cuidados de tus peludos.
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={activarMascotas}
                onClick={() => setActivarMascotas((v) => !v)}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  activarMascotas ? 'bg-[#5C7C5E]' : 'bg-[#D8D1C7]'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-sm transition-transform ${
                    activarMascotas ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        </section>

        {/* Tasa de cambio referencial */}
        <section className="bg-white rounded-2xl border border-[#E8E2D9] p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FDF2EE] flex items-center justify-center text-[#D97757]">
              <DollarSign className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#2F2E2C]">
                Tasa de cambio referencial (Bs / USD)
              </h2>
              <p className="text-xs text-[#6E6A63]">
                Se usa para mostrarte tus presupuestos y gastos también en
                bolívares.
              </p>
            </div>
          </div>

          <div className="relative max-w-xs">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#6E6A63]">
              Bs
            </span>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={tasaCambio}
              onChange={(e) => setTasaCambio(e.target.value)}
              className="w-full pl-11 pr-16 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-sm font-semibold text-[#2F2E2C] focus:outline-none focus:border-[#5C7C5E] focus:bg-white transition-colors"
            />
            <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-[#6E6A63]">
              por 1 USD
            </span>
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#D97757] hover:bg-[#C26344] text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-60"
          >
            {saving ? 'Guardando cambios...' : 'Guardar configuración'}
          </button>
        </div>
      </form>
    </div>
  );
}
