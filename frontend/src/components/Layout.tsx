import {
  BookOpen,
  Check,
  ChevronDown,
  Home,
  LogOut,
  Moon,
  Package,
  Settings,
  ShoppingBasket,
  Sun,
  Wallet,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useHogar } from '../context/HogarContext';
import { useTheme } from '../context/ThemeContext';
import AgenteDrawer from './AgenteDrawer';

/**
 * Máximo 4 pestañas principales para el uso diario del hogar.
 * Gastos y Configuración viven en el menú de perfil/familia superior.
 */
const NAV_ITEMS = [
  { to: '/', label: 'Inicio', icon: Home, end: true },
  { to: '/despensa', label: 'Despensa', icon: Package, end: false },
  { to: '/recetas', label: 'Recetas', icon: BookOpen, end: false },
  { to: '/compras', label: 'Compras', icon: ShoppingBasket, end: false },
];

function Logo({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const dim =
    size === 'sm'
      ? 'w-8 h-8 text-sm rounded-xl'
      : 'w-10 h-10 text-lg rounded-2xl';
  return (
    <div
      className={`${dim} bg-sage text-white flex items-center justify-center font-display font-semibold shadow-xs`}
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

  const [menuAbierto, setMenuAbierto] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  // Cerrar el menú secundario al cambiar de ruta o hacer clic fuera
  useEffect(() => {
    setMenuAbierto(false);
  }, [location.pathname]);

  useEffect(() => {
    function cerrarAlClicFuera(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuAbierto(false);
      }
    }
    function cerrarConEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenuAbierto(false);
    }
    if (menuAbierto) {
      document.addEventListener('mousedown', cerrarAlClicFuera);
      document.addEventListener('keydown', cerrarConEscape);
    }
    return () => {
      document.removeEventListener('mousedown', cerrarAlClicFuera);
      document.removeEventListener('keydown', cerrarConEscape);
    };
  }, [menuAbierto]);

  async function handleSalir() {
    setMenuAbierto(false);
    await signOut();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen text-ink flex flex-col md:flex-row">
      {/* Barra lateral limpia en escritorio */}
      <aside className="hidden md:flex md:flex-col md:w-60 md:fixed md:inset-y-0 bg-surface border-r border-line px-4 py-6 justify-between z-30">
        <div>
          <Link to="/" className="flex items-center gap-3 px-2 mb-8">
            <Logo />
            <div className="min-w-0">
              <span className="font-display text-xl font-semibold tracking-tight text-ink block leading-none">
                Resuelve
              </span>
              <span className="text-xs text-muted truncate block mt-0.5">
                {hogar?.nombre ?? 'Nuestra casa'}
              </span>
            </div>
          </Link>

          <nav className="space-y-1" aria-label="Navegación principal">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `relative flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-colors ${
                    isActive ? 'text-sage font-semibold' : 'text-muted hover:text-ink'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="nav-activo-desktop"
                        className="absolute inset-0 rounded-2xl bg-sage-soft"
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

        {/* Accesos secundarios tranquilos en escritorio */}
        <div className="pt-4 border-t border-line space-y-1">
          <NavLink
            to="/gastos"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-colors ${
                isActive ? 'bg-sage-soft text-sage font-semibold' : 'text-muted hover:text-ink'
              }`
            }
          >
            <Wallet className="w-4 h-4 shrink-0" strokeWidth={1.9} />
            <span>Gastos de la casa</span>
          </NavLink>

          <NavLink
            to="/configuracion"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-colors ${
                isActive ? 'bg-terra-soft text-terra font-semibold' : 'text-muted hover:text-ink'
              }`
            }
          >
            <Settings className="w-4 h-4 shrink-0" strokeWidth={1.9} />
            <span>Familia y ajustes</span>
          </NavLink>
        </div>
      </aside>

      {/* Contenedor principal */}
      <div className="flex-1 flex flex-col md:pl-60 min-h-screen">
        {/* Header superior minimalista con menú de Perfil / Familia */}
        <header className="sticky top-0 z-30 bg-cream/85 backdrop-blur-md border-b border-line/80">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
            <Link to="/" className="flex items-center gap-2.5 md:hidden min-w-0">
              <Logo size="sm" />
              <div className="min-w-0">
                <span className="font-display text-lg font-semibold leading-none block truncate">
                  {hogar?.nombre ?? 'Resuelve'}
                </span>
                <span className="text-[11px] text-muted truncate block mt-0.5">
                  Libreta familiar
                </span>
              </div>
            </Link>

            <div className="hidden md:block text-sm text-muted">
              {hogar?.nombre ?? 'Nuestra casa'}
            </div>

            {/* Menú secundario en el ícono de perfil/familia */}
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuAbierto((v) => !v)}
                aria-expanded={menuAbierto}
                aria-haspopup="menu"
                aria-label="Abrir menú de familia y opciones"
                className="inline-flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full bg-surface border border-line hover:border-line-strong transition-colors shadow-2xs"
              >
                <span className="w-8 h-8 rounded-full bg-sage-soft text-base flex items-center justify-center">
                  {miembroActivo?.avatarEmoji ?? '🏡'}
                </span>
                <span className="text-xs sm:text-sm font-semibold text-ink max-w-[110px] truncate">
                  {miembroActivo?.nombre ?? 'Familia'}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-muted transition-transform ${
                    menuAbierto ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {menuAbierto && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.16 }}
                    role="menu"
                    className="absolute right-0 mt-2 w-72 rounded-3xl bg-surface-solid border border-line shadow-xl p-3 space-y-2 z-50"
                  >
                    {/* Selector rápido de familiar */}
                    {miembros.length > 0 && (
                      <div className="px-2 pt-1 pb-2 border-b border-line">
                        <p className="text-[11px] font-semibold text-muted mb-2">
                          ¿Quién está usando la libreta?
                        </p>
                        <div className="space-y-1 max-h-40 overflow-y-auto">
                          {miembros.map((m) => {
                            const esActivo = miembroActivo?.id === m.id;
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => {
                                  seleccionarMiembroActivo(m.id);
                                  setMenuAbierto(false);
                                }}
                                className={`w-full flex items-center justify-between px-2.5 py-2 rounded-2xl text-xs font-medium transition-colors ${
                                  esActivo
                                    ? 'bg-sage-soft text-sage font-semibold'
                                    : 'text-ink hover:bg-cream'
                                }`}
                              >
                                <span className="flex items-center gap-2 truncate">
                                  <span className="text-base">{m.avatarEmoji}</span>
                                  <span className="truncate">{m.nombre}</span>
                                </span>
                                {esActivo && <Check className="w-4 h-4 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Vistas secundarias: Gastos y Configuración */}
                    <div className="space-y-1">
                      <Link
                        to="/gastos"
                        role="menuitem"
                        className="flex items-center gap-3 px-3 py-2.5 rounded-2xl hover:bg-cream transition-colors"
                      >
                        <div className="w-9 h-9 rounded-xl bg-sage-soft text-sage flex items-center justify-center shrink-0">
                          <Wallet className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-ink leading-tight">
                            Gastos de la casa
                          </p>
                          <p className="text-[11px] text-muted">
                            Lo que llevamos este mes
                          </p>
                        </div>
                      </Link>

                      <Link
                        to="/configuracion"
                        role="menuitem"
                        className="flex items-center gap-3 px-3 py-2.5 rounded-2xl hover:bg-cream transition-colors"
                      >
                        <div className="w-9 h-9 rounded-xl bg-terra-soft text-terra flex items-center justify-center shrink-0">
                          <Settings className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-ink leading-tight">
                            Familia y ajustes
                          </p>
                          <p className="text-[11px] text-muted">
                            Invitar familiares, alergias y tasa
                          </p>
                        </div>
                      </Link>
                    </div>

                    {/* Tema y salida */}
                    <div className="pt-2 border-t border-line flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={alternarTema}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-cream hover:bg-line/50 text-xs font-medium text-ink transition-colors"
                      >
                        {tema === 'dark' ? (
                          <>
                            <Sun className="w-3.5 h-3.5 text-terra" />
                            Modo día
                          </>
                        ) : (
                          <>
                            <Moon className="w-3.5 h-3.5 text-sage" />
                            Modo noche
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleSalir()}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl hover:bg-terra-soft text-xs font-medium text-muted hover:text-terra transition-colors"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        {user ? 'Salir' : 'Cerrar'}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 pt-5 pb-28 md:pb-12">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      {/* Ayudante de cocina */}
      <AgenteDrawer />

      {/* Barra inferior móvil limpia: solo las 4 pestañas diarias */}
      <nav
        aria-label="Navegación móvil"
        className="md:hidden fixed bottom-3 inset-x-4 z-40 bg-surface-solid/95 backdrop-blur-md border border-line rounded-3xl px-2 py-1.5 shadow-lg"
      >
        <div className="grid grid-cols-4 gap-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `relative flex flex-col items-center justify-center py-2 rounded-2xl text-xs font-medium transition-colors ${
                  isActive ? 'text-sage font-semibold' : 'text-muted'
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
