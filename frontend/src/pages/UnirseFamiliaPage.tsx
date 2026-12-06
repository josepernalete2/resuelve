import { CheckCircle2, Users } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useHogar } from '../context/HogarContext';
import { api } from '../services/api';
import type { InvitacionInfoResponse } from '../types/api';

const AVATARES = ['🧑', '👩', '👨', '👵', '👴', '👧', '👦', '🧑‍🍳'];

export default function UnirseFamiliaPage() {
  const { codigo = '' } = useParams<{ codigo: string }>();
  const navigate = useNavigate();
  const { user, invitado, entrarComoInvitado } = useAuth();
  const { refreshHogar, seleccionarMiembroActivo } = useHogar();

  const [info, setInfo] = useState<InvitacionInfoResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [nombre, setNombre] = useState('');
  const [avatarEmoji, setAvatarEmoji] = useState('👩');
  const [alergiasTexto, setAlergiasTexto] = useState('');
  const [disgustosTexto, setDisgustosTexto] = useState('');
  const [uniendose, setUniendose] = useState(false);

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

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!nombre.trim()) {
      setError('Escribe tu nombre para crear tu usuario familiar.');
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

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md aurora-card rounded-3xl border border-line p-6 sm:p-7 space-y-5 shadow-xl"
      >
        {loading ? (
          <div className="py-10 text-center text-sm text-muted">
            Verificando enlace familiar...
          </div>
        ) : !info ? (
          <div className="space-y-4 text-center py-4">
            <p className="text-sm text-terra-dark font-medium">
              {error ?? 'Invitación inválida.'}
            </p>
            <Link
              to="/"
              className="inline-block px-4 py-2.5 rounded-xl bg-sage text-white text-xs font-semibold"
            >
              Ir al inicio
            </Link>
          </div>
        ) : (
          <>
            <div className="space-y-2 text-center">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sage-soft text-sage text-xs font-semibold">
                <Users className="w-3.5 h-3.5" />
                Invitación de {info.anfitrionPrincipal}
              </span>
              <h1 className="text-2xl sm:text-3xl font-semibold text-ink">
                Únete a <span className="italic text-sage">{info.hogarNombre}</span>
              </h1>
              <p className="text-xs text-muted">
                Tendrás tu usuario independiente para registrar tus gastos y
                avisar qué falta en la hoja única de la familia.
              </p>
            </div>

            <div className="flex items-center justify-center gap-2 flex-wrap">
              {info.miembrosActuales.map((m) => (
                <span
                  key={m.id}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface border border-line text-xs text-ink"
                >
                  <span>{m.avatarEmoji}</span>
                  <span>{m.nombre}</span>
                </span>
              ))}
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-terra-soft border border-terra/30 text-xs text-terra-dark">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">
                  Elige tu ícono
                </label>
                <div className="grid grid-cols-8 gap-1.5">
                  {AVATARES.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setAvatarEmoji(em)}
                      className={`h-10 rounded-xl text-lg flex items-center justify-center border transition-all ${
                        avatarEmoji === em
                          ? 'bg-sage-soft border-sage scale-105'
                          : 'bg-surface border-line'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Tu nombre
                </label>
                <input
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Ej. Mamá, Carlos, Sofía..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-line text-sm text-ink focus:outline-none focus:border-sage"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  ¿Eres alérgico/a a algún alimento?{' '}
                  <span className="font-normal text-muted">(opcional, separa por comas)</span>
                </label>
                <input
                  type="text"
                  value={alergiasTexto}
                  onChange={(e) => setAlergiasTexto(e.target.value)}
                  placeholder="Ej. maní, mariscos, lactosa"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-line text-xs text-ink focus:outline-none focus:border-sage"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  ¿Qué ingrediente prefieres evitar?{' '}
                  <span className="font-normal text-muted">(opcional)</span>
                </label>
                <input
                  type="text"
                  value={disgustosTexto}
                  onChange={(e) => setDisgustosTexto(e.target.value)}
                  placeholder="Ej. cebolla, cilantro"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-line text-xs text-ink focus:outline-none focus:border-sage"
                />
              </div>

              <button
                type="submit"
                disabled={uniendose}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-sage hover:bg-sage-dark text-white text-sm font-semibold transition-colors disabled:opacity-60"
              >
                <CheckCircle2 className="w-4 h-4" />
                {uniendose ? 'Creando tu perfil...' : 'Entrar al hogar familiar'}
              </button>
            </form>
          </>
        )}
      </motion.div>
    </div>
  );
}
