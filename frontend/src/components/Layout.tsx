import {
  BookOpen,
  Home,
  LogOut,
  Moon,
  Package,
  Settings,
  ShoppingBasket,
  Sun,
  Wallet,
} from 'lucide-react';
import { motion } from 'motion/react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useHogar } from '../context/HogarContext';
import { useTheme } from '../context/ThemeContext';
import AgenteDrawer from './AgenteDrawer';

const NAV_ITEMS = [
  { to: '/', label: 'Inicio', icon: Home, end: true },
  { to: '/despensa', label: 'Despensa', icon: Package, end: false },
  { to: '/recetas', label: 'Recetas', icon: BookOpen, end: false },
  { to: '/compras', label: 'Compras', icon: ShoppingBasket, end: false },
  { to: '/gastos', label: 'Gastos', icon: Wallet, end: false },
];

function Logo({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const dim =
    size === 'sm'
      ? 'w-8 h-8 text-sm rounded-xl'
      : 'w-10 h-10 text-lg rounded-2xl';
  return (
    <div
      className={`${dim} bg-gradient-to-br from-sage via-sage to-terra text-white flex items-center justify-center font-bold font-tech shadow-md`}
    >
      R
    </div>
  );
}

export default function Layout() {
  const { hogar, miembros, miembroActivo, seleccionarMiembroActivo } =
    useHogar();
  const { tema, alternarTema } = useTheme();
  const { user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const enConfig = location.pathname === '/configuracion';

  async function handleSalir() {
    await signOut();
    navigate('/login', { replace: true });
  }

  const botonIcono =
    'p-2.5 rounded-xl border border-line bg-surface text-muted hover:text-ink hover:border-line-strong transition-colors';

  return (
    <div className="min-h-screen text-ink flex flex-col md:flex-row">
      {/* Barra lateral en escritorio */}
      <aside className="hidden md:flex md:flex-col md:w-64 md:fixed md:inset-y-0 bg-surface border-r border-line px-5 py-6 justify-between z-30">
        <div>
          <div className="flex items-center gap-3 px-2 mb-8">
            <Logo />
            <div>
              <span className="font-display text-xl font-semibold tracking-tight text-ink block leading-none">
                Resuelve
              </span>
              <span className="text-xs text-muted">
                {hogar?.nombre ?? 'Mi Hogar'}
              </span>
            </div>
          </div>

          <nav className="space-y-1.5" aria-label="Navegación principal">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive ? 'text-sage' : 'text-muted hover:text-ink'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="nav-activo-desktop"
                        className="absolute inset-0 rounded-xl bg-sage-soft border border-sage/20"
                        transition={{
                          type: 'spring',
                          stiffness: 380,
                          damping: 32,
                        }}
                      />
                    )}
                    <Icon className="relative w-5 h-5 shrink-0" strokeWidth={1.9} />
                    <span className="relative">{label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="pt-4 border-t border-line space-y-3">
          {/* Selector de usuario familiar independiente */}
          {miembros.length > 0 && (
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-muted px-1 block">
                Usuario activo en casa
              </label>
              <select
                value={miembroActivo?.id ?? ''}
                onChange={(e) => seleccionarMiembroActivo(e.target.value)}
                aria-label="Cambiar miembro familiar activo"
                className="w-full px-3 py-2 rounded-xl bg-cream/80 border border-line text-xs font-semibold text-ink focus:outline-none focus:border-sage"
              >
                {miembros.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.avatarEmoji} {m.nombre}
                    {m.rol === 'PRINCIPAL' ? ' (Principal)' : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          <NavLink
            to="/configuracion"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                isActive ? 'bg-terra-soft text-terra' : 'text-muted hover:text-ink'
              }`
            }
          >
            <Settings className="w-5 h-5 shrink-0" strokeWidth={1.9} />
            <span>Familia y ajustes</span>
          </NavLink>

          <button
            type="button"
            onClick={() => void handleSalir()}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-muted hover:text-terra transition-colors"
          >
            <LogOut className="w-5 h-5 shrink-0" strokeWidth={1.9} />
            <span>{user ? 'Cerrar sesión' : 'Salir del modo invitado'}</span>
          </button>
        </div>
      </aside>

      {/* Contenedor principal */}
      <div className="flex-1 flex flex-col md:pl-64 min-h-screen">
        <header className="sticky top-0 z-30 bg-cream/70 backdrop-blur-xl border-b border-line">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 md:hidden min-w-0">
              <Logo size="sm" />
              <div className="min-w-0">
                <span className="font-display text-lg font-semibold leading-none block truncate">
                  Resuelve
                </span>
                <span className="text-[11px] text-muted truncate block">
                  {hogar?.nombre ?? 'Tu libreta del hogar'}
                </span>
              </div>
            </div>

            <div className="hidden md:flex items-center gap-2 text-sm text-muted">
              <span className="relative flex w-2 h-2">
                <span className="absolute inline-flex h-full w-full rounded-full bg-sage opacity-60 animate-ping" />
                <span className="relative inline-flex w-2 h-2 rounded-full bg-sage" />
              </span>
              <span className="font-tech">
                {hogar
                  ? `Tasa ref: Bs ${hogar.tasaCambioReferencia.toLocaleString('es-VE', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })} / ${hogar.monedaPrincipal}`
                  : 'Libreta del hogar'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {miembros.length > 0 && (
                <select
                  value={miembroActivo?.id ?? ''}
                  onChange={(e) => seleccionarMiembroActivo(e.target.value)}
                  aria-label="Usuario familiar activo"
                  className="md:hidden max-w-[130px] px-2.5 py-2 rounded-xl bg-surface border border-line text-xs font-semibold text-ink truncate"
                >
                  {miembros.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.avatarEmoji} {m.nombre}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                onClick={alternarTema}
                aria-label={
                  tema === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
                }
                title={tema === 'dark' ? 'Modo claro' : 'Modo noche'}
                className={botonIcono}
              >
                <motion.span
                  key={tema}
                  initial={{ rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  transition={{ duration: 0.3 }}
                  className="block"
                >
                  {tema === 'dark' ? (
                    <Sun className="w-5 h-5" />
                  ) : (
                    <Moon className="w-5 h-5" />
                  )}
                </motion.span>
              </button>

              <NavLink
                to="/configuracion"
                aria-label="Configuración del hogar y familia"
                title="Familia y configuración"
                className={
                  enConfig
                    ? 'p-2.5 rounded-xl border bg-terra-soft border-terra/40 text-terra'
                    : botonIcono
                }
              >
                <Settings className="w-5 h-5" strokeWidth={1.9} />
              </NavLink>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 pb-28 md:pb-12">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      {/* Asistente del hogar flotante */}
      <AgenteDrawer />

      {/* Barra inferior flotante en móvil */}
      <nav
        aria-label="Navegación móvil"
        className="md:hidden fixed bottom-3 inset-x-3 z-40 bg-surface/90 border border-line rounded-3xl px-2 py-1.5 shadow-xl"
      >
        <div className="grid grid-cols-5 gap-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `relative flex flex-col items-center justify-center py-1.5 rounded-2xl text-[11px] font-medium transition-colors ${
                  isActive ? 'text-sage' : 'text-muted'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="nav-activo-movil"
                      className="absolute inset-0 rounded-2xl bg-sage-soft"
                      transition={{
                        type: 'spring',
                        stiffness: 400,
                        damping: 32,
                      }}
                    />
                  )}
                  <Icon className="relative w-5 h-5 mb-0.5" strokeWidth={1.9} />
                  <span className="relative">{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
