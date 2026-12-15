import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  UtensilsCrossed,
  AlertTriangle,
  Wallet,
  BookOpen,
  Users,
  LogOut,
  Menu,
  X,
  UserCheck,
  MapPin,
} from 'lucide-react';
import LogoDonRodo from './LogoDonRodo';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    {
      to: '/pedidos',
      label: 'Pedidos & Mesas',
      desc: 'Salón y comandas',
      icon: UtensilsCrossed,
      show: true,
    },
    {
      to: '/incidencias',
      label: 'Incidencias / Anulaciones',
      desc: 'Control y devoluciones',
      icon: AlertTriangle,
      show: true,
    },
    {
      to: '/caja',
      label: 'Cierre de Caja',
      desc: 'Diario y mensual',
      icon: Wallet,
      show: true,
    },
    {
      to: '/platos',
      label: 'Carta / Platos',
      desc: 'Menú y stock',
      icon: BookOpen,
      show: true,
    },
    {
      to: '/usuarios',
      label: 'Usuarios & Backup',
      desc: 'Meseros y SQL',
      icon: Users,
      show: isAdmin,
    },
  ].filter((item) => item.show);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen flex bg-[#F5F5F4] text-[#1C1917]">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 bg-[#1C1917] text-stone-100 shrink-0 sticky top-0 h-screen border-r border-stone-800">
        <div className="px-5 py-5 border-b border-stone-800">
          <LogoDonRodo variant="dark" size="md" />
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto">
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-stone-400">
            Módulos del Sistema
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                    isActive
                      ? 'bg-[#D97706] text-white shadow-sm'
                      : 'text-stone-300 hover:bg-stone-800/80 hover:text-white'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`w-5 h-5 shrink-0 ${
                        isActive ? 'text-white' : 'text-amber-500/90'
                      }`}
                    />
                    <div className="leading-tight">
                      <div className="text-sm font-semibold">{item.label}</div>
                      <div
                        className={`text-[11px] ${
                          isActive ? 'text-amber-100' : 'text-stone-400'
                        }`}
                      >
                        {item.desc}
                      </div>
                    </div>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-stone-800 space-y-3">
          <div className="rounded-xl bg-stone-800/70 px-3 py-2.5 text-xs text-stone-300">
            <div className="font-semibold text-amber-400">Sabor Criollo &amp; Brasas</div>
            <div className="flex items-center gap-1.5 mt-1 text-stone-400">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>San Juan de Miraflores</span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-stone-800 hover:bg-red-900/60 text-stone-200 hover:text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Cerrar Sesión
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[#1C1917] text-stone-100 flex flex-col h-full shadow-2xl">
            <div className="px-5 py-4 border-b border-stone-800 flex items-center justify-between">
              <LogoDonRodo variant="dark" size="sm" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-stone-800"
                aria-label="Cerrar menú"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                        isActive
                          ? 'bg-[#D97706] text-white'
                          : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                      }`
                    }
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span className="text-sm font-semibold">{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <div className="p-4 border-t border-stone-800">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-stone-800 hover:bg-red-900/60 text-stone-200 text-sm font-semibold"
              >
                <LogOut className="w-4 h-4" />
                Cerrar Sesión
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-[#1C1917] lg:bg-white border-b border-stone-800 lg:border-[#E7E5E4] shadow-xs">
          <div className="px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-lg text-stone-200 hover:bg-stone-800"
                aria-label="Abrir menú"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="lg:hidden">
                <LogoDonRodo variant="dark" size="sm" />
              </div>
              <div className="hidden lg:block">
                <h1 className="text-sm font-bold text-[#1C1917]">
                  Restaurante Don Rodo — Sabor Criollo &amp; Brasas
                </h1>
                <p className="text-xs text-stone-500">
                  Gestión de Salón, Cocina y Caja en Tiempo Real (SJM)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {/* Badge obligatorio de Sesión Activa */}
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-500/15 lg:bg-amber-50 border border-amber-500/40 lg:border-amber-200 text-amber-300 lg:text-[#B45309] text-xs font-semibold max-w-[260px] sm:max-w-none truncate">
                <UserCheck className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  Sesión activa: {user?.nombre_completo} ({user?.rol})
                </span>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                title="Cerrar sesión"
                className="lg:hidden p-2 rounded-lg text-stone-300 hover:text-white hover:bg-stone-800"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
