import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  ChefHat,
  ChevronDown,
  ClipboardList,
  Globe,
  History,
  KeyRound,
  LayoutGrid,
  LogOut,
  Menu,
  PlusCircle,
  Settings,
  UserCheck,
  Users,
  UtensilsCrossed,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useAlerts } from '../context/AlertsContext';
import { useAuth } from '../context/AuthContext';

export function StaffShell({
  title,
  dark = false,
  headerRight,
  children,
}: {
  title: string;
  dark?: boolean;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const { alerts, soundEnabled, setSoundEnabled } = useAlerts();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navItems = [
    ...(user?.rol === 'CAJERO' || user?.rol === 'ADMIN'
      ? [
          {
            to: '/caja',
            label: 'Bandeja de Caja',
            shortLabel: 'Bandeja',
            icon: ClipboardList,
            group: 'Operación',
          },
          {
            to: '/caja/pedido',
            label: 'Registrar Pedido POS',
            shortLabel: 'Nuevo',
            icon: PlusCircle,
            group: 'Operación',
          },
          {
            to: '/historial',
            label: 'Historial y Clientes',
            shortLabel: 'Historial',
            icon: History,
            group: 'Operación',
          },
        ]
      : []),
    ...(user?.rol === 'COCINA' || user?.rol === 'ADMIN'
      ? [
          {
            to: '/cocina',
            label: 'Cola de Cocina KDS',
            shortLabel: 'Cocina',
            icon: ChefHat,
            group: 'Operación',
          },
        ]
      : []),
    ...(user?.rol === 'ADMIN'
      ? [
          {
            to: '/admin',
            label: 'Dashboard Comercial',
            shortLabel: 'Dashboard',
            icon: BarChart3,
            group: 'Administración',
          },
          {
            to: '/admin/catalogo',
            label: 'Carta y Adicionales',
            shortLabel: 'Carta',
            icon: UtensilsCrossed,
            group: 'Administración',
          },
          {
            to: '/admin/personal',
            label: 'Personal y Roles',
            shortLabel: 'Personal',
            icon: Users,
            group: 'Administración',
          },
          {
            to: '/admin/negocio',
            label: 'Negocio y Horarios',
            shortLabel: 'Negocio',
            icon: Settings,
            group: 'Administración',
          },
        ]
      : []),
  ];

  const isRouteActive = (to: string) =>
    pathname === to ||
    (to !== '/admin' && to !== '/caja' && pathname.startsWith(to + '/'));

  const hasOverflowTabs = navItems.length > 5;
  const bottomQuickTabs = hasOverflowTabs
    ? [
        navItems.find((i) => i.to === '/caja'),
        navItems.find((i) => i.to === '/cocina'),
        navItems.find((i) => i.to === '/admin'),
        navItems.find((i) => i.to === '/admin/catalogo'),
      ].filter((x): x is (typeof navItems)[number] => Boolean(x))
    : navItems;

  const isOverflowActive =
    hasOverflowTabs &&
    !bottomQuickTabs.some((t) => isRouteActive(t.to));

  const roleBadge =
    user?.rol === 'ADMIN'
      ? 'bg-[#F5B700] text-[#1C1613]'
      : user?.rol === 'COCINA'
        ? 'bg-orange-500 text-white'
        : 'bg-[#C81E1E] text-white';

  const handleLogout = () => {
    logout();
    navigate('/personal/login');
  };

  return (
    <div
      className={
        dark
          ? 'min-h-screen flex flex-col bg-[#16110E] text-[#F5F1EB]'
          : 'min-h-screen flex flex-col bg-[#FAF7F2] text-[#231B17]'
      }
    >
      <header className="sticky top-0 z-40 bg-[#1C1613] text-white border-b border-white/10 shadow-sm">
        <div className="px-3 sm:px-6 min-h-14 sm:min-h-16 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            {hasOverflowTabs && (
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Más módulos"
                className="lg:hidden touch-target w-10 h-10 rounded-xl bg-white/10 hover:bg-white/15 inline-flex items-center justify-center shrink-0 border border-white/10"
              >
                <Menu className="w-5 h-5 text-[#F5B700]" />
              </button>
            )}

            <Link to="/" className="hidden sm:inline-flex logo-badge h-10 w-14 shrink-0">
              <img src="/assets/logo-julita.jpg" alt="La Julita" className="max-h-full" />
            </Link>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-display font-extrabold text-sm sm:text-base text-white truncate">
                  {title}
                </h1>
                <span
                  className={`hidden sm:inline-flex shrink-0 text-[10px] font-extrabold px-2 py-0.5 rounded-full ${roleBadge}`}
                >
                  {user?.rol}
                </span>
              </div>
              <p className="hidden sm:flex text-[11px] text-stone-300 truncate items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block shrink-0" />
                {user?.nombre} (@{user?.username})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {headerRight && (
              <div className="hidden lg:flex items-center gap-2">{headerRight}</div>
            )}

            <button
              type="button"
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="touch-target px-2 sm:px-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white/90 inline-flex items-center justify-center gap-1.5 text-xs font-bold border border-white/10 transition"
              title="Alternar sonido de alertas"
              aria-label="Alternar sonido de alertas"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#F5B700]" />
              ) : (
                <VolumeX className="w-4 h-4 text-white/45" />
              )}
              <span className="hidden xl:inline">
                {soundEnabled ? 'Audio ON' : 'Silencio'}
              </span>
            </button>

            <div
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white/10 text-xs font-bold border border-white/10"
              title="Alertas SSE recibidas en sesión"
            >
              <Bell className="w-4 h-4 text-[#F5B700]" />
              <span className="tabular-nums">{alerts.length}</span>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-label="Cuenta"
                className="touch-target px-2.5 sm:px-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold inline-flex items-center justify-center gap-1.5 border border-white/10 transition"
              >
                <UserCheck className="w-4 h-4 text-[#F5B700]" />
                <span className="hidden md:inline">Cuenta</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-70" />
              </button>

              {menuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setMenuOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-white text-[#231B17] shadow-2xl border border-[var(--julita-border)] py-2 z-50 text-xs">
                    <div className="px-3.5 py-2 border-b border-[var(--julita-border)]">
                      <p className="font-extrabold text-sm text-[#1C1613]">
                        {user?.nombre}
                      </p>
                      <p className="text-[#6E6057]">
                        @{user?.username} · {user?.rol}
                      </p>
                    </div>
                    <Link
                      to="/personal/cambiar-clave"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3.5 py-2.5 hover:bg-[#FAF7F2] font-semibold"
                    >
                      <KeyRound className="w-4 h-4 text-[#B84A27]" /> Cambiar mi contraseña
                    </Link>
                    <Link
                      to="/"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3.5 py-2.5 hover:bg-[#FAF7F2] font-semibold"
                    >
                      <Globe className="w-4 h-4 text-emerald-700" /> Ver sitio público
                    </Link>
                    <div className="border-t border-[var(--julita-border)] my-1" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full text-left flex items-center gap-2.5 px-3.5 py-2.5 hover:bg-red-50 text-[#C81E1E] font-bold"
                    >
                      <LogOut className="w-4 h-4" /> Cerrar sesión
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Drawer lateral móvil/tablet con TODOS los módulos del rol */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/55 backdrop-blur-xs flex"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-72 max-w-[85vw] h-full flex flex-col justify-between shadow-2xl overflow-y-auto warm-scroll ${
              dark
                ? 'bg-[#1D1612] text-stone-100 border-r border-white/10'
                : 'bg-[#FAF7F2] text-[#231B17] border-r border-[var(--julita-border)]'
            }`}
          >
            <div className="p-4 space-y-4">
              <div className="flex items-center justify-between border-b border-current/10 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="logo-badge h-10 w-14 shrink-0">
                    <img src="/assets/logo-julita.jpg" alt="La Julita" className="max-h-full" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display font-extrabold text-sm truncate">
                      {user?.nombre}
                    </p>
                    <span
                      className={`inline-block text-[10px] font-extrabold px-2 py-0.5 rounded-full mt-0.5 ${roleBadge}`}
                    >
                      {user?.rol}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Cerrar menú"
                  className="p-2 rounded-xl hover:bg-black/10"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {(['Operación', 'Administración'] as const).map((groupName) => {
                // Evita duplicar botones que ya están visibles en la barra inferior móvil
                const drawerItems = navItems.filter(
                  (i) =>
                    i.group === groupName &&
                    !bottomQuickTabs.some((b) => b.to === i.to),
                );
                if (drawerItems.length === 0) return null;
                return (
                  <div key={groupName} className="space-y-1">
                    <p
                      className={`px-3 text-[10px] font-extrabold uppercase tracking-wider ${
                        dark ? 'text-stone-400' : 'text-[#6E6057]'
                      }`}
                    >
                      {groupName} (Más opciones)
                    </p>
                    {drawerItems.map((it) => {
                      const Icon = it.icon;
                      const active = isRouteActive(it.to);
                      const cls = dark
                        ? active
                          ? 'bg-[#C81E1E] text-white'
                          : 'text-stone-300 hover:bg-white/10'
                        : active
                          ? 'bg-white text-[#C81E1E] shadow-xs border border-[var(--julita-border)]'
                          : 'text-[#231B17] hover:bg-white/70';
                      return (
                        <Link
                          key={it.to}
                          to={it.to}
                          onClick={() => setDrawerOpen(false)}
                          className={`touch-target flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-bold text-xs transition ${cls}`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{it.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            <div className="p-4 border-t border-current/10 space-y-1.5 text-xs">
              <Link
                to="/personal/cambiar-clave"
                onClick={() => setDrawerOpen(false)}
                className="touch-target flex items-center gap-2.5 px-3 rounded-xl font-semibold hover:bg-black/5"
              >
                <KeyRound className="w-4 h-4 text-[#B84A27]" /> Cambiar contraseña
              </Link>
              <Link
                to="/"
                onClick={() => setDrawerOpen(false)}
                className="touch-target flex items-center gap-2.5 px-3 rounded-xl font-semibold hover:bg-black/5"
              >
                <Globe className="w-4 h-4 text-emerald-600" /> Ir al sitio público
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full touch-target flex items-center gap-2.5 px-3 rounded-xl font-bold text-[#C81E1E] hover:bg-red-500/10"
              >
                <LogOut className="w-4 h-4" /> Cerrar sesión
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-1 min-h-0">
        {/* Sidebar de escritorio */}
        <aside
          className={`hidden lg:flex lg:w-60 xl:w-64 shrink-0 sticky top-16 h-[calc(100vh-4rem)] flex-col justify-between p-3 border-r overflow-y-auto warm-scroll ${
            dark
              ? 'bg-[#1D1612] border-white/10 text-stone-200'
              : 'bg-[#FAF7F2] border-[var(--julita-border)]'
          }`}
        >
          <nav className="space-y-1" aria-label="Menú operativo">
            {navItems.map((it) => {
              const Icon = it.icon;
              const active = isRouteActive(it.to);
              const cls = dark
                ? active
                  ? 'bg-[#C81E1E] text-white shadow-sm'
                  : 'text-stone-300 hover:bg-white/10 hover:text-white'
                : active
                  ? 'bg-white text-[#C81E1E] shadow-sm border border-[var(--julita-border)]'
                  : 'text-[#231B17]/80 hover:bg-white/60 hover:text-[#1C1613]';
              return (
                <Link
                  key={it.to}
                  to={it.to}
                  className={`touch-target flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-bold text-sm transition ${cls}`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{it.label}</span>
                </Link>
              );
            })}
          </nav>

          <div
            className={`p-3 rounded-xl text-xs ${
              dark
                ? 'bg-white/5 text-stone-400'
                : 'bg-[#F3ECE2]/80 text-[#6E6057] border border-[var(--julita-border)]'
            }`}
          >
            <p className={`font-bold ${dark ? 'text-stone-200' : 'text-[#1C1613]'}`}>
              Pizzería La Julita
            </p>
            <p className="mt-0.5">Calle Artemio Molina 110 • Chincha Alta</p>
          </div>
        </aside>

        <main className="flex-1 min-w-0 px-3 sm:px-6 lg:px-8 pt-4 sm:pt-5 pb-24 lg:pb-10 max-w-[1440px] w-full mx-auto">
          {/* Sub-barra móvil/tablet para acciones de página (sin aplastar el header superior) */}
          {headerRight && (
            <div className="lg:hidden mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px]">
                <span className={`font-extrabold px-2 py-0.5 rounded-full ${roleBadge}`}>
                  {user?.rol}
                </span>
                <span className={dark ? 'text-stone-300' : 'text-[#6E6057]'}>
                  {user?.nombre}
                </span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">{headerRight}</div>
            </div>
          )}

          {children}
        </main>
      </div>

      {/* Barra inferior rápida en móvil/tablet (< lg) */}
      <nav
        className={`lg:hidden fixed bottom-0 inset-x-0 z-40 border-t px-1 py-1 flex justify-around items-center shadow-lg ${
          dark
            ? 'bg-[#1C1613] border-white/15 text-stone-300'
            : 'bg-white/95 backdrop-blur-md border-[var(--julita-border)] text-[#6E6057]'
        }`}
        aria-label="Navegación rápida móvil"
      >
        {bottomQuickTabs.map((it) => {
          const Icon = it.icon;
          const active = isRouteActive(it.to);
          const cls = active
            ? dark
              ? 'text-[#F5B700] font-extrabold'
              : 'text-[#C81E1E] font-extrabold'
            : dark
              ? 'text-stone-400 font-semibold'
              : 'text-[#6E6057] font-semibold';
          return (
            <Link
              key={it.to}
              to={it.to}
              className={`touch-target flex-1 flex flex-col items-center justify-center py-1 rounded-xl text-[10px] ${cls}`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span className="truncate max-w-[66px]">{it.shortLabel}</span>
            </Link>
          );
        })}

        {hasOverflowTabs && (
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className={`touch-target flex-1 flex flex-col items-center justify-center py-1 rounded-xl text-[10px] ${
              isOverflowActive || drawerOpen
                ? dark
                  ? 'text-[#F5B700] font-extrabold'
                  : 'text-[#C81E1E] font-extrabold'
                : dark
                  ? 'text-stone-400 font-semibold'
                  : 'text-[#6E6057] font-semibold'
            }`}
          >
            <LayoutGrid className="w-4 h-4 mb-0.5" />
            <span>Más</span>
          </button>
        )}
      </nav>
    </div>
  );
}
