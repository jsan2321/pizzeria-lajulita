import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Ban,
  Bell,
  CheckCircle2,
  CreditCard,
  Edit3,
  MessageCircle,
  PackageCheck,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sliders,
  X,
} from 'lucide-react';
import {
  catalogApi,
  notificationsApi,
  ordersApi,
  paymentsApi,
} from '../../api/endpoints';
import { ApiError } from '../../api/httpClient';
import { StaffShell } from '../../components/StaffShell';
import { useToast } from '../../components/ui/ToastProvider';
import { useAlerts } from '../../context/AlertsContext';
import {
  Addon,
  MetodoPago,
  ModalidadAtencion,
  MomentoPago,
  PedidoOperativo,
  Product,
} from '../../types/domain';
import {
  ESTADO_PAGO_LABEL,
  ESTADO_PEDIDO_LABEL,
  formatMoney,
  formatTimeLima,
  MODALIDAD_LABEL,
  MOMENTO_PAGO_LABEL,
  normalizeSearchText,
} from '../../utils/format';

type InboxTab = 'pendientes' | 'cocina' | 'listos' | 'por_cobrar';
type StockTab = 'products' | 'presentations' | 'addons';

export default function CajaBandejaPage() {
  const { alerts, lastAlertAt, clearAlerts } = useAlerts();
  const { toast } = useToast();

  const [tab, setTab] = useState<InboxTab>('pendientes');
  const [search, setSearch] = useState('');
  const [modalidadFilter, setModalidadFilter] = useState<'ALL' | ModalidadAtencion>('ALL');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [mobileDetailOrder, setMobileDetailOrder] = useState<PedidoOperativo | null>(null);

  const [inbox, setInbox] = useState<{
    totalActivos: number;
    pendientesConfirmacion: PedidoOperativo[];
    enCocina: PedidoOperativo[];
    listosParaEntrega: PedidoOperativo[];
    porCobrarEnSalon: PedidoOperativo[];
  }>({
    totalActivos: 0,
    pendientesConfirmacion: [],
    enCocina: [],
    listosParaEntrega: [],
    porCobrarEnSalon: [],
  });
  const [loading, setLoading] = useState(true);

  // Modales operativos
  const [payOrder, setPayOrder] = useState<PedidoOperativo | null>(null);
  const [yapeRef, setYapeRef] = useState('');
  const [efectivoRecibido, setEfectivoRecibido] = useState('');

  const [voidOrder, setVoidOrder] = useState<PedidoOperativo | null>(null);
  const [voidMotivo, setVoidMotivo] = useState('');
  const [nuevoMetodo, setNuevoMetodo] = useState<MetodoPago>('EFECTIVO');
  const [nuevoMomento, setNuevoMomento] = useState<MomentoPago>('AL_RECOGER');

  const [cancelOrder, setCancelOrder] = useState<PedidoOperativo | null>(null);
  const [cancelMotivo, setCancelMotivo] = useState('');

  const [refundOrder, setRefundOrder] = useState<PedidoOperativo | null>(null);
  const [refundMotivo, setRefundMotivo] = useState('');

  // Drawer de agotados hoy
  const [stockDrawer, setStockDrawer] = useState(false);
  const [stockTab, setStockTab] = useState<StockTab>('products');
  const [stockSearch, setStockSearch] = useState('');
  const [manageCatalog, setManageCatalog] = useState<{
    products: Product[];
    addons: Addon[];
  }>({ products: [], addons: [] });

  const loadInbox = useCallback(async () => {
    try {
      const data = await ordersApi.getCashierInbox();
      setInbox(data);
    } catch {
      // ignore transient error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInbox();
  }, [loadInbox, lastAlertAt]);

  useEffect(() => {
    const timer = setInterval(() => void loadInbox(), 10000);
    return () => clearInterval(timer);
  }, [loadInbox]);

  const runAction = async (fn: () => Promise<unknown>, okMsg: string) => {
    try {
      await fn();
      toast(okMsg, 'success');
      await loadInbox();
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Ocurrió un error al procesar.',
        'error',
      );
    }
  };

  const openWhatsApp = async (orderId: string) => {
    try {
      const res = await notificationsApi.getWhatsAppLink(orderId);
      window.open(res.url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      toast(
        err instanceof ApiError
          ? err.message
          : 'No se pudo generar enlace de WhatsApp.',
        'error',
      );
    }
  };

  const openStockDrawer = async () => {
    setStockDrawer(true);
    try {
      const data = await catalogApi.getManageAll();
      setManageCatalog({ products: data.products, addons: data.addons });
    } catch {
      toast('No se pudo cargar disponibilidad del catálogo', 'error');
    }
  };

  const rawList =
    tab === 'pendientes'
      ? inbox.pendientesConfirmacion
      : tab === 'cocina'
        ? inbox.enCocina
        : tab === 'listos'
          ? inbox.listosParaEntrega
          : inbox.porCobrarEnSalon;

  const currentList = useMemo(() => {
    const q = normalizeSearchText(search);
    return rawList.filter((o) => {
      if (modalidadFilter !== 'ALL' && o.modalidad !== modalidadFilter) return false;
      if (!q) return true;
      return (
        normalizeSearchText(o.codigo).includes(q) ||
        normalizeSearchText(o.clienteNombre).includes(q) ||
        normalizeSearchText(o.clienteCelular ?? '').includes(q) ||
        normalizeSearchText(o.mesa ?? '').includes(q)
      );
    });
  }, [rawList, search, modalidadFilter]);

  const selectedOrder = useMemo(() => {
    if (currentList.length === 0) return null;
    return currentList.find((o) => o.id === selectedOrderId) ?? currentList[0];
  }, [currentList, selectedOrderId]);

  const efectivoNum = Number(efectivoRecibido || 0);
  const efectivoVuelto =
    payOrder && payOrder.pagoActivo?.metodo === 'EFECTIVO' && efectivoNum >= payOrder.total
      ? efectivoNum - payOrder.total
      : 0;

  const renderOrderActions = (order: PedidoOperativo) => {
    const pago = order.pagoActivo;
    return (
      <div className="flex flex-wrap gap-2">
        {pago && (pago.estado === 'PENDIENTE' || order.requiereAjustePago) && (
          <button
            type="button"
            onClick={() => {
              setPayOrder(order);
              setYapeRef('');
              setEfectivoRecibido('');
            }}
            className="touch-target px-3.5 rounded-xl btn-yape text-xs inline-flex items-center gap-1.5"
          >
            <CreditCard className="w-3.5 h-3.5" /> Confirmar cobro
          </button>
        )}

        {pago && pago.estado === 'PENDIENTE' && (
          <button
            type="button"
            onClick={() => {
              setVoidOrder(order);
              setVoidMotivo('');
              setNuevoMetodo(pago.metodo === 'YAPE' ? 'EFECTIVO' : 'YAPE');
              setNuevoMomento(pago.momento);
            }}
            className="touch-target px-3 rounded-xl bg-white border border-[var(--julita-border)] text-xs font-bold hover:bg-[#FAF7F2]"
          >
            Cambiar / Anular pago
          </button>
        )}

        {order.estado === 'PENDIENTE' && (
          <button
            type="button"
            onClick={() =>
              void runAction(
                () => ordersApi.confirm(order.id),
                `${order.codigo} confirmado y enviado a cocina.`,
              )
            }
            className="touch-target px-3.5 rounded-xl btn-julita text-xs inline-flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> Pasar a Cocina
          </button>
        )}

        {order.estado === 'LISTO' && (
          <button
            type="button"
            onClick={() =>
              void runAction(
                () => ordersApi.deliver(order.id),
                `${order.codigo} marcado como ENTREGADO.`,
              )
            }
            className="touch-target px-3.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white font-bold text-xs inline-flex items-center gap-1.5"
          >
            <PackageCheck className="w-3.5 h-3.5" /> Marcar Entregado
          </button>
        )}

        {(order.estado === 'PENDIENTE' || order.estado === 'CONFIRMADO') && (
          <Link
            to={`/caja/pedido/${order.id}`}
            className="touch-target px-3 rounded-xl bg-white border border-[var(--julita-border)] text-xs font-bold inline-flex items-center gap-1 hover:bg-[#FAF7F2]"
          >
            <Edit3 className="w-3.5 h-3.5" /> Editar
          </Link>
        )}

        {order.clienteCelular && (
          <button
            type="button"
            onClick={() => void openWhatsApp(order.id)}
            className="touch-target px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center gap-1"
          >
            <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
          </button>
        )}

        {order.estado === 'CANCELADO' && pago?.estado === 'CONFIRMADO' && (
          <button
            type="button"
            onClick={() => {
              setRefundOrder(order);
              setRefundMotivo('');
            }}
            className="touch-target px-3 rounded-xl bg-[#FEF3C7] text-[#B45309] font-bold text-xs inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Devolver Pago
          </button>
        )}

        {order.estado !== 'ENTREGADO' && order.estado !== 'CANCELADO' && (
          <button
            type="button"
            onClick={() => {
              setCancelOrder(order);
              setCancelMotivo('');
            }}
            className="touch-target px-3 rounded-xl bg-[#FEE2E2] text-[#B91C1C] font-bold text-xs inline-flex items-center gap-1"
          >
            <Ban className="w-3.5 h-3.5" /> Cancelar
          </button>
        )}
      </div>
    );
  };

  const renderOrderDetailContent = (order: PedidoOperativo) => {
    const pago = order.pagoActivo;
    const pagoConfirmado = pago?.estado === 'CONFIRMADO';
    return (
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--julita-border)] pb-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-display font-extrabold text-xl text-[#1C1613] tabular-nums">
                {order.codigo}
              </span>
              <span className="badge-status bg-[#FAF7F2] border border-[var(--julita-border)] text-[#231B17]">
                {order.origen} · {MODALIDAD_LABEL[order.modalidad]}
              </span>
            </div>
            <p className="text-xs font-bold text-[#1C1613] mt-1">
              {order.clienteNombre}
              {order.clienteCelular ? ` · ${order.clienteCelular}` : ''}
              {order.mesa ? ` · ${order.mesa}` : ''}
            </p>
            {order.direccion && (
              <p className="text-xs text-[#6E6057] mt-0.5">
                {order.direccion}
                {order.referencia ? ` (${order.referencia})` : ''}
              </p>
            )}
          </div>
          <div className="text-right shrink-0">
            <span className="font-display font-extrabold text-xl text-[#C81E1E] tabular-nums block">
              {formatMoney(order.total)}
            </span>
            <span className="text-[11px] text-[#6E6057]">
              {formatTimeLima(order.creadoEn)}
            </span>
          </div>
        </div>

        {order.requiereAjustePago && (
          <div className="rounded-xl bg-[#FEF3C7] text-[#B45309] px-3.5 py-2.5 text-xs font-bold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            El total cambió tras editar el pedido. Regulariza el cobro antes de continuar.
          </div>
        )}

        <div className="flex flex-wrap gap-2 text-xs">
          <span
            className={`badge-status ${
              pagoConfirmado
                ? 'bg-[#DCFCE7] text-[#15803D]'
                : 'bg-[#FEF3C7] text-[#B45309]'
            }`}
          >
            {pago
              ? `${pago.metodo} · ${MOMENTO_PAGO_LABEL[pago.momento]} · ${ESTADO_PAGO_LABEL[pago.estado]}`
              : 'Sin pago activo'}
          </span>
          <span className="badge-status bg-[#F3ECE2] text-[#1C1613]">
            {ESTADO_PEDIDO_LABEL[order.estado]}
          </span>
          {pago?.referenciaYape && (
            <span className="badge-status bg-[#F5E8F8] text-[#742384] tabular-nums">
              Op. Yape: {pago.referenciaYape}
            </span>
          )}
        </div>

        <div className="bg-[#FAF7F2] rounded-2xl border border-[var(--julita-border)] p-3.5 space-y-2 text-xs">
          {order.items.map((it, idx) => (
            <div key={idx} className="flex justify-between gap-2 pb-1.5 border-b border-[var(--julita-border)] last:border-b-0 last:pb-0">
              <div>
                <p className="font-bold text-[#1C1613]">
                  <span className="text-[#C81E1E] tabular-nums">{it.cantidad}x</span>{' '}
                  {it.nombreSnapshot} ({it.presentacionSnapshot})
                </p>
                {it.adicionalesSnapshot.length > 0 && (
                  <p className="text-[#15803D] text-[11px]">
                    + {it.adicionalesSnapshot.map((a) => a.nombre).join(', ')}
                  </p>
                )}
                {it.ingredientesRemovidos.length > 0 && (
                  <p className="text-[#B45309] text-[11px]">
                    Sin: {it.ingredientesRemovidos.join(', ')}
                  </p>
                )}
                {it.observaciones && (
                  <p className="text-[#6E6057] italic text-[11px]">“{it.observaciones}”</p>
                )}
              </div>
              <span className="tabular-nums font-bold shrink-0 text-[#1C1613]">
                {formatMoney(it.subtotal)}
              </span>
            </div>
          ))}
        </div>

        <div className="pt-1">{renderOrderActions(order)}</div>
      </div>
    );
  };

  return (
    <StaffShell
      title="Bandeja de Caja"
      headerRight={
        <Link
          to="/caja/pedido"
          className="touch-target px-3.5 rounded-xl btn-julita text-xs inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Nuevo Pedido POS
        </Link>
      }
    >
      <div className="space-y-4">
        {/* BANNER DE ALERTAS SSE EN TIEMPO REAL */}
        {alerts.length > 0 && (
          <div className="rounded-2xl bg-[#1C1613] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 border border-[#F5B700]/30">
            <div className="flex items-center gap-2.5 text-xs">
              <Bell className="w-4 h-4 text-[#F5B700] shrink-0 animate-pulse" />
              <div>
                <span className="font-extrabold text-[#F5B700]">Última alerta: </span>
                <span className="font-medium">
                  {alerts[0].orderCodigo ? `${alerts[0].orderCodigo} — ` : ''}
                  {alerts[0].mensaje}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={clearAlerts}
              className="text-[11px] font-bold text-white/70 hover:text-white underline"
            >
              Limpiar alertas ({alerts.length})
            </button>
          </div>
        )}

        {/* BARRA OPERATIVA + FILTROS */}
        <div className="surface-card p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => void loadInbox()}
              className="touch-target px-3.5 rounded-xl bg-[#FAF7F2] border border-[var(--julita-border)] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#F3ECE2]"
            >
              <RefreshCw className="w-4 h-4" /> Actualizar
            </button>
            <button
              type="button"
              onClick={() => void openStockDrawer()}
              className="touch-target px-3.5 rounded-xl bg-[#FAF7F2] border border-[var(--julita-border)] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#F3ECE2]"
            >
              <Sliders className="w-4 h-4 text-[#B84A27]" /> Agotados hoy
            </button>
            <div className="flex items-center gap-1 bg-[#FAF7F2] p-1 rounded-xl border border-[var(--julita-border)] overflow-x-auto no-scrollbar max-w-full">
              {(['ALL', 'RECOJO', 'DELIVERY', 'EN_LOCAL'] as const).map((mod) => (
                <button
                  key={mod}
                  type="button"
                  onClick={() => setModalidadFilter(mod)}
                  className={`shrink-0 whitespace-nowrap px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition ${
                    modalidadFilter === mod
                      ? 'bg-[#1C1613] text-white'
                      : 'text-[#6E6057] hover:text-[#1C1613]'
                  }`}
                >
                  {mod === 'ALL' ? 'Todas' : MODALIDAD_LABEL[mod]}
                </button>
              ))}
            </div>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-[#6E6057] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar código, cliente, mesa..."
              className="input-warm pl-10 text-xs"
            />
          </div>
        </div>

        {/* TABS DE BANDEJA */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {[
            {
              key: 'pendientes' as const,
              label: `Por Confirmar (${inbox.pendientesConfirmacion.length})`,
            },
            {
              key: 'cocina' as const,
              label: `En Cocina (${inbox.enCocina.length})`,
            },
            {
              key: 'listos' as const,
              label: `Listos (${inbox.listosParaEntrega.length})`,
            },
            {
              key: 'por_cobrar' as const,
              label: `Por Cobrar Salón (${inbox.porCobrarEnSalon.length})`,
            },
          ].map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                setTab(t.key);
                setSelectedOrderId(null);
              }}
              className={`touch-target shrink-0 px-4 rounded-full text-xs font-bold transition ${
                tab === t.key
                  ? 'bg-[#C81E1E] text-white shadow-sm'
                  : 'bg-white text-[#231B17] border border-[var(--julita-border)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* MASTER-DETAIL */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-44 rounded-3xl bg-[#F3ECE2] animate-pulse border border-[var(--julita-border)]"
              />
            ))}
          </div>
        ) : currentList.length === 0 ? (
          <div className="surface-card p-10 text-center text-sm text-[#6E6057] font-semibold">
            No hay pedidos que coincidan en esta bandeja.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LISTA IZQUIERDA */}
            <div className="lg:col-span-7 space-y-3">
              {currentList.map((order) => {
                const pago = order.pagoActivo;
                const pagoConfirmado = pago?.estado === 'CONFIRMADO';
                const isSelected = selectedOrder?.id === order.id;
                return (
                  <div
                    key={order.id}
                    onClick={() => {
                      setSelectedOrderId(order.id);
                      if (window.innerWidth < 1024) {
                        setMobileDetailOrder(order);
                      }
                    }}
                    className={`surface-card-interactive p-4 sm:p-5 space-y-3 cursor-pointer ${
                      isSelected ? 'ring-2 ring-[#C81E1E]/35 border-[#C81E1E]' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-display font-extrabold text-lg text-[#1C1613] tabular-nums">
                            {order.codigo}
                          </span>
                          <span className="badge-status bg-[#FAF7F2] text-[#231B17] border border-[var(--julita-border)]">
                            {order.origen} · {MODALIDAD_LABEL[order.modalidad]}
                          </span>
                          {order.mesa && (
                            <span className="badge-status bg-[#FEF3C7] text-[#B45309]">
                              {order.mesa}
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-bold text-[#1C1613] mt-1">
                          {order.clienteNombre}
                          {order.clienteCelular ? ` · ${order.clienteCelular}` : ''}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-display font-extrabold text-lg text-[#C81E1E] tabular-nums block">
                          {formatMoney(order.total)}
                        </span>
                        <span className="text-[11px] text-[#6E6057]">
                          {formatTimeLima(order.creadoEn)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span
                        className={`badge-status ${
                          pagoConfirmado
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-[#FEF3C7] text-[#B45309]'
                        }`}
                      >
                        {pago
                          ? `${pago.metodo} · ${ESTADO_PAGO_LABEL[pago.estado]}`
                          : 'Sin pago'}
                      </span>
                      <span className="text-[11px] text-[#6E6057] font-semibold">
                        {order.items.reduce((acc, i) => acc + i.cantidad, 0)} ítems
                      </span>
                    </div>

                    <div
                      className="lg:hidden pt-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {renderOrderActions(order)}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* PANEL DE DETALLE DESKTOP */}
            <aside className="hidden lg:block lg:col-span-5 lg:sticky lg:top-20">
              {selectedOrder && (
                <div className="surface-card p-5">{renderOrderDetailContent(selectedOrder)}</div>
              )}
            </aside>
          </div>
        )}
      </div>

      {/* SHEET DETALLE MÓVIL */}
      {mobileDetailOrder && (
        <div className="sheet-backdrop lg:hidden" onClick={() => setMobileDetailOrder(null)}>
          <div className="sheet-panel p-5 max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-end mb-2">
              <button type="button" onClick={() => setMobileDetailOrder(null)}>
                <X className="w-5 h-5 text-[#6E6057]" />
              </button>
            </div>
            {renderOrderDetailContent(mobileDetailOrder)}
          </div>
        </div>
      )}

      {/* Modal Confirmar Cobro con Calculadora de Vuelto */}
      {payOrder && (
        <div className="sheet-backdrop" onClick={() => setPayOrder(null)}>
          <div className="sheet-panel p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display font-extrabold text-lg text-[#1C1613]">
              Confirmar Cobro — {payOrder.codigo}
            </h3>
            <div className="rounded-2xl bg-[#FAF7F2] border border-[var(--julita-border)] p-3.5 flex items-center justify-between">
              <span className="text-xs font-bold text-[#6E6057]">
                Total ({payOrder.pagoActivo?.metodo})
              </span>
              <span className="font-display font-extrabold text-xl text-[#C81E1E] tabular-nums">
                {formatMoney(payOrder.total)}
              </span>
            </div>

            {payOrder.pagoActivo?.metodo === 'YAPE' ? (
              <div>
                <label className="text-xs font-bold block mb-1">
                  N.° de operación Yape (opcional)
                </label>
                <input
                  value={yapeRef}
                  onChange={(e) => setYapeRef(e.target.value)}
                  placeholder="Ej: 482910"
                  className="input-warm tabular-nums"
                />
              </div>
            ) : (
              <div className="space-y-2">
                <label className="text-xs font-bold block">
                  Calculadora de vuelto — Recibido en efectivo (opcional)
                </label>
                <input
                  type="number"
                  step="0.50"
                  value={efectivoRecibido}
                  onChange={(e) => setEfectivoRecibido(e.target.value)}
                  placeholder={`Ej: ${Math.ceil(payOrder.total / 10) * 10}`}
                  className="input-warm tabular-nums"
                />
                {efectivoNum > 0 && (
                  <p
                    className={`text-xs font-extrabold tabular-nums ${
                      efectivoNum >= payOrder.total ? 'text-emerald-700' : 'text-[#B91C1C]'
                    }`}
                  >
                    {efectivoNum >= payOrder.total
                      ? `Vuelto a entregar: ${formatMoney(efectivoVuelto)}`
                      : `Faltan ${formatMoney(payOrder.total - efectivoNum)}`}
                  </p>
                )}
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPayOrder(null)}
                className="touch-target px-4 rounded-xl border border-[var(--julita-border)] text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  const orderId = payOrder.id;
                  const ref = yapeRef.trim() || undefined;
                  setPayOrder(null);
                  void runAction(
                    () => paymentsApi.confirm(orderId, ref),
                    `Cobro confirmado en ${payOrder.codigo}.`,
                  );
                }}
                className="flex-1 touch-target rounded-xl btn-yape text-xs font-bold"
              >
                Confirmar Pago Exacto
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Anular / Cambiar Pago */}
      {voidOrder && (
        <div className="sheet-backdrop" onClick={() => setVoidOrder(null)}>
          <div className="sheet-panel p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display font-extrabold text-lg">
              Cambiar o Anular Pago — {voidOrder.codigo}
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold block mb-1">Nuevo método</label>
                <select
                  value={nuevoMetodo}
                  onChange={(e) => setNuevoMetodo(e.target.value as MetodoPago)}
                  className="input-warm text-xs"
                >
                  <option value="EFECTIVO">Efectivo</option>
                  <option value="YAPE">Yape</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold block mb-1">Nuevo momento</label>
                <select
                  value={nuevoMomento}
                  onChange={(e) => setNuevoMomento(e.target.value as MomentoPago)}
                  className="input-warm text-xs"
                >
                  <option value="AL_RECOGER">Al recoger</option>
                  <option value="ANTICIPADO">Anticipado</option>
                  <option value="AL_FINALIZAR_CONSUMO">Al finalizar consumo</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-xs font-bold block mb-1">Motivo obligatorio *</label>
              <input
                value={voidMotivo}
                onChange={(e) => setVoidMotivo(e.target.value)}
                placeholder="Ej: Cliente pagará en efectivo al llegar"
                className="input-warm"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setVoidOrder(null)}
                className="touch-target px-4 rounded-xl border border-[var(--julita-border)] text-xs font-bold"
              >
                Volver
              </button>
              <button
                type="button"
                disabled={!voidMotivo.trim()}
                onClick={() => {
                  const orderId = voidOrder.id;
                  const body = {
                    motivo: voidMotivo.trim(),
                    nuevoMetodo,
                    nuevoMomento,
                  };
                  setVoidOrder(null);
                  void runAction(
                    () => paymentsApi.voidPending(orderId, body),
                    'Método de pago actualizado.',
                  );
                }}
                className="flex-1 touch-target rounded-xl btn-julita text-xs font-bold"
              >
                Guardar Cambio de Pago
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Cancelar Pedido */}
      {cancelOrder && (
        <div className="sheet-backdrop" onClick={() => setCancelOrder(null)}>
          <div className="sheet-panel p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display font-extrabold text-lg text-[#B91C1C]">
              Cancelar Pedido — {cancelOrder.codigo}
            </h3>
            <input
              value={cancelMotivo}
              onChange={(e) => setCancelMotivo(e.target.value)}
              placeholder="Motivo de cancelación (obligatorio)"
              className="input-warm"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCancelOrder(null)}
                className="touch-target px-4 rounded-xl border border-[var(--julita-border)] text-xs font-bold"
              >
                Volver
              </button>
              <button
                type="button"
                disabled={!cancelMotivo.trim()}
                onClick={() => {
                  const id = cancelOrder.id;
                  const mot = cancelMotivo.trim();
                  setCancelOrder(null);
                  void runAction(() => ordersApi.cancel(id, mot), 'Pedido cancelado.');
                }}
                className="flex-1 touch-target rounded-xl bg-[#B91C1C] text-white font-bold text-xs"
              >
                Confirmar Cancelación
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Devolver Pago */}
      {refundOrder && (
        <div className="sheet-backdrop" onClick={() => setRefundOrder(null)}>
          <div className="sheet-panel p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display font-extrabold text-lg text-[#B45309]">
              Devolver Pago — {refundOrder.codigo}
            </h3>
            <input
              value={refundMotivo}
              onChange={(e) => setRefundMotivo(e.target.value)}
              placeholder="Motivo de devolución (obligatorio)"
              className="input-warm"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setRefundOrder(null)}
                className="touch-target px-4 rounded-xl border border-[var(--julita-border)] text-xs font-bold"
              >
                Volver
              </button>
              <button
                type="button"
                disabled={!refundMotivo.trim()}
                onClick={() => {
                  const id = refundOrder.id;
                  const mot = refundMotivo.trim();
                  setRefundOrder(null);
                  void runAction(
                    () => paymentsApi.refund(id, mot),
                    'Devolución registrada.',
                  );
                }}
                className="flex-1 touch-target rounded-xl bg-[#D97706] text-white font-bold text-xs"
              >
                Confirmar Devolución
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Drawer Agotados en tiempo real (Productos + Presentaciones + Adicionales) */}
      {stockDrawer && (
        <div className="drawer-backdrop" onClick={() => setStockDrawer(false)}>
          <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-[var(--julita-border)] flex items-center justify-between bg-[#FAF7F2]">
              <h3 className="font-display font-extrabold text-base text-[#1C1613]">
                Disponibilidad en tiempo real
              </h3>
              <button type="button" onClick={() => setStockDrawer(false)}>
                <X className="w-5 h-5 text-[#6E6057]" />
              </button>
            </div>

            <div className="p-4 border-b border-[var(--julita-border)] space-y-2.5 bg-white">
              <input
                value={stockSearch}
                onChange={(e) => setStockSearch(e.target.value)}
                placeholder="Filtrar producto, tamaño o adicional..."
                className="input-warm text-xs"
              />
              <div className="flex gap-1.5">
                {[
                  { key: 'products' as const, label: 'Productos' },
                  { key: 'presentations' as const, label: 'Presentaciones' },
                  { key: 'addons' as const, label: 'Adicionales' },
                ].map((st) => (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => setStockTab(st.key)}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold ${
                      stockTab === st.key
                        ? 'bg-[#1C1613] text-white'
                        : 'bg-[#FAF7F2] text-[#6E6057]'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto warm-scroll p-4 space-y-2.5 text-xs">
              {stockTab === 'products' &&
                manageCatalog.products
                  .filter((p) =>
                    normalizeSearchText(p.nombre).includes(normalizeSearchText(stockSearch)),
                  )
                  .map((p) => (
                    <div
                      key={p.id}
                      className="p-3 rounded-2xl border border-[var(--julita-border)] flex items-center justify-between gap-2 bg-white"
                    >
                      <span className="font-bold text-[#1C1613]">{p.nombre}</span>
                      <button
                        type="button"
                        onClick={() =>
                          void catalogApi
                            .toggleProductAvailability(p.id, !p.disponible)
                            .then(() => {
                              toast(`${p.nombre}: ${!p.disponible ? 'Disponible' : 'Agotado'}`, 'info');
                              void openStockDrawer();
                            })
                        }
                        className={`px-3 py-1.5 rounded-full font-bold shrink-0 ${
                          p.disponible
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-[#FEE2E2] text-[#B91C1C]'
                        }`}
                      >
                        {p.disponible ? 'Disponible' : 'Agotado'}
                      </button>
                    </div>
                  ))}

              {stockTab === 'presentations' &&
                manageCatalog.products
                  .filter((p) =>
                    normalizeSearchText(p.nombre).includes(normalizeSearchText(stockSearch)),
                  )
                  .flatMap((p) =>
                    p.presentations.map((pr) => (
                      <div
                        key={pr.id}
                        className="p-3 rounded-2xl border border-[var(--julita-border)] flex items-center justify-between gap-2 bg-white"
                      >
                        <div>
                          <p className="font-bold text-[#1C1613]">{p.nombre}</p>
                          <p className="text-[11px] text-[#6E6057]">
                            {pr.nombre} · {formatMoney(pr.precio)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            void catalogApi
                              .togglePresentationAvailability(pr.id, !pr.disponible)
                              .then(() => {
                                toast(`${p.nombre} (${pr.nombre}) actualizado`, 'info');
                                void openStockDrawer();
                              })
                          }
                          className={`px-3 py-1.5 rounded-full font-bold shrink-0 ${
                            pr.disponible
                              ? 'bg-[#DCFCE7] text-[#15803D]'
                              : 'bg-[#FEE2E2] text-[#B91C1C]'
                          }`}
                        >
                          {pr.disponible ? 'Disponible' : 'Agotado'}
                        </button>
                      </div>
                    )),
                  )}

              {stockTab === 'addons' &&
                manageCatalog.addons
                  .filter((a) =>
                    normalizeSearchText(a.nombre).includes(normalizeSearchText(stockSearch)),
                  )
                  .map((a) => (
                    <div
                      key={a.id}
                      className="p-3 rounded-2xl border border-[var(--julita-border)] flex items-center justify-between gap-2 bg-white"
                    >
                      <div>
                        <p className="font-bold text-[#1C1613]">{a.nombre}</p>
                        <p className="text-[11px] text-[#6E6057]">{formatMoney(a.precio)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          void catalogApi
                            .toggleAddonAvailability(a.id, !a.disponible)
                            .then(() => {
                              toast(`${a.nombre} actualizado`, 'info');
                              void openStockDrawer();
                            })
                        }
                        className={`px-3 py-1.5 rounded-full font-bold shrink-0 ${
                          a.disponible
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-[#FEE2E2] text-[#B91C1C]'
                        }`}
                      >
                        {a.disponible ? 'Disponible' : 'Agotado'}
                      </button>
                    </div>
                  ))}
            </div>
          </div>
        </div>
      )}
    </StaffShell>
  );
}
