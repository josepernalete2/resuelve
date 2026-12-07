import {
  Bell,
  BellOff,
  Check,
  Copy,
  Crown,
  DollarSign,
  Home,
  Link2,
  Minus,
  PawPrint,
  Plus,
  QrCode,
  RefreshCw,
  Share2,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { useHogar } from '../context/HogarContext';
import {
  activarNotificacionesPush,
  desactivarNotificacionesPush,
  obtenerSuscripcionActiva,
  soportaPushEnNavegador,
} from '../utils/pwa';

const PRESETS_PERSONAS = [1, 2, 4, 6, 8];
const AVATARES = ['👑', '🧑', '👩', '👨', '👵', '👴', '👧', '👦'];

export default function ConfiguracionPage() {
  const {
    hogar,
    miembros,
    codigoInvitacion,
    miembroActivo,
    seleccionarMiembroActivo,
    loading,
    error: loadError,
    saveHogar,
    crearMiembro,
    eliminarMiembro,
    regenerarEnlaceFamiliar,
  } = useHogar();

  const [nombre, setNombre] = useState('Mi Hogar');
  const [personas, setPersonas] = useState(1);
  const [activarAseo, setActivarAseo] = useState(true);
  const [activarMascotas, setActivarMascotas] = useState(false);
  const [tasaCambio, setTasaCambio] = useState('1');

  const { user } = useAuth();
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [mostrarQr, setMostrarQr] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [pushActivo, setPushActivo] = useState(false);
  const [cambiandoPush, setCambiandoPush] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Nuevo familiar independiente
  const [mostrarNuevoMiembro, setMostrarNuevoMiembro] = useState(false);
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevoEmoji, setNuevoEmoji] = useState('👩');
  const [nuevasAlergias, setNuevasAlergias] = useState('');
  const [nuevosDisgustos, setNuevosDisgustos] = useState('');
  const [creandoMiembro, setCreandoMiembro] = useState(false);

  useEffect(() => {
    if (hogar) {
      setNombre(hogar.nombre);
      setPersonas(hogar.cantidadPersonasBase);
      setActivarAseo(hogar.activarAseo);
      setActivarMascotas(hogar.activarMascotas);
      setTasaCambio(String(hogar.tasaCambioReferencia));
    }
  }, [hogar]);

  const enlaceInvitacion = codigoInvitacion
    ? `${window.location.origin}/unirse/${codigoInvitacion}`
    : '';

  useEffect(() => {
    void obtenerSuscripcionActiva().then((sub) => setPushActivo(!!sub));
  }, []);

  useEffect(() => {
    if (!mostrarQr || !enlaceInvitacion) return;
    QRCode.toDataURL(enlaceInvitacion, {
      width: 220,
      margin: 2,
      color: { dark: '#2F2E2C', light: '#FAF7F2' },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [mostrarQr, enlaceInvitacion]);

  async function toggleNotificaciones() {
    try {
      setCambiandoPush(true);
      setError(null);
      if (pushActivo) {
        await desactivarNotificacionesPush();
        setPushActivo(false);
      } else {
        await activarNotificacionesPush({
          miembroId: miembroActivo?.id ?? null,
          authUserId: user?.id ?? null,
        });
        setPushActivo(true);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudieron configurar los avisos en este dispositivo.',
      );
    } finally {
      setCambiandoPush(false);
    }
  }

  async function copiarEnlace() {
    if (!enlaceInvitacion) return;
    try {
      await navigator.clipboard.writeText(enlaceInvitacion);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      // ignorar
    }
  }

  function compartirWhatsApp() {
    if (!enlaceInvitacion) return;
    const msg = `¡Hola familia! Únanse a "${hogar?.nombre ?? 'nuestro hogar'}" en Resuelve para compartir el menú, la hoja única de compras y llevar nuestros gastos: ${enlaceInvitacion}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(msg)}`,
      '_blank',
      'noopener,noreferrer',
    );
  }

  async function handleAgregarMiembro(e: FormEvent) {
    e.preventDefault();
    if (!nuevoNombre.trim()) {
      setError('Escribe el nombre del familiar.');
      return;
    }
    try {
      setCreandoMiembro(true);
      setError(null);
      await crearMiembro({
        nombre: nuevoNombre.trim(),
        avatarEmoji: nuevoEmoji,
        alergias: nuevasAlergias
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        noLeGusta: nuevosDisgustos
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setNuevoNombre('');
      setNuevasAlergias('');
      setNuevosDisgustos('');
      setMostrarNuevoMiembro(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo agregar al familiar.',
      );
    } finally {
      setCreandoMiembro(false);
    }
  }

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
        <div className="h-8 w-56 bg-line rounded-xl" />
        <div className="h-64 bg-surface rounded-2xl border border-line" />
      </div>
    );
  }

  const esPrincipalActivo = miembroActivo?.rol === 'PRINCIPAL';

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-sage mb-1">
          Usuarios independientes y hogar compartido
        </p>
        <h1 className="text-2xl sm:text-3xl font-semibold text-ink">
          Familia y configuración
        </h1>
        <p className="text-sm text-muted mt-1">
          El usuario principal comparte el enlace con toda la familia para que
          cada quien lleve sus gastos y todos compartan el mismo menú y hoja de
          compras.
        </p>
      </header>

      {(loadError || error) && (
        <div className="p-4 rounded-2xl bg-terra-soft border border-terra/30 text-sm text-terra-dark">
          {error ?? loadError}
        </div>
      )}

      {savedNotice && (
        <div className="p-4 rounded-2xl bg-sage-soft border border-sage/30 text-sm text-sage-dark flex items-center gap-2.5">
          <Check className="w-4 h-4 shrink-0" />
          <span>¡Listo! La configuración de tu hogar quedó guardada.</span>
        </div>
      )}

      {/* SECCIÓN 1: ENLACE DEL USUARIO PRINCIPAL Y MIEMBROS DE LA FAMILIA */}
      <section className="aurora-card rounded-3xl border border-line p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-sage text-white flex items-center justify-center shadow-sm">
              <Link2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-ink">
                Enlace de invitación familiar
              </h2>
              <p className="text-xs text-muted">
                Compártelo con tu familia: cada quien crea su perfil propio.
              </p>
            </div>
          </div>

          {esPrincipalActivo && (
            <button
              type="button"
              onClick={() => void regenerarEnlaceFamiliar()}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Renovar código
            </button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1 px-3.5 py-2.5 rounded-xl bg-surface border border-line text-xs font-tech text-ink truncate">
            {enlaceInvitacion || 'Generando enlace...'}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void copiarEnlace()}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-surface border border-line hover:border-sage text-xs font-semibold text-ink transition-colors"
            >
              {copiado ? (
                <>
                  <Check className="w-3.5 h-3.5 text-sage" />
                  Copiado
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copiar
                </>
              )}
            </button>

            <button
              type="button"
              onClick={compartirWhatsApp}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-sage hover:bg-sage-dark text-white text-xs font-semibold transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              WhatsApp
            </button>

            <button
              type="button"
              onClick={() => setMostrarQr((v) => !v)}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-surface border border-line hover:border-sage text-xs font-semibold text-ink transition-colors"
            >
              <QrCode className="w-3.5 h-3.5" />
              QR
            </button>
          </div>
        </div>

        {mostrarQr && qrDataUrl && (
          <div className="p-4 rounded-2xl bg-surface border border-line flex flex-col items-center gap-2">
            <img
              src={qrDataUrl}
              alt="Código QR familiar"
              className="w-44 h-44 rounded-xl border border-line"
            />
            <span className="text-xs text-muted">
              Escanea con la cámara para unirte al hogar sin escribir nada
            </span>
          </div>
        )}

        {/* Lista de usuarios familiares */}
        <div className="space-y-3 pt-2 border-t border-line">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">
              Usuarios de esta familia ({miembros.length})
            </span>
            <button
              type="button"
              onClick={() => setMostrarNuevoMiembro((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-terra hover:underline"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Agregar familiar
            </button>
          </div>

          {mostrarNuevoMiembro && (
            <form
              onSubmit={handleAgregarMiembro}
              className="p-4 rounded-2xl bg-surface border border-line space-y-3"
            >
              <div className="flex items-center gap-1.5 flex-wrap">
                {AVATARES.slice(1).map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setNuevoEmoji(em)}
                    className={`w-9 h-9 rounded-xl text-base border ${
                      nuevoEmoji === em
                        ? 'bg-sage-soft border-sage'
                        : 'bg-cream border-line'
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={nuevoNombre}
                onChange={(e) => setNuevoNombre(e.target.value)}
                placeholder="Nombre del familiar (ej. Mamá, Luis...)"
                className="w-full px-3 py-2 rounded-xl bg-cream border border-line text-xs text-ink"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={nuevasAlergias}
                  onChange={(e) => setNuevasAlergias(e.target.value)}
                  placeholder="Alergias (ej. lactosa, maní)"
                  className="px-3 py-2 rounded-xl bg-cream border border-line text-xs text-ink"
                />
                <input
                  type="text"
                  value={nuevosDisgustos}
                  onChange={(e) => setNuevosDisgustos(e.target.value)}
                  placeholder="No le gusta (ej. cebolla)"
                  className="px-3 py-2 rounded-xl bg-cream border border-line text-xs text-ink"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMostrarNuevoMiembro(false)}
                  className="px-3 py-1.5 rounded-lg text-xs text-muted"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creandoMiembro}
                  className="px-4 py-1.5 rounded-xl bg-terra text-white text-xs font-semibold"
                >
                  {creandoMiembro ? 'Creando...' : 'Crear usuario'}
                </button>
              </div>
            </form>
          )}

          <ul className="space-y-2">
            {miembros.map((m) => {
              const activo = miembroActivo?.id === m.id;
              return (
                <li
                  key={m.id}
                  className={`p-3 rounded-2xl bg-surface border flex items-center justify-between gap-3 ${
                    activo ? 'border-sage' : 'border-line'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => seleccionarMiembroActivo(m.id)}
                    className="flex items-center gap-3 text-left min-w-0 flex-1"
                  >
                    <span className="w-9 h-9 rounded-xl bg-cream border border-line flex items-center justify-center text-lg shrink-0">
                      {m.avatarEmoji}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-semibold text-ink truncate">
                          {m.nombre}
                        </span>
                        {m.rol === 'PRINCIPAL' && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-terra-soft text-terra">
                            <Crown className="w-3 h-3" />
                            Principal
                          </span>
                        )}
                        {activo && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-sage-soft text-sage">
                            En uso
                          </span>
                        )}
                      </div>
                      {(m.alergias.length > 0 || m.noLeGusta.length > 0) && (
                        <p className="text-[11px] text-muted truncate mt-0.5">
                          {m.alergias.length > 0 &&
                            `Alergias: ${m.alergias.join(', ')}`}
                          {m.alergias.length > 0 && m.noLeGusta.length > 0
                            ? ' · '
                            : ''}
                          {m.noLeGusta.length > 0 &&
                            `Evita: ${m.noLeGusta.join(', ')}`}
                        </p>
                      )}
                    </div>
                  </button>

                  {m.rol !== 'PRINCIPAL' && (
                    <button
                      type="button"
                      onClick={() => void eliminarMiembro(m.id)}
                      aria-label={`Eliminar perfil de ${m.nombre}`}
                      className="p-2 text-muted hover:text-terra rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* SECCIÓN NOTIFICACIONES PUSH EN ESTE DISPOSITIVO */}
      {soportaPushEnNavegador() && (
        <section className="bg-surface rounded-2xl border border-line p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-sage-soft text-sage flex items-center justify-center shrink-0">
              {pushActivo ? (
                <Bell className="w-5 h-5" />
              ) : (
                <BellOff className="w-5 h-5" />
              )}
            </div>
            <div>
              <h2 className="text-base font-semibold text-ink">
                Avisos en tu teléfono
              </h2>
              <p className="text-xs text-muted">
                Recibe alertas cuando quede poco de algo o alguien anote en la
                lista de compras.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={cambiandoPush}
            onClick={() => void toggleNotificaciones()}
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors shrink-0 ${
              pushActivo
                ? 'bg-sage-soft text-sage border border-sage/30'
                : 'bg-sage hover:bg-sage-dark text-white'
            }`}
          >
            {cambiandoPush
              ? 'Configurando...'
              : pushActivo
                ? 'Avisos activos (Desactivar)'
                : 'Activar avisos'}
          </button>
        </section>
      )}

      {/* SECCIÓN 2: AJUSTES GENERALES DEL HOGAR */}
      <form onSubmit={handleSubmit} className="space-y-5">
        <section className="bg-surface rounded-2xl border border-line p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-cream border border-line flex items-center justify-center text-sage">
              <Home className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-ink">
                Nombre de la casa
              </h2>
              <p className="text-xs text-muted">
                Visible para todos los miembros de la familia.
              </p>
            </div>
          </div>

          <input
            type="text"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej. Casa Familia Pérez"
            className="w-full px-4 py-2.5 rounded-xl bg-cream border border-line text-sm text-ink focus:outline-none focus:border-sage focus:bg-surface transition-colors"
          />
        </section>

        <section className="bg-surface rounded-2xl border border-line p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sage-soft flex items-center justify-center text-sage">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-ink">
                ¿Cuántas personas comen normalmente en casa?
              </h2>
              <p className="text-xs text-muted">
                Porciones base automáticas para el recetario y el Agente.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setPersonas((p) => Math.max(1, p - 1))}
                aria-label="Restar una persona"
                className="w-11 h-11 rounded-xl border border-line bg-cream hover:bg-sage-soft hover:border-sage/40 text-ink flex items-center justify-center transition-colors"
              >
                <Minus className="w-4 h-4" />
              </button>

              <div className="min-w-[84px] text-center">
                <span className="font-tech text-3xl font-bold text-ink block leading-none">
                  {personas}
                </span>
                <span className="text-xs text-muted">
                  {personas === 1 ? 'persona' : 'personas'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setPersonas((p) => p + 1)}
                aria-label="Sumar una persona"
                className="w-11 h-11 rounded-xl border border-line bg-cream hover:bg-sage-soft hover:border-sage/40 text-ink flex items-center justify-center transition-colors"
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
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold font-tech border transition-colors ${
                    personas === n
                      ? 'bg-sage border-sage text-white'
                      : 'bg-cream border-line text-muted hover:text-ink'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-surface rounded-2xl border border-line p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-ink">
              Secciones de tu despensa
            </h2>
            <p className="text-xs text-muted">
              Alimentos siempre está activo. Enciende las pestañas extra que
              usen en casa.
            </p>
          </div>

          <div className="divide-y divide-line">
            <div className="py-3.5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-cream border border-line flex items-center justify-center text-sage">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink">
                    Aseo y Limpieza
                  </p>
                  <p className="text-xs text-muted">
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
                  activarAseo ? 'bg-sage' : 'bg-line-strong'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-sm transition-transform ${
                    activarAseo ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="pt-3.5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-cream border border-line flex items-center justify-center text-terra">
                  <PawPrint className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink">Mascotas</p>
                  <p className="text-xs text-muted">
                    Perrarina, gatarina y cuidados de tus mascotas.
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={activarMascotas}
                onClick={() => setActivarMascotas((v) => !v)}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  activarMascotas ? 'bg-sage' : 'bg-line-strong'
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

        <section className="bg-surface rounded-2xl border border-line p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-terra-soft flex items-center justify-center text-terra">
              <DollarSign className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-ink">
                Tasa de cambio referencial (Bs / USD)
              </h2>
              <p className="text-xs text-muted">
                Convierte tus presupuestos y gastos familiares a bolívares.
              </p>
            </div>
          </div>

          <div className="relative max-w-xs">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted">
              Bs
            </span>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={tasaCambio}
              onChange={(e) => setTasaCambio(e.target.value)}
              className="w-full pl-11 pr-16 py-2.5 rounded-xl bg-cream border border-line text-sm font-semibold font-tech text-ink focus:outline-none focus:border-sage focus:bg-surface transition-colors"
            />
            <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-muted">
              por 1 USD
            </span>
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-terra hover:bg-terra-dark text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-60"
          >
            {saving ? 'Guardando cambios...' : 'Guardar configuración'}
          </button>
        </div>
      </form>
    </div>
  );
}
