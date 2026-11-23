import {
  BookOpen,
  Home,
  Package,
  Settings,
  ShoppingBasket,
  Users,
  Wallet,
} from 'lucide-react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useHogar } from '../context/HogarContext';

const NAV_ITEMS = [
  { to: '/', label: 'Inicio', icon: Home, end: true },
  { to: '/despensa', label: 'Despensa', icon: Package, end: false },
  { to: '/recetas', label: 'Recetas', icon: BookOpen, end: false },
  { to: '/compras', label: 'Compras', icon: ShoppingBasket, end: false },
  { to: '/gastos', label: 'Gastos', icon: Wallet, end: false },
];

export default function Layout() {
  const { hogar } = useHogar();
  const location = useLocation();
  const enConfig = location.pathname === '/configuracion';

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#2F2E2C] flex flex-col md:flex-row">
      {/* Barra lateral en escritorio */}
      <aside className="hidden md:flex md:flex-col md:w-64 md:fixed md:inset-y-0 bg-white border-r border-[#E8E2D9] px-5 py-6 justify-between">
        <div>
          <div className="flex items-center gap-3 px-2 mb-8">
            <div className="w-10 h-10 rounded-2xl bg-[#5C7C5E] text-white flex items-center justify-center font-bold text-lg shadow-sm">
              R
            </div>
            <div>
              <span className="font-display text-xl font-semibold tracking-tight text-[#2F2E2C] block leading-none">
                Resuelve
              </span>
              <span className="text-xs text-[#6E6A63]">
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
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#EEF3EE] text-[#5C7C5E]'
                      : 'text-[#6E6A63] hover:bg-[#FAF7F2] hover:text-[#2F2E2C]'
                  }`
                }
              >
                <Icon className="w-5 h-5 shrink-0" strokeWidth={1.9} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="pt-4 border-t border-[#E8E2D9] space-y-3">
          {hogar && (
            <div className="px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-xs text-[#6E6A63] flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#5C7C5E]" />
                En casa
              </span>
              <span className="font-semibold text-[#2F2E2C]">
                {hogar.cantidadPersonasBase}{' '}
                {hogar.cantidadPersonasBase === 1 ? 'persona' : 'personas'}
              </span>
            </div>
          )}

          <NavLink
            to="/configuracion"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#FDF2EE] text-[#D97757]'
                  : 'text-[#6E6A63] hover:bg-[#FAF7F2] hover:text-[#2F2E2C]'
              }`
            }
          >
            <Settings className="w-5 h-5 shrink-0" strokeWidth={1.9} />
            <span>Configurar hogar</span>
          </NavLink>
        </div>
      </aside>

      {/* Contenedor principal */}
      <div className="flex-1 flex flex-col md:pl-64 min-h-screen">
        {/* Cabecera superior (siempre con ícono de Configuración del hogar arriba) */}
        <header className="sticky top-0 z-30 bg-[#FAF7F2]/90 backdrop-blur-md border-b border-[#E8E2D9]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
            <div className="flex items-center gap-2.5 md:hidden">
              <div className="w-8 h-8 rounded-xl bg-[#5C7C5E] text-white flex items-center justify-center font-bold text-sm">
                R
              </div>
              <div>
                <span className="font-display text-lg font-semibold leading-none block">
                  Resuelve
                </span>
                <span className="text-[11px] text-[#6E6A63]">
                  {hogar?.nombre ?? 'Tu libreta del hogar'}
                </span>
              </div>
            </div>

            <div className="hidden md:flex items-center gap-2 text-sm text-[#6E6A63]">
              <span className="w-2 h-2 rounded-full bg-[#5C7C5E]" />
              <span>
                {hogar
                  ? `Tasa ref: Bs ${hogar.tasaCambioReferencia.toLocaleString('es-VE', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })} / ${hogar.monedaPrincipal}`
                  : 'Libreta del hogar'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {hogar && (
                <span className="md:hidden text-xs font-medium px-2.5 py-1 rounded-full bg-white border border-[#E8E2D9] text-[#6E6A63]">
                  {hogar.cantidadPersonasBase}{' '}
                  {hogar.cantidadPersonasBase === 1 ? 'pers.' : 'pers.'}
                </span>
              )}
              <NavLink
                to="/configuracion"
                aria-label="Configuración del hogar"
                title="Configuración del hogar"
                className={`p-2.5 rounded-xl border transition-colors ${
                  enConfig
                    ? 'bg-[#FDF2EE] border-[#D97757]/40 text-[#D97757]'
                    : 'bg-white border-[#E8E2D9] text-[#6E6A63] hover:text-[#2F2E2C] hover:border-[#D5CCC0]'
                }`}
              >
                <Settings className="w-5 h-5" strokeWidth={1.9} />
              </NavLink>
            </div>
          </div>
        </header>

        {/* Contenido de cada vista */}
        <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-10">
          <Outlet />
        </main>
      </div>

      {/* Barra de navegación inferior fija en móvil */}
      <nav
        aria-label="Navegación móvil"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E8E2D9] px-2 py-1.5"
      >
        <div className="grid grid-cols-5 gap-1 max-w-md mx-auto">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'text-[#5C7C5E] bg-[#EEF3EE]'
                    : 'text-[#6E6A63] hover:text-[#2F2E2C]'
                }`
              }
            >
              <Icon className="w-5 h-5 mb-0.5" strokeWidth={1.9} />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
