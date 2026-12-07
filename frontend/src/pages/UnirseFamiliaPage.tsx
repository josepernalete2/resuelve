import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  QrCode,
  Share2,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import QRCode from 'qrcode';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useHogar } from '../context/HogarContext';
import { api } from '../services/api';
import type { InvitacionInfoResponse } from '../types/api';

const AVATARES = ['🧑', '👩', '👨', '👵', '👴', '👧', '👦', '🧑‍🍳'];

export default function UnirseFamiliaPage() {
  const { codigo = '' } = useParams<{ codigo: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, invitado, entrarComoInvitado } = useAuth();
  const { refreshHogar, seleccionarMiembroActivo } = useHogar();

  const [info, setInfo] = useState<InvitacionInfoResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [nombre, setNombre] = useState(searchParams.get('nombre') ?? '');
  const [avatarEmoji, setAvatarEmoji] = useState('👩');
  const [mostrarOpcional, setMostrarOpcional] = useState(false);
  const [alergiasTexto, setAlergiasTexto] = useState('');
  const [disgustosTexto, setDisgustosTexto] = useState('');
  const [uniendose, setUniendose] = useState(false);

  // Compartir por WhatsApp / Enlace / Código QR opcional
  const [mostrarQr, setMostrarQr] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiado, setCopiado] = useState(false);

  const enlaceDirecto = useMemo(() => {
    const cod = info?.codigoInvitacion ?? codigo;
    return cod ? `${window.location.origin}/unirse/${cod}` : window.location.href;
  }, [info?.codigoInvitacion, codigo]);

  useEffect(() => {
    if (!codigo) {
      setError('Código de invitación vacío.');
      setLoading(false);
      return;
    }
    api
      .consultarInvitacion(codigo)
      .then((res) => setInfo(res))
      .catch((err) =>
        setError(
          err instanceof Error
            ? err.message
            : 'No se encontró la invitación familiar.',
        ),
      )
      .finally(() => setLoading(false));
  }, [codigo]);

  useEffect(() => {
    if (!mostrarQr || !enlaceDirecto) return;
    QRCode.toDataURL(enlaceDirecto, {
      width: 240,
      margin: 2,
      color: {
        dark: '#2F2E2C',
        light: '#FAF7F2',
      },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [mostrarQr, enlaceDirecto]);

  async function handleEntrarComoExistente(miembroId: string) {
    if (!user && !invitado) {
      entrarComoInvitado();
    }
    await refreshHogar();
    seleccionarMiembroActivo(miembroId);
    navigate('/', { replace: true });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!nombre.trim()) {
      setError('Escribe tu nombre para entrar.');
      return;
    }

    try {
      setUniendose(true);
      setError(null);
      const res = await api.unirseAFamilia(codigo, {
        nombre: nombre.trim(),
        email: user?.email ?? null,
        authUserId: user?.id ?? null,
        avatarEmoji,
        alergias: alergiasTexto
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        noLeGusta: disgustosTexto
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });

      if (!user && !invitado) {
        entrarComoInvitado();
      }
      await refreshHogar();
      seleccionarMiembroActivo(res.miembro.id);
      navigate('/', { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos unirte al hogar en este momento.',
      );
    } finally {
      setUniendose(false);
    }
  }

  function compartirPorWhatsApp() {
    const casa = info?.hogarNombre ?? 'nuestra casa';
    const texto = `🏡 ¡Hola familia! Toca este enlace para entrar en 1 clic a *${casa}* en Resuelve y compartir el menú y la lista de compras:\n${enlaceDirecto}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(texto)}`,
      '_blank',
      'noopener,noreferrer',
    );
  }

  async function copiarEnlace() {
    try {
      await navigator.clipboard.writeText(enlaceDirecto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      // ignorar
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-surface-solid rounded-3xl border border-line p-6 sm:p-7 space-y-5 shadow-xl"
      >
        {loading ? (
          <div className="py-10 text-center text-sm text-muted">
            Abriendo invitación familiar...
          </div>
        ) : !info ? (
          <div className="space-y-4 text-center py-4">
            <p className="text-sm text-terra-dark font-medium">
              {error ?? 'Invitación inválida.'}
            </p>
            <Link
              to="/"
              className="inline-block px-4 py-2.5 rounded-2xl bg-sage text-white text-xs font-semibold"
            >
              Ir al inicio
            </Link>
          </div>
        ) : (
          <>
            {/* Encabezado cálido */}
            <div className="space-y-2 text-center">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sage-soft text-sage text-xs font-semibold">
                <Users className="w-3.5 h-3.5" />
                Invitación de {info.anfitrionPrincipal}
              </span>
              <h1 className="text-2xl sm:text-3xl font-semibold text-ink">
                Bienvenido a{' '}
                <span className="italic text-sage">{info.hogarNombre}</span>
              </h1>
              <p className="text-xs sm:text-sm text-muted">
                Entra en un toque para compartir las recetas y la lista de
                compras de la casa.
              </p>
            </div>

            {/* Opción A: 1 clic si ya apareces en la familia */}
            {info.miembrosActuales.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted text-center">
                  ¿Ya estás aquí? Toca tu nombre para entrar directo:
                </p>
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  {info.miembrosActuales.map((m) => (
                    <motion.button
                      key={m.id}
                      whileTap={{ scale: 0.95 }}
                      type="button"
                      onClick={() => void handleEntrarComoExistente(m.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-cream hover:bg-sage-soft border border-line hover:border-sage text-xs font-semibold text-ink transition-colors"
                    >
                      <span className="text-base">{m.avatarEmoji}</span>
                      <span>Soy {m.nombre}</span>
                    </motion.button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center gap-3 text-[11px] text-muted">
              <span className="flex-1 h-px bg-line" />
              o únete como nuevo familiar
              <span className="flex-1 h-px bg-line" />
            </div>

            {error && (
              <div className="p-3 rounded-2xl bg-terra-soft border border-terra/30 text-xs text-terra-dark">
                {error}
              </div>
            )}

            {/* Opción B: Flujo ultra corto (solo nombre + emoji + 1 clic) */}
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="grid grid-cols-8 gap-1.5">
                {AVATARES.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setAvatarEmoji(em)}
                    className={`h-10 rounded-xl text-lg flex items-center justify-center border transition-all ${
                      avatarEmoji === em
                        ? 'bg-sage-soft border-sage scale-105'
                        : 'bg-cream border-line'
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>

              <input
                type="text"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Escribe tu nombre (ej. Mamá, Carlos...)"
                className="w-full px-4 py-3 rounded-2xl bg-cream border border-line text-sm text-ink focus:outline-none focus:border-sage focus:bg-surface"
                autoFocus
              />

              {/* Alergias/gustos plegados para cero fricción */}
              <div>
                <button
                  type="button"
                  onClick={() => setMostrarOpcional((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-ink"
                >
                  {mostrarOpcional ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                  ¿Alguna alergia o comida que evites? (opcional)
                </button>

                {mostrarOpcional && (
                  <div className="mt-2.5 space-y-2">
                    <input
                      type="text"
                      value={alergiasTexto}
                      onChange={(e) => setAlergiasTexto(e.target.value)}
                      placeholder="Alergias (ej. maní, lactosa)"
                      className="w-full px-3.5 py-2 rounded-xl bg-cream border border-line text-xs text-ink"
                    />
                    <input
                      type="text"
                      value={disgustosTexto}
                      onChange={(e) => setDisgustosTexto(e.target.value)}
                      placeholder="Prefiero sin... (ej. cebolla, cilantro)"
                      className="w-full px-3.5 py-2 rounded-xl bg-cream border border-line text-xs text-ink"
                    />
                  </div>
                )}
              </div>

              <motion.button
                whileTap={{ scale: 0.97 }}
                type="submit"
                disabled={uniendose}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-2xl bg-terra hover:bg-terra-dark text-white text-sm font-semibold shadow-xs transition-colors disabled:opacity-60"
              >
                <CheckCircle2 className="w-4 h-4" />
                {uniendose ? 'Entrando a casa...' : 'Entrar a la familia'}
              </motion.button>
            </form>

            {/* Acciones rápidas para reenviar a otro familiar por WhatsApp o mostrar QR */}
            <div className="pt-4 border-t border-line space-y-3">
              <p className="text-[11px] font-medium text-muted text-center">
                ¿Quieres pasarle este enlace a otro familiar?
              </p>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={compartirPorWhatsApp}
                  className="col-span-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-2xl bg-sage hover:bg-sage-dark text-white text-xs font-semibold transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  WhatsApp
                </button>

                <button
                  type="button"
                  onClick={() => void copiarEnlace()}
                  className="col-span-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-2xl bg-cream border border-line hover:border-sage text-xs font-semibold text-ink transition-colors"
                >
                  {copiado ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-sage" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Enlace
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setMostrarQr((v) => !v)}
                  className={`col-span-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-2xl border text-xs font-semibold transition-colors ${
                    mostrarQr
                      ? 'bg-sage-soft border-sage text-sage'
                      : 'bg-cream border-line text-ink hover:border-sage'
                  }`}
                >
                  <QrCode className="w-3.5 h-3.5" />
                  Código QR
                </button>
              </div>

              {mostrarQr && qrDataUrl && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="p-4 rounded-2xl bg-cream border border-line flex flex-col items-center gap-2"
                >
                  <img
                    src={qrDataUrl}
                    alt={`Código QR para unirse a ${info.hogarNombre}`}
                    className="w-44 h-44 rounded-xl border border-line"
                  />
                  <span className="text-[11px] text-muted text-center">
                    Apunta con la cámara del teléfono para entrar directo
                  </span>
                </motion.div>
              )}
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
}
