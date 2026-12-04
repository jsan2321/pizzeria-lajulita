import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  ChefHat,
  ClipboardList,
  History,
  KeyRound,
  LogOut,
  PlusCircle,
  Settings,
  Users,
  UtensilsCrossed,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAlerts } from '../context/AlertsContext';
import { useAuth } from '../context/AuthContext';

export function StaffShell({
  title,
  dark = false,
  children,
}: {
  title: string;
  dark?: boolean;
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const { alerts, soundEnabled, setSoundEnabled } = useAlerts();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const links = [
    ...(user?.rol === 'CAJERO' || user?.rol === 'ADMIN'
      ? [
          { to: '/caja', label: 'Bandeja', icon: ClipboardList },
          { to: '/caja/pedido', label: 'Nuevo Pedido', icon: PlusCircle },
          { to: '/historial', label: 'Historial', icon: History },
        ]
      : []),
    ...(user?.rol === 'COCINA' || user?.rol === 'ADMIN'
      ? [{ to: '/cocina', label: 'Cocina KDS', icon: ChefHat }]
      : []),
    ...(user?.rol === 'ADMIN'
      ? [
          { to: '/admin', label: 'Dashboard', icon: BarChart3 },
          { to: '/admin/catalogo', label: 'Catálogo', icon: UtensilsCrossed },
          { to: '/admin/personal', label: 'Personal', icon: Users },
          { to: '/admin/negocio', label: 'Negocio', icon: Settings },
        ]
      : []),
  ];

  const handleLogout = () => {
    logout();
    navigate('/personal/login');
  };

  return (
    <div
      className={
        dark
          ? 'min-h-screen flex flex-col bg-[#16110E] text-[#FAF7F2]'
          : 'min-h-screen flex flex-col bg-[#F8F6F3] text-[#231B17]'
      }
    >
      <header
        className={
          dark
            ? 'sticky top-0 z-40 bg-[#1C1613] border-b border-[#29201B]'
            : 'sticky top-0 z-40 bg-[#1C1613] text-white border-b border-[#29201B] shadow-sm'
        }
      >
        <div className="max-w-7xl mx-auto px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/" className="logo-badge h-10 w-14 shrink-0">
              <img src="/assets/logo-julita.jpg" alt="La Julita" className="max-h-full" />
            </Link>
            <div className="min-w-0">
              <h1 className="font-display font-extrabold text-sm sm:text-base text-white truncate">
                {title}
              </h1>
              <p className="text-[11px] text-[#F5B700] font-semibold truncate">
                {user?.nombre} · {user?.rol}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="touch-target px-2.5 rounded-xl bg-[#29201B] text-white/90 hover:bg-[#3B2E27] inline-flex items-center gap-1.5 text-xs font-bold"
              title="Alternar sonido de alertas"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#F5B700]" />
              ) : (
                <VolumeX className="w-4 h-4 text-white/50" />
              )}
              <span className="hidden sm:inline">
                {soundEnabled ? 'Sonido ON' : 'Silencio'}
              </span>
            </button>

            <div className="relative inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-[#29201B] text-xs font-bold text-white">
              <Bell className="w-4 h-4 text-[#F5B700]" />
              <span className="tabular-nums">{alerts.length}</span>
            </div>

            <Link
              to="/personal/cambiar-clave"
              className="touch-target px-2.5 rounded-xl bg-[#29201B] text-white/85 hover:text-white inline-flex items-center justify-center"
              title="Cambiar contraseña"
            >
              <KeyRound className="w-4 h-4" />
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="touch-target px-3 rounded-xl bg-[#C81E1E] hover:bg-[#9F1818] text-white inline-flex items-center gap-1.5 text-xs font-bold"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>

        <nav className="max-w-7xl mx-auto px-4 pb-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {links.map((l) => {
            const Icon = l.icon;
            const active = pathname === l.to;
            return (
              <Link
                key={l.to}
                to={l.to}
                className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${
                  active
                    ? 'bg-[#C81E1E] text-white'
                    : 'bg-[#29201B] text-white/75 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {l.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-5">{children}</main>
    </div>
  );
}
