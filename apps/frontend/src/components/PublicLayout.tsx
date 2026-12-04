import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Clock,
  Flame,
  Lock,
  MapPin,
  Menu,
  MessageCircle,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { computeItemUnitPrice, useCart } from '../context/CartContext';
import { formatMoney } from '../utils/format';

export function CartDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { items, count, subtotal, updateQty, removeItem, clearCart } = useCart();
  const { info } = useBusiness();
  const navigate = useNavigate();

  if (!open) return null;

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div
        className="drawer-panel"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Tu pedido"
      >
        <div className="px-5 py-4 border-b border-[#E6DFD5] flex items-center justify-between bg-[#FAF7F2]">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#C81E1E]" />
            <h2 className="font-display font-extrabold text-lg text-[#1C1613]">
              Tu Pedido ({count})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="touch-target inline-flex items-center justify-center rounded-xl text-[#6E6057] hover:bg-[#F3ECE2]"
            aria-label="Cerrar carrito"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto warm-scroll p-4 space-y-3">
          {items.length === 0 ? (
            <div className="text-center py-12 px-4">
              <ShoppingBag className="w-12 h-12 text-[#6E6057]/40 mx-auto mb-3" />
              <p className="font-display font-bold text-[#1C1613]">
                Tu pedido está vacío
              </p>
              <p className="text-sm text-[#6E6057] mt-1">
                Explora nuestras pizzas al horno de leña y agrega tus favoritas.
              </p>
            </div>
          ) : (
            items.map((item) => {
              const unit = computeItemUnitPrice(item);
              const itemTotal = unit * item.cantidad;
              return (
                <div
                  key={item.key}
                  className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#E6DFD5] space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-display font-bold text-sm text-[#1C1613]">
                        {item.productNombre}
                      </p>
                      <p className="text-xs font-semibold text-[#6E6057]">
                        {item.presentationNombre} · {formatMoney(unit)} c/u
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.key)}
                      className="text-[#6E6057] hover:text-[#B91C1C] p-1"
                      aria-label="Eliminar ítem"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {item.ingredientesRemovidos.length > 0 && (
                    <p className="text-xs text-[#B45309] font-semibold">
                      Sin: {item.ingredientesRemovidos.join(', ')}
                    </p>
                  )}
                  {item.adicionales.length > 0 && (
                    <p className="text-xs text-[#15803D] font-semibold">
                      + {item.adicionales.map((a) => `${a.nombre} (${formatMoney(a.precio)})`).join(', ')}
                    </p>
                  )}
                  {item.observaciones && (
                    <p className="text-xs text-[#6E6057] italic">
                      Nota: "{item.observaciones}"
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-1">
                    <div className="inline-flex items-center rounded-xl border border-[#E6DFD5] bg-white">
                      <button
                        type="button"
                        onClick={() => updateQty(item.key, item.cantidad - 1)}
                        className="w-9 h-9 font-bold text-[#1C1613] hover:bg-[#F3ECE2] rounded-l-xl"
                      >
                        -
                      </button>
                      <span className="w-8 text-center font-bold text-sm tabular-nums">
                        {item.cantidad}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.key, item.cantidad + 1)}
                        className="w-9 h-9 font-bold text-[#1C1613] hover:bg-[#F3ECE2] rounded-r-xl"
                      >
                        +
                      </button>
                    </div>
                    <span className="font-display font-extrabold text-sm text-[#C81E1E] tabular-nums">
                      {formatMoney(itemTotal)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {items.length > 0 && (
          <div className="p-4 border-t border-[#E6DFD5] bg-white space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#6E6057] font-semibold">
                Subtotal referencial
              </span>
              <span className="font-display font-extrabold text-lg text-[#1C1613] tabular-nums">
                {formatMoney(subtotal)}
              </span>
            </div>
            {info?.abiertoAhora === false && (
              <p className="text-xs font-semibold text-[#B91C1C] bg-[#FEE2E2] px-3 py-2 rounded-xl">
                El local está cerrado en este momento. Puedes armar tu pedido y enviarlo en horario de atención.
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={clearCart}
                className="touch-target px-3 rounded-xl border border-[#E6DFD5] text-xs font-bold text-[#6E6057] hover:bg-[#FAF7F2]"
              >
                Vaciar
              </button>
              <button
                type="button"
                disabled={info?.abiertoAhora === false}
                onClick={() => {
                  onClose();
                  navigate('/checkout');
                }}
                className="flex-1 touch-target rounded-xl btn-julita text-sm px-4 shadow-sm"
              >
                Continuar Pedido
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function PublicLayout({
  children,
  hideCartButton = false,
}: {
  children: React.ReactNode;
  hideCartButton?: boolean;
}) {
  const { pathname } = useLocation();
  const { info, horarioHoy } = useBusiness();
  const { count } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  const isAbierto = info?.abiertoAhora ?? false;
  const businessName = info?.settings?.nombreComercial || 'Pizzería La Julita';
  const whatsappClean = (info?.settings?.whatsappNumero || '51950167906').replace(
    /\D/g,
    '',
  );

  const navClass = (path: string) =>
    pathname === path
      ? 'text-[#C81E1E] font-extrabold border-b-2 border-[#C81E1E] pb-0.5'
      : 'text-[#231B17]/80 hover:text-[#C81E1E] font-semibold transition';

  const statusBadge = isAbierto ? (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
      Abierto ahora
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-red-50 text-red-800 border border-red-200">
      <span className="w-2 h-2 rounded-full bg-red-500" />
      Cerrado ahora
    </span>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2]">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E6DFD5] shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-[72px] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="flex items-center gap-2.5 shrink-0 group"
              aria-label="Ir al inicio"
            >
              <span className="logo-badge h-11 sm:h-12 w-16 sm:w-20">
                <img
                  src="/assets/logo-julita.jpg"
                  alt="Logo Pizzería La Julita"
                  className="max-h-full max-w-full"
                />
              </span>
              <div className="hidden sm:block leading-tight">
                <span className="font-display font-extrabold text-base sm:text-lg text-[#1C1613] group-hover:text-[#C81E1E] transition block">
                  {businessName}
                </span>
                <span className="text-[11px] text-[#6E6057] font-semibold block">
                  Pizzas a la leña • Chincha Alta
                </span>
              </div>
            </Link>
            <div className="hidden xl:block ml-2">{statusBadge}</div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm">
            <Link to="/" className={navClass('/')}>
              Inicio
            </Link>
            <Link to="/catalogo" className={navClass('/catalogo')}>
              Carta Digital
            </Link>
            <Link to="/seguimiento" className={navClass('/seguimiento')}>
              Seguir Pedido
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <div className="xl:hidden hidden sm:block">{statusBadge}</div>
            {!hideCartButton && (
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="touch-target relative inline-flex items-center gap-2 px-3.5 py-2 rounded-xl btn-julita text-xs sm:text-sm shadow-sm"
              >
                <ShoppingBag className="w-4 h-4" />
                <span className="hidden sm:inline">Mi Pedido</span>
                <span className="px-1.5 py-0.5 text-[11px] font-extrabold rounded-full bg-white text-[#C81E1E] tabular-nums">
                  {count}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="md:hidden touch-target inline-flex items-center justify-center rounded-xl border border-[#E6DFD5] text-[#1C1613] hover:bg-[#FAF7F2]"
              aria-label="Abrir menú"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="sm:hidden bg-[#FAF7F2] border-t border-[#E6DFD5] px-4 py-1.5 flex items-center justify-between text-[11px]">
          {statusBadge}
          <span className="text-[#6E6057] font-semibold truncate ml-2 inline-flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {horarioHoy}
          </span>
        </div>

        {menuOpen && (
          <div className="md:hidden bg-white border-t border-[#E6DFD5] px-4 py-3 space-y-1 shadow-lg">
            <Link
              to="/"
              onClick={() => setMenuOpen(false)}
              className="touch-target flex items-center gap-3 px-3 rounded-xl font-bold text-sm text-[#231B17] hover:bg-[#FAF7F2]"
            >
              <Flame className="w-4 h-4 text-[#C81E1E]" /> Inicio
            </Link>
            <Link
              to="/catalogo"
              onClick={() => setMenuOpen(false)}
              className="touch-target flex items-center gap-3 px-3 rounded-xl font-bold text-sm text-[#231B17] hover:bg-[#FAF7F2]"
            >
              <ShoppingBag className="w-4 h-4 text-[#C81E1E]" /> Carta Digital
            </Link>
            <Link
              to="/seguimiento"
              onClick={() => setMenuOpen(false)}
              className="touch-target flex items-center gap-3 px-3 rounded-xl font-bold text-sm text-[#231B17] hover:bg-[#FAF7F2]"
            >
              <Search className="w-4 h-4 text-[#C81E1E]" /> Seguimiento de Pedido
            </Link>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-[#1C1613] text-[#FAF7F2] mt-14 border-t border-[#29201B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <span className="logo-badge h-11 w-16">
                <img src="/assets/logo-julita.jpg" alt="La Julita" className="max-h-full" />
              </span>
              <div>
                <h3 className="font-display font-extrabold text-base">{businessName}</h3>
                <p className="text-xs text-[#F5B700] font-semibold">
                  Horno a la leña • Chincha Alta
                </p>
              </div>
            </div>
            <p className="text-xs text-[#FAF7F2]/75 leading-relaxed">
              {info?.settings?.direccion ||
                'Calle Artemio Molina 110, Chincha Alta 11701, Perú'}
            </p>
          </div>

          <div className="space-y-2 text-xs text-[#FAF7F2]/80">
            <p className="font-display font-bold text-sm text-white">Atención y Contacto</p>
            <p className="flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-[#F5B700]" /> {horarioHoy}
            </p>
            <p className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-[#F5B700]" /> Recojo en local y Delivery (Aló Tito)
            </p>
            <a
              href={`https://wa.me/${whatsappClean}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 text-emerald-400 hover:text-emerald-300 font-bold pt-1"
            >
              <MessageCircle className="w-4 h-4" /> WhatsApp Oficial
            </a>
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-display font-bold text-sm text-white">Accesos</p>
            <div className="flex flex-col gap-1.5 text-[#FAF7F2]/80">
              <Link to="/catalogo" className="hover:text-[#F5B700]">
                Ver Carta Digital
              </Link>
              <Link to="/seguimiento" className="hover:text-[#F5B700]">
                Consultar Estado de Pedido
              </Link>
              <Link
                to="/personal/login"
                className="inline-flex items-center gap-1.5 text-[#FAF7F2]/60 hover:text-white pt-1"
              >
                <Lock className="w-3.5 h-3.5" /> Acceso Personal
              </Link>
            </div>
          </div>
        </div>
      </footer>

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </div>
  );
}
