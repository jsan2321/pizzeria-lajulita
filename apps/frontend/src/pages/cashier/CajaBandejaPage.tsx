import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  CreditCard,
  Edit3,
  MessageCircle,
  PackageCheck,
  Plus,
  RefreshCw,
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
import { useAlerts } from '../../context/AlertsContext';
import {
  Addon,
  MetodoPago,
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
} from '../../utils/format';

type InboxTab = 'pendientes' | 'cocina' | 'listos' | 'por_cobrar';

export default function CajaBandejaPage() {
  const { lastAlertAt } = useAlerts();
  const [tab, setTab] = useState<InboxTab>('pendientes');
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
  const [feedback, setFeedback] = useState<string | null>(null);

  // Modales operativos
  const [payOrder, setPayOrder] = useState<PedidoOperativo | null>(null);
  const [yapeRef, setYapeRef] = useState('');

  const [voidOrder, setVoidOrder] = useState<PedidoOperativo | null>(null);
  const [voidMotivo, setVoidMotivo] = useState('');
  const [nuevoMetodo, setNuevoMetodo] = useState<MetodoPago>('EFECTIVO');
  const [nuevoMomento, setNuevoMomento] = useState<MomentoPago>('AL_RECOGER');

  const [cancelOrder, setCancelOrder] = useState<PedidoOperativo | null>(null);
  const [cancelMotivo, setCancelMotivo] = useState('');

  const [stockDrawer, setStockDrawer] = useState(false);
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
    const timer = setInterval(() => void loadInbox(), 12000);
    return () => clearInterval(timer);
  }, [loadInbox]);

  const runAction = async (fn: () => Promise<unknown>, okMsg: string) => {
    setFeedback(null);
    try {
      await fn();
      setFeedback(okMsg);
      await loadInbox();
    } catch (err) {
      setFeedback(
        err instanceof ApiError ? err.message : 'Ocurrió un error al procesar.',
      );
    }
  };

  const openWhatsApp = async (orderId: string) => {
    try {
      const res = await notificationsApi.getWhatsAppLink(orderId);
      window.open(res.url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setFeedback(
        err instanceof ApiError
          ? err.message
          : 'No se pudo generar enlace de WhatsApp.',
      );
    }
  };

  const openStockDrawer = async () => {
    setStockDrawer(true);
    try {
      const data = await catalogApi.getManageAll();
      setManageCatalog({ products: data.products, addons: data.addons });
    } catch {
      // ignore
    }
  };

  const currentList =
    tab === 'pendientes'
      ? inbox.pendientesConfirmacion
      : tab === 'cocina'
        ? inbox.enCocina
        : tab === 'listos'
          ? inbox.listosParaEntrega
          : inbox.porCobrarEnSalon;

  return (
    <StaffShell title="Bandeja de Caja">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => void loadInbox()}
              className="touch-target px-3.5 rounded-xl bg-white border border-[#E6DFD5] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-4 h-4" /> Actualizar
            </button>
            <button
              type="button"
              onClick={() => void openStockDrawer()}
              className="touch-target px-3.5 rounded-xl bg-white border border-[#E6DFD5] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Sliders className="w-4 h-4 text-[#B84A27]" /> Agotados hoy
            </button>
          </div>
          <Link
            to="/caja/pedido"
            className="touch-target px-4 rounded-xl btn-julita text-xs inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Nuevo Pedido (POS)
          </Link>
        </div>

        {feedback && (
          <div className="rounded-2xl bg-[#1C1613] text-white px-4 py-2.5 text-xs font-semibold flex items-center justify-between">
            <span>{feedback}</span>
            <button type="button" onClick={() => setFeedback(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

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
              onClick={() => setTab(t.key)}
              className={`touch-target shrink-0 px-4 rounded-full text-xs font-bold border transition ${
                tab === t.key
                  ? 'bg-[#C81E1E] text-white border-[#C81E1E]'
                  : 'bg-white text-[#231B17] border-[#E6DFD5]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-44 rounded-3xl bg-[#E6DFD5]/50 animate-pulse"
              />
            ))}
          </div>
        ) : currentList.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#E6DFD5] p-10 text-center text-sm text-[#6E6057] font-semibold">
            No hay pedidos en esta sección.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentList.map((order) => {
              const pago = order.pagoActivo;
              const pagoConfirmado = pago?.estado === 'CONFIRMADO';
              return (
                <div
                  key={order.id}
                  className="bg-white rounded-3xl border border-[#E6DFD5] p-5 space-y-3 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-display font-extrabold text-lg text-[#1C1613] tabular-nums">
                          {order.codigo}
                        </span>
                        <span className="badge-status bg-[#FAF7F2] text-[#231B17] border border-[#E6DFD5]">
                          {order.origen} · {MODALIDAD_LABEL[order.modalidad]}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-[#1C1613] mt-1">
                        {order.clienteNombre}
                        {order.clienteCelular ? ` · ${order.clienteCelular}` : ''}
                        {order.mesa ? ` · ${order.mesa}` : ''}
                      </p>
                      {order.direccion && (
                        <p className="text-[11px] text-[#6E6057]">
                          {order.direccion} ({order.referencia})
                        </p>
                      )}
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

                  {order.requiereAjustePago && (
                    <div className="rounded-xl bg-[#FEF3C7] text-[#B45309] px-3 py-2 text-xs font-bold flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      El total cambió tras editar el pedido. Regulariza el cobro.
                    </div>
                  )}

                  <div className="bg-[#FAF7F2] rounded-2xl p-3 space-y-1 text-xs">
                    {order.items.map((it, idx) => (
                      <div key={idx} className="flex justify-between gap-2">
                        <span>
                          <strong>{it.cantidad}x</strong> {it.nombreSnapshot} (
                          {it.presentacionSnapshot})
                        </span>
                        <span className="tabular-nums font-semibold">
                          {formatMoney(it.subtotal)}
                        </span>
                      </div>
                    ))}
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
                        ? `${pago.metodo} · ${MOMENTO_PAGO_LABEL[pago.momento]} · ${ESTADO_PAGO_LABEL[pago.estado]}`
                        : 'Sin pago activo'}
                    </span>
                    <span className="badge-status bg-[#F3ECE2] text-[#1C1613]">
                      {ESTADO_PEDIDO_LABEL[order.estado]}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {pago && (pago.estado === 'PENDIENTE' || order.requiereAjustePago) && (
                      <button
                        type="button"
                        onClick={() => {
                          setPayOrder(order);
                          setYapeRef('');
                        }}
                        className="touch-target px-3 rounded-xl btn-yape text-xs inline-flex items-center gap-1.5"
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
                        }}
                        className="touch-target px-3 rounded-xl border border-[#E6DFD5] text-xs font-bold"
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
                        className="touch-target px-3 rounded-xl btn-julita text-xs inline-flex items-center gap-1.5"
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
                        className="touch-target px-3 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white font-bold text-xs inline-flex items-center gap-1.5"
                      >
                        <PackageCheck className="w-3.5 h-3.5" /> Marcar Entregado
                      </button>
                    )}

                    {(order.estado === 'PENDIENTE' ||
                      order.estado === 'CONFIRMADO') && (
                      <Link
                        to={`/caja/pedido/${order.id}`}
                        className="touch-target px-3 rounded-xl border border-[#E6DFD5] text-xs font-bold inline-flex items-center gap-1"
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

                    {order.estado !== 'ENTREGADO' &&
                      order.estado !== 'CANCELADO' && (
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
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Confirmar Pago */}
      {payOrder && (
        <div className="sheet-backdrop" onClick={() => setPayOrder(null)}>
          <div className="sheet-panel p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display font-extrabold text-lg">
              Confirmar Cobro — {payOrder.codigo}
            </h3>
            <p className="text-sm font-bold text-[#C81E1E] tabular-nums">
              Monto exacto: {formatMoney(payOrder.total)} ({payOrder.pagoActivo?.metodo})
            </p>
            {payOrder.pagoActivo?.metodo === 'YAPE' && (
              <div>
                <label className="text-xs font-bold block mb-1">
                  N.° de operación Yape (opcional)
                </label>
                <input
                  value={yapeRef}
                  onChange={(e) => setYapeRef(e.target.value)}
                  placeholder="Ej: 482910"
                  className="input-warm"
                />
              </div>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPayOrder(null)}
                className="touch-target px-4 rounded-xl border border-[#E6DFD5] text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = payOrder.id;
                  const ref = yapeRef;
                  setPayOrder(null);
                  void runAction(
                    () => paymentsApi.confirm(id, ref || undefined),
                    'Pago confirmado.',
                  );
                }}
                className="flex-1 touch-target rounded-xl btn-yape text-xs"
              >
                Confirmar Recepción de Dinero
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Anular / Cambiar Pago Pendiente */}
      {voidOrder && (
        <div className="sheet-backdrop" onClick={() => setVoidOrder(null)}>
          <div className="sheet-panel p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display font-extrabold text-lg">
              Anular y Cambiar Pago — {voidOrder.codigo}
            </h3>
            <div>
              <label className="text-xs font-bold block mb-1">Motivo obligatorio *</label>
              <input
                value={voidMotivo}
                onChange={(e) => setVoidMotivo(e.target.value)}
                placeholder="Ej: Cliente pagará en efectivo al recoger"
                className="input-warm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-bold block mb-1">Nuevo método</label>
                <select
                  value={nuevoMetodo}
                  onChange={(e) => setNuevoMetodo(e.target.value as MetodoPago)}
                  className="input-warm"
                >
                  <option value="EFECTIVO">EFECTIVO</option>
                  <option value="YAPE">YAPE</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold block mb-1">Nuevo momento</label>
                <select
                  value={nuevoMomento}
                  onChange={(e) => setNuevoMomento(e.target.value as MomentoPago)}
                  className="input-warm"
                >
                  <option value="AL_RECOGER">AL_RECOGER</option>
                  <option value="ANTICIPADO">ANTICIPADO</option>
                  <option value="AL_FINALIZAR_CONSUMO">AL_FINALIZAR_CONSUMO</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setVoidOrder(null)}
                className="touch-target px-4 rounded-xl border border-[#E6DFD5] text-xs font-bold"
              >
                Cerrar
              </button>
              <button
                type="button"
                disabled={!voidMotivo.trim()}
                onClick={() => {
                  const id = voidOrder.id;
                  const body = {
                    motivo: voidMotivo,
                    nuevoMetodo,
                    nuevoMomento,
                  };
                  setVoidOrder(null);
                  void runAction(
                    () => paymentsApi.voidPending(id, body),
                    'Pago actualizado correctamente.',
                  );
                }}
                className="flex-1 touch-target rounded-xl btn-julita text-xs"
              >
                Anular y Registrar Nuevo Método
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Cancelar Pedido */}
      {cancelOrder && (
        <div className="sheet-backdrop" onClick={() => setCancelOrder(null)}>
          <div className="sheet-panel p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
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
                className="touch-target px-4 rounded-xl border border-[#E6DFD5] text-xs font-bold"
              >
                Volver
              </button>
              <button
                type="button"
                disabled={!cancelMotivo.trim()}
                onClick={() => {
                  const id = cancelOrder.id;
                  const mot = cancelMotivo;
                  setCancelOrder(null);
                  void runAction(
                    () => ordersApi.cancel(id, mot),
                    'Pedido cancelado.',
                  );
                }}
                className="flex-1 touch-target rounded-xl bg-[#B91C1C] text-white font-bold text-xs"
              >
                Confirmar Cancelación
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Drawer Agotados Temporales */}
      {stockDrawer && (
        <div className="drawer-backdrop" onClick={() => setStockDrawer(false)}>
          <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-[#E6DFD5] flex items-center justify-between bg-[#FAF7F2]">
              <h3 className="font-display font-extrabold text-base">
                Disponibilidad en tiempo real
              </h3>
              <button type="button" onClick={() => setStockDrawer(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto warm-scroll p-4 space-y-3 text-xs">
              {manageCatalog.products.map((p) => (
                <div
                  key={p.id}
                  className="p-3 rounded-2xl border border-[#E6DFD5] flex items-center justify-between"
                >
                  <span className="font-bold">{p.nombre}</span>
                  <button
                    type="button"
                    onClick={() =>
                      void catalogApi
                        .toggleProductAvailability(p.id, !p.disponible)
                        .then(() => openStockDrawer())
                    }
                    className={`px-3 py-1.5 rounded-full font-bold ${
                      p.disponible
                        ? 'bg-[#DCFCE7] text-[#15803D]'
                        : 'bg-[#FEE2E2] text-[#B91C1C]'
                    }`}
                  >
                    {p.disponible ? 'Disponible' : 'Agotado'}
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
