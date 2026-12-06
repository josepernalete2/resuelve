import { ArrowLeft, Mail, Moon, Sparkles, Sun } from 'lucide-react';
import { motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.98.66-2.23 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.11A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.11V7.05H2.18A11 11 0 0 0 1 12c0 1.78.43 3.45 1.18 4.95l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.05l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
      />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor" aria-hidden="true">
      <path d="M16.37 12.6c-.02-2.27 1.86-3.37 1.94-3.42-1.06-1.55-2.7-1.76-3.28-1.78-1.4-.14-2.73.82-3.44.82-.71 0-1.8-.8-2.96-.78-1.52.02-2.93.89-3.71 2.25-1.59 2.75-.41 6.81 1.13 9.04.76 1.09 1.66 2.31 2.84 2.27 1.14-.05 1.57-.73 2.95-.73 1.37 0 1.76.73 2.96.71 1.23-.02 2-1.11 2.74-2.21.87-1.26 1.22-2.49 1.24-2.55-.03-.01-2.38-.91-2.41-3.62zM14.11 5.94c.63-.76 1.05-1.82.93-2.88-.9.04-2 .6-2.65 1.36-.58.67-1.09 1.75-.95 2.79 1.01.08 2.04-.51 2.67-1.27z" />
    </svg>
  );
}

type Paso = 'inicio' | 'codigo';

export default function LoginPage() {
  const {
    authHabilitado,
    user,
    invitado,
    entrarComoInvitado,
    signInWithGoogle,
    signInWithApple,
    enviarCodigoCorreo,
    verificarCodigoCorreo,
  } = useAuth();
  const { tema, alternarTema } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const destino =
    (location.state as { from?: string } | null)?.from ?? '/';

  const [paso, setPaso] = useState<Paso>('inicio');
  const [email, setEmail] = useState('');
  const [codigo, setCodigo] = useState('');
  const [cargando, setCargando] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  if (user || invitado) {
    return <Navigate to={destino} replace />;
  }

  async function ejecutar(accion: string, fn: () => Promise<void>) {
    try {
      setCargando(accion);
      setError(null);
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Algo salió mal. Intenta de nuevo.');
    } finally {
      setCargando(null);
    }
  }

  async function handleEnviarCodigo(e: FormEvent) {
    e.preventDefault();
    const correo = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      setError('Escribe un correo electrónico válido.');
      return;
    }
    await ejecutar('correo', async () => {
      await enviarCodigoCorreo(correo);
      setEmail(correo);
      setPaso('codigo');
      setAviso(`Te enviamos un código de 6 dígitos a ${correo}. También puedes tocar el enlace del correo.`);
    });
  }

  async function handleVerificar(e: FormEvent) {
    e.preventDefault();
    if (!/^\d{6}$/.test(codigo.trim())) {
      setError('El código debe tener 6 dígitos.');
      return;
    }
    await ejecutar('verificar', async () => {
      await verificarCodigoCorreo(email, codigo.trim());
      navigate(destino, { replace: true });
    });
  }

  const botonSocial =
    'w-full flex items-center justify-center gap-3 px-4 py-3 rounded-2xl border border-line bg-surface text-sm font-semibold text-ink hover:border-line-strong hover:-translate-y-0.5 transition-all disabled:opacity-60 disabled:hover:translate-y-0';

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10 relative">
      <button
        type="button"
        onClick={alternarTema}
        aria-label={tema === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
        className="absolute top-5 right-5 p-2.5 rounded-xl border border-line bg-surface text-muted hover:text-ink transition-colors"
      >
        {tema === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
      </button>

      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md"
      >
        {/* Marca */}
        <div className="text-center mb-8 space-y-3">
          <motion.div
            initial={{ rotate: -12, scale: 0.6 }}
            animate={{ rotate: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 220, damping: 14, delay: 0.1 }}
            className="mx-auto w-16 h-16 rounded-3xl bg-gradient-to-br from-sage via-sage to-terra text-white flex items-center justify-center text-2xl font-bold font-tech shadow-lg"
          >
            R
          </motion.div>
          <h1 className="text-3xl sm:text-4xl font-semibold text-ink">
            Tu cocina, <span className="italic text-sage">en orden</span>.
          </h1>
          <p className="text-sm text-muted max-w-xs mx-auto">
            Despensa, recetas, compras y gastos de toda la familia en un solo lugar.
          </p>
        </div>

        <div className="aurora-card rounded-3xl border border-line p-6 sm:p-7 space-y-5 shadow-xl">
          {!authHabilitado && (
            <div className="p-3.5 rounded-2xl bg-terra-soft border border-terra/30 text-xs text-terra-dark flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                <strong>Modo beta:</strong> el inicio de sesión todavía no está conectado.
                Puedes entrar como invitado mientras configuramos Supabase.
              </span>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-2xl bg-terra-soft border border-terra/30 text-sm text-terra-dark">
              {error}
            </div>
          )}

          {paso === 'inicio' ? (
            <>
              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={!authHabilitado || cargando !== null}
                  onClick={() => void ejecutar('google', signInWithGoogle)}
                  className={botonSocial}
                >
                  <GoogleIcon />
                  {cargando === 'google' ? 'Conectando…' : 'Continuar con Google'}
                </button>

                <button
                  type="button"
                  disabled={!authHabilitado || cargando !== null}
                  onClick={() => void ejecutar('apple', signInWithApple)}
                  className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-2xl bg-ink text-cream text-sm font-semibold hover:-translate-y-0.5 transition-all disabled:opacity-60 disabled:hover:translate-y-0"
                >
                  <AppleIcon />
                  {cargando === 'apple' ? 'Conectando…' : 'Continuar con Apple'}
                </button>
              </div>

              <div className="flex items-center gap-3 text-xs text-muted">
                <span className="flex-1 h-px bg-line" />
                o con tu correo
                <span className="flex-1 h-px bg-line" />
              </div>

              <form onSubmit={handleEnviarCodigo} className="space-y-3">
                <div className="relative">
                  <Mail className="w-4 h-4 text-muted absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tucorreo@ejemplo.com"
                    disabled={!authHabilitado}
                    className="w-full pl-11 pr-4 py-3 rounded-2xl bg-surface border border-line text-sm text-ink placeholder:text-muted/70 focus:outline-none focus:border-sage transition-colors disabled:opacity-60"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!authHabilitado || cargando !== null}
                  className="w-full px-4 py-3 rounded-2xl bg-terra hover:bg-terra-dark text-white text-sm font-semibold transition-colors disabled:opacity-60"
                >
                  {cargando === 'correo' ? 'Enviando código…' : 'Recibir código de acceso'}
                </button>
              </form>

              {!authHabilitado && (
                <button
                  type="button"
                  onClick={() => {
                    entrarComoInvitado();
                    navigate(destino, { replace: true });
                  }}
                  className="w-full px-4 py-3 rounded-2xl bg-sage hover:bg-sage-dark text-white text-sm font-semibold transition-colors"
                >
                  Entrar como invitado
                </button>
              )}
            </>
          ) : (
            <form onSubmit={handleVerificar} className="space-y-4">
              <button
                type="button"
                onClick={() => {
                  setPaso('inicio');
                  setCodigo('');
                  setAviso(null);
                  setError(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Usar otro método
              </button>

              {aviso && (
                <p className="text-sm text-muted leading-relaxed">{aviso}</p>
              )}

              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))}
                placeholder="••••••"
                autoFocus
                className="w-full text-center tracking-[0.6em] font-tech text-2xl py-3.5 rounded-2xl bg-surface border border-line text-ink focus:outline-none focus:border-sage"
              />

              <button
                type="submit"
                disabled={cargando !== null}
                className="w-full px-4 py-3 rounded-2xl bg-sage hover:bg-sage-dark text-white text-sm font-semibold transition-colors disabled:opacity-60"
              >
                {cargando === 'verificar' ? 'Verificando…' : 'Entrar a mi hogar'}
              </button>
            </form>
          )}
        </div>

        <p className="text-center text-[11px] text-muted mt-6">
          Resuelve v1.1 Beta · Hecho en Venezuela 🇻🇪
        </p>
      </motion.div>
    </div>
  );
}
