import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Search,
  ShieldAlert,
  Undo2,
  UserCheck,
  X,
} from 'lucide-react';
import { customersApi, ordersApi, paymentsApi } from '../../api/endpoints';
import { ApiError } from '../../api/httpClient';
import { StaffShell } from '../../components/StaffShell';
import { useToast } from '../../components/ui/ToastProvider';
import { useAuth } from '../../context/AuthContext';
import { PedidoOperativo } from '../../types/domain';
import {
  ESTADO_PAGO_LABEL,
  ESTADO_PEDIDO_LABEL,
  formatDateTimeLima,
  formatMoney,
  isValidWhatsappContact,
  MODALIDAD_LABEL,
} from '../../utils/format';

type HistTab = 'general' | 'cliente';

export default function HistorialPedidosPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [tab, setTab] = useState<HistTab>('general');

  // Filtros consulta general (7 filtros)
  const [codigo, setCodigo] = useState('');
  const [celular, setCelular] = useState('');
  const [estado, setEstado] = useState('');
  const [origen, setOrigen] = useState('');
  const [modalidad, setModalidad] = useState('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<PedidoOperativo[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [selected, setSelected] = useState<PedidoOperativo | null>(null);
  const [motivoModal, setMotivoModal] = useState<{
    type: 'refund' | 'revert';
    order: PedidoOperativo;
  } | null>(null);
  const [motivo, setMotivo] = useState('');

  // Tab Historial por Cliente
  const [clientPhone, setClientPhone] = useState('');
  const [clientLoading, setClientLoading] = useState(false);
  const [clientData, setClientData] = useState<{
    cliente: {
      id: string;
      celular: string;
      nombre: string;
      ultimaDireccion: string | null;
      ultimaReferencia: string | null;
      anonimizado: boolean;
    } | null;
    totalPedidos: number;
    pedidos: PedidoOperativo[];
  } | null>(null);
  const [anonymizeOpen, setAnonymizeOpen] = useState(false);

  const limit = 20;

  const loadHistory = useCallback(async () => {
    try {
      const res = await ordersApi.getHistory({
        codigo: codigo || undefined,
        celular: celular || undefined,
        estado: estado || undefined,
        origen: origen || undefined,
        modalidad: modalidad || undefined,
        desde: desde || undefined,
        hasta: hasta || undefined,
        page: String(page),
        limit: String(limit),
      });
      setItems(res.items);
      setTotalCount(res.total);
    } catch {
      toast('Error cargando historial de pedidos', 'error');
    }
  }, [codigo, celular, estado, origen, modalidad, desde, hasta, page, toast]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const openDetail = async (id: string) => {
    try {
      const detail = await ordersApi.getDetail(id);
      setSelected(detail);
    } catch {
      toast('No se pudo obtener el detalle de auditoría', 'error');
    }
  };

  const handleAction = async () => {
    if (!motivoModal || !motivo.trim()) return;
    try {
      if (motivoModal.type === 'refund') {
        await paymentsApi.refund(motivoModal.order.id, motivo.trim());
        toast(`Devolución registrada en ${motivoModal.order.codigo}`, 'success');
      } else {
        await ordersApi.revertState(motivoModal.order.id, motivo.trim());
        toast(`Estado revertido en ${motivoModal.order.codigo}`, 'success');
      }
      setMotivoModal(null);
      setMotivo('');
      await loadHistory();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Error en operación.', 'error');
    }
  };

  const searchClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidWhatsappContact(clientPhone)) {
      toast('Ingresa un celular válido de 9 dígitos o un @usuario de WhatsApp', 'error');
      return;
    }
    setClientLoading(true);
    try {
      const res = await customersApi.getHistory(clientPhone.trim());
      setClientData(res);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'No se encontró historial.', 'error');
    } finally {
      setClientLoading(false);
    }
  };

  const confirmAnonymize = async () => {
    if (!clientData?.cliente) return;
    try {
      await customersApi.anonymize(clientData.cliente.celular);
      toast('Datos personales del cliente anonimizados conforme Ley N.° 29733', 'success');
      setAnonymizeOpen(false);
      const updated = await customersApi.getHistory(clientData.cliente.celular);
      setClientData(updated);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Error al anonimizar.', 'error');
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / limit));

  return (
    <StaffShell title="Historial y Auditoría de Pedidos">
      <div className="space-y-4">
        {/* TABS */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('general')}
            className={`touch-target px-4 rounded-full text-xs font-bold transition ${
              tab === 'general'
                ? 'bg-[#C81E1E] text-white shadow-sm'
                : 'bg-white border border-[var(--julita-border)] text-[#1C1613]'
            }`}
          >
            Consulta General de Pedidos
          </button>
          <button
            type="button"
            onClick={() => setTab('cliente')}
            className={`touch-target px-4 rounded-full text-xs font-bold transition inline-flex items-center gap-1.5 ${
              tab === 'cliente'
                ? 'bg-[#C81E1E] text-white shadow-sm'
                : 'bg-white border border-[var(--julita-border)] text-[#1C1613]'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" /> Historial por Cliente
          </button>
        </div>

        {tab === 'general' ? (
          <>
            {/* 7 FILTROS */}
            <div className="surface-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                value={codigo}
                onChange={(e) => {
                  setCodigo(e.target.value.toUpperCase());
                  setPage(1);
                }}
                placeholder="Código (JUL-1001)"
                className="input-warm text-xs tabular-nums"
              />
              <input
                value={celular}
                onChange={(e) => {
                  setCelular(e.target.value);
                  setPage(1);
                }}
                placeholder="Celular o nombre cliente"
                className="input-warm text-xs"
              />
              <select
                value={estado}
                onChange={(e) => {
                  setEstado(e.target.value);
                  setPage(1);
                }}
                className="input-warm text-xs"
              >
                <option value="">Todos los estados</option>
                <option value="PENDIENTE">PENDIENTE</option>
                <option value="CONFIRMADO">CONFIRMADO</option>
                <option value="EN_PREPARACION">EN_PREPARACION</option>
                <option value="LISTO">LISTO</option>
                <option value="ENTREGADO">ENTREGADO</option>
                <option value="CANCELADO">CANCELADO</option>
              </select>
              <select
                value={origen}
                onChange={(e) => {
                  setOrigen(e.target.value);
                  setPage(1);
                }}
                className="input-warm text-xs"
              >
                <option value="">Todos los orígenes</option>
                <option value="WEB">WEB</option>
                <option value="WHATSAPP">WHATSAPP</option>
                <option value="TELEFONO">TELEFONO</option>
                <option value="LOCAL">LOCAL</option>
              </select>
              <select
                value={modalidad}
                onChange={(e) => {
                  setModalidad(e.target.value);
                  setPage(1);
                }}
                className="input-warm text-xs"
              >
                <option value="">Todas las modalidades</option>
                <option value="RECOJO">Recojo</option>
                <option value="DELIVERY">Delivery</option>
                <option value="EN_LOCAL">En salón</option>
              </select>
              <input
                type="date"
                value={desde}
                onChange={(e) => {
                  setDesde(e.target.value);
                  setPage(1);
                }}
                aria-label="Fecha desde"
                className="input-warm text-xs"
              />
              <input
                type="date"
                value={hasta}
                onChange={(e) => {
                  setHasta(e.target.value);
                  setPage(1);
                }}
                aria-label="Fecha hasta"
                className="input-warm text-xs"
              />
              <button
                type="button"
                onClick={() => void loadHistory()}
                className="touch-target rounded-xl btn-julita text-xs inline-flex items-center justify-center gap-1.5"
              >
                <Search className="w-4 h-4" /> Filtrar ({totalCount})
              </button>
            </div>

            <div className="surface-card overflow-hidden">
              {/* Tarjetas móvil */}
              <div className="md:hidden divide-y divide-[var(--julita-border)]">
                {items.length === 0 ? (
                  <p className="p-8 text-center text-xs text-[#6E6057]">
                    Sin pedidos para los filtros seleccionados.
                  </p>
                ) : (
                  items.map((o) => (
                    <div key={o.id} className="p-4 space-y-2.5 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-display font-extrabold text-sm text-[#1C1613] tabular-nums">
                            {o.codigo}
                          </span>
                          <p className="font-bold text-[#1C1613]">
                            {o.clienteNombre}
                            {o.clienteCelular ? ` · ${o.clienteCelular}` : ''}
                          </p>
                          <p className="text-[11px] text-[#6E6057]">
                            {o.origen} · {MODALIDAD_LABEL[o.modalidad]} ·{' '}
                            {formatDateTimeLima(o.creadoEn)}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-display font-extrabold text-sm text-[#C81E1E] tabular-nums block">
                            {formatMoney(o.total)}
                          </span>
                          <span className="badge-status bg-[#F3ECE2] text-[#1C1613] mt-1">
                            {ESTADO_PEDIDO_LABEL[o.estado]}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => void openDetail(o.id)}
                          className="touch-target px-3 rounded-xl bg-white border border-[var(--julita-border)] font-bold"
                        >
                          Auditoría
                        </button>
                        {o.estado === 'CANCELADO' &&
                          o.pagoActivo?.estado === 'CONFIRMADO' && (
                            <button
                              type="button"
                              onClick={() => {
                                setMotivoModal({ type: 'refund', order: o });
                                setMotivo('');
                              }}
                              className="touch-target px-3 rounded-xl bg-[#FEF3C7] text-[#B45309] font-bold inline-flex items-center gap-1"
                            >
                              <RotateCcw className="w-3.5 h-3.5" /> Devolver Pago
                            </button>
                          )}
                        {user?.rol === 'ADMIN' &&
                          o.estado !== 'PENDIENTE' &&
                          o.estado !== 'CANCELADO' && (
                            <button
                              type="button"
                              onClick={() => {
                                setMotivoModal({ type: 'revert', order: o });
                                setMotivo('');
                              }}
                              className="touch-target px-3 rounded-xl bg-[#FEE2E2] text-[#B91C1C] font-bold inline-flex items-center gap-1"
                            >
                              <Undo2 className="w-3.5 h-3.5" /> Revertir 1 paso
                            </button>
                          )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Tabla desktop */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF7F2] border-b border-[var(--julita-border)] text-[#6E6057]">
                    <tr>
                      <th className="p-3.5">Código</th>
                      <th className="p-3.5">Cliente</th>
                      <th className="p-3.5">Canal / Modalidad</th>
                      <th className="p-3.5">Estado</th>
                      <th className="p-3.5">Total</th>
                      <th className="p-3.5">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--julita-border)]">
                    {items.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-[#6E6057]">
                          Sin pedidos para los filtros seleccionados.
                        </td>
                      </tr>
                    ) : (
                      items.map((o) => (
                        <tr key={o.id} className="hover:bg-[#FAF7F2]/60">
                          <td className="p-3.5 font-extrabold tabular-nums text-[#1C1613]">
                            {o.codigo}
                          </td>
                          <td className="p-3.5">
                            <p className="font-bold text-[#1C1613]">
                              {o.clienteNombre}
                              {o.clienteCelular && (
                                <span className="font-semibold text-[#6E6057] tabular-nums">
                                  {' '}
                                  · {o.clienteCelular}
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-[#6E6057]">
                              {formatDateTimeLima(o.creadoEn)}
                            </p>
                          </td>
                          <td className="p-3.5">
                            {o.origen} · {MODALIDAD_LABEL[o.modalidad]}
                          </td>
                          <td className="p-3.5">
                            <span className="badge-status bg-[#F3ECE2] text-[#1C1613]">
                              {ESTADO_PEDIDO_LABEL[o.estado]}
                            </span>
                          </td>
                          <td className="p-3.5 font-extrabold text-[#C81E1E] tabular-nums">
                            {formatMoney(o.total)}
                          </td>
                          <td className="p-3.5">
                            <div className="flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                onClick={() => void openDetail(o.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-white border border-[var(--julita-border)] font-bold hover:bg-[#FAF7F2]"
                              >
                                Auditoría
                              </button>
                              {o.estado === 'CANCELADO' &&
                                o.pagoActivo?.estado === 'CONFIRMADO' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setMotivoModal({ type: 'refund', order: o });
                                      setMotivo('');
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg bg-[#FEF3C7] text-[#B45309] font-bold inline-flex items-center gap-1"
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" /> Devolver Pago
                                  </button>
                                )}
                              {user?.rol === 'ADMIN' &&
                                o.estado !== 'PENDIENTE' &&
                                o.estado !== 'CANCELADO' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setMotivoModal({ type: 'revert', order: o });
                                      setMotivo('');
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg bg-[#FEE2E2] text-[#B91C1C] font-bold inline-flex items-center gap-1"
                                  >
                                    <Undo2 className="w-3.5 h-3.5" /> Revertir 1 paso
                                  </button>
                                )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="px-4 py-3 border-t border-[var(--julita-border)] bg-[#FAF7F2] flex items-center justify-between text-xs">
                <span className="text-[#6E6057] font-semibold">
                  Página {page} de {totalPages} ({totalCount} registros)
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 rounded-lg bg-white border border-[var(--julita-border)] font-bold disabled:opacity-40 inline-flex items-center gap-1"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> Anterior
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-3 py-1.5 rounded-lg bg-white border border-[var(--julita-border)] font-bold disabled:opacity-40 inline-flex items-center gap-1"
                  >
                    Siguiente <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="space-y-4">
            <form
              onSubmit={searchClient}
              className="surface-card p-4 flex flex-col sm:flex-row gap-3 items-end"
            >
              <div className="flex-1 w-full">
                <label className="text-xs font-bold block mb-1 text-[#1C1613]">
                  Celular o @usuario del cliente
                </label>
                <input
                  required
                  maxLength={40}
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value.replace(/\s+/g, ''))}
                  placeholder="987654321 o @usuario"
                  className="input-warm"
                />
              </div>
              <button
                type="submit"
                disabled={clientLoading}
                className="touch-target px-5 rounded-xl btn-julita text-xs inline-flex items-center gap-1.5"
              >
                <Search className="w-4 h-4" />
                {clientLoading ? 'Consultando...' : 'Buscar Cliente'}
              </button>
            </form>

            {clientData && (
              <div className="surface-card p-5 space-y-4">
                {clientData.cliente ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--julita-border)] pb-4">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#B84A27]">
                        Cliente ({clientData.totalPedidos} pedidos)
                      </span>
                      <h3 className="font-display font-extrabold text-lg text-[#1C1613]">
                        {clientData.cliente.nombre} · {clientData.cliente.celular}
                      </h3>
                      {clientData.cliente.ultimaDireccion && (
                        <p className="text-xs text-[#6E6057]">
                          Última dirección: {clientData.cliente.ultimaDireccion} (
                          {clientData.cliente.ultimaReferencia})
                        </p>
                      )}
                    </div>

                    {user?.rol === 'ADMIN' && !clientData.cliente.anonimizado && (
                      <button
                        type="button"
                        onClick={() => setAnonymizeOpen(true)}
                        className="touch-target px-3.5 rounded-xl bg-[#FEE2E2] text-[#B91C1C] font-bold text-xs inline-flex items-center gap-1.5"
                      >
                        <ShieldAlert className="w-4 h-4" /> Anonimizar datos (Ley 29733)
                      </button>
                    )}
                    {clientData.cliente.anonimizado && (
                      <span className="badge-status bg-[#F3ECE2] text-[#6E6057]">
                        Datos anonimizados
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-[#6E6057]">
                    No se encontró ficha de cliente con ese número.
                  </p>
                )}

                <div className="space-y-2">
                  {clientData.pedidos.map((p) => (
                    <div
                      key={p.id}
                      className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[var(--julita-border)] flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <span className="font-extrabold text-[#1C1613] tabular-nums">
                          {p.codigo}
                        </span>{' '}
                        · {MODALIDAD_LABEL[p.modalidad]} · {formatDateTimeLima(p.creadoEn)}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="badge-status bg-white border border-[var(--julita-border)]">
                          {ESTADO_PEDIDO_LABEL[p.estado]}
                        </span>
                        <span className="font-extrabold text-[#C81E1E] tabular-nums">
                          {formatMoney(p.total)}
                        </span>
                        <button
                          type="button"
                          onClick={() => void openDetail(p.id)}
                          className="px-2.5 py-1 rounded-lg bg-white border border-[var(--julita-border)] font-bold"
                        >
                          Ver
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* DRAWER DE AUDITORÍA */}
      {selected && (
        <div className="drawer-backdrop" onClick={() => setSelected(null)}>
          <div
            className="drawer-panel p-5 space-y-4 overflow-y-auto warm-scroll"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--julita-border)] pb-3">
              <div>
                <h3 className="font-display font-extrabold text-lg text-[#1C1613] tabular-nums">
                  Auditoría — {selected.codigo}
                </h3>
                <p className="text-xs text-[#6E6057]">
                  {selected.clienteNombre} · {formatMoney(selected.total)}
                </p>
              </div>
              <button type="button" onClick={() => setSelected(null)}>
                <X className="w-5 h-5 text-[#6E6057]" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <p className="font-display font-bold text-sm text-[#1C1613]">Ítems</p>
              {selected.items.map((it, i) => (
                <div
                  key={i}
                  className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[var(--julita-border)] flex justify-between"
                >
                  <span>
                    {it.cantidad}x {it.nombreSnapshot} ({it.presentacionSnapshot})
                  </span>
                  <span className="font-bold tabular-nums">{formatMoney(it.subtotal)}</span>
                </div>
              ))}
            </div>

            {selected.pagos && selected.pagos.length > 0 && (
              <div className="space-y-2 text-xs">
                <p className="font-display font-bold text-sm text-[#1C1613]">
                  Historial de pagos
                </p>
                {selected.pagos.map((pg, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[var(--julita-border)] space-y-0.5"
                  >
                    <p className="font-bold">
                      {pg.metodo} · {ESTADO_PAGO_LABEL[pg.estado]} ({formatMoney(pg.monto)})
                    </p>
                    {pg.confirmadoPorNombre && (
                      <p className="text-[#6E6057]">Confirmado por {pg.confirmadoPorNombre}</p>
                    )}
                    {pg.motivoAnulacion && (
                      <p className="text-[#B45309]">Anulación: {pg.motivoAnulacion}</p>
                    )}
                    {pg.motivoDevolucion && (
                      <p className="text-[#B91C1C]">Devolución: {pg.motivoDevolucion}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2 text-xs">
              <p className="font-display font-bold text-sm text-[#1C1613]">
                Bitácora cronológica
              </p>
              {(selected.auditoria ?? []).map((a, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-[#FAF7F2] border border-[var(--julita-border)] space-y-1"
                >
                  <div className="flex justify-between font-bold">
                    <span className="text-[#1C1613]">{a.accion}</span>
                    <span className="text-[#6E6057]">{formatDateTimeLima(a.ocurridoEn)}</span>
                  </div>
                  <p className="text-[#6E6057]">Por: {a.usuarioNombre}</p>
                  {a.motivo && <p className="text-[#B91C1C]">Motivo: {a.motivo}</p>}
                  {a.detalle && <p className="text-[#231B17]">{a.detalle}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL REVERTIR / DEVOLVER */}
      {motivoModal && (
        <div className="sheet-backdrop" onClick={() => setMotivoModal(null)}>
          <div className="sheet-panel p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display font-extrabold text-lg">
              {motivoModal.type === 'refund' ? 'Devolver Pago' : 'Revertir 1 Paso'} —{' '}
              {motivoModal.order.codigo}
            </h3>
            <input
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Motivo obligatorio"
              className="input-warm"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMotivoModal(null)}
                className="touch-target px-4 rounded-xl border border-[var(--julita-border)] text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!motivo.trim()}
                onClick={() => void handleAction()}
                className="flex-1 touch-target rounded-xl btn-julita text-xs font-bold"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL ANONIMIZAR CLIENTE */}
      {anonymizeOpen && clientData?.cliente && (
        <div className="sheet-backdrop" onClick={() => setAnonymizeOpen(false)}>
          <div className="sheet-panel p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display font-extrabold text-lg text-[#B91C1C]">
              Anonimizar Cliente — Ley N.° 29733
            </h3>
            <p className="text-xs text-[#6E6057] leading-relaxed">
              Esta acción reemplazará nombre, dirección y referencia de{' '}
              <strong>{clientData.cliente.nombre}</strong> ({clientData.cliente.celular}) por registros anónimos sin alterar los montos históricos de caja. No es reversible.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAnonymizeOpen(false)}
                className="touch-target px-4 rounded-xl border border-[var(--julita-border)] text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void confirmAnonymize()}
                className="flex-1 touch-target rounded-xl bg-[#B91C1C] text-white font-bold text-xs"
              >
                Confirmar Anonimización
              </button>
            </div>
          </div>
        </div>
      )}
    </StaffShell>
  );
}
