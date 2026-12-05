import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { catalogApi, customersApi, ordersApi } from '../../api/endpoints';
import { ApiError } from '../../api/httpClient';
import { ProductCustomSheet } from '../../components/ProductCustomSheet';
import { StaffShell } from '../../components/StaffShell';
import { useToast } from '../../components/ui/ToastProvider';
import { computeItemUnitPrice } from '../../context/CartContext';
import {
  CartItem,
  Category,
  EstadoPedido,
  MetodoPago,
  ModalidadAtencion,
  MomentoPago,
  OrigenPedido,
  Product,
} from '../../types/domain';
import {
  formatMoney,
  isValidWhatsappContact,
  normalizeSearchText,
} from '../../utils/format';

const QUICK_TABLES = ['Mesa 1', 'Mesa 2', 'Mesa 3', 'Mesa 4', 'Mesa 5', 'Mesa 6', 'Mesa 7', 'Mesa 8'];

export default function CajaPedidoPage() {
  const { id } = useParams<{ id?: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { toast } = useToast();

  const [mobilePane, setMobilePane] = useState<'carta' | 'ticket'>('carta');
  const [editBlockedState, setEditBlockedState] = useState<EstadoPedido | null>(null);
  const [editOrderCode, setEditOrderCode] = useState<string>('');

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCat, setSelectedCat] = useState('all');
  const [search, setSearch] = useState('');
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);

  const [origen, setOrigen] = useState<OrigenPedido>('WHATSAPP');
  const [modalidad, setModalidad] = useState<ModalidadAtencion>('RECOJO');
  const [clienteNombre, setClienteNombre] = useState('');
  const [clienteCelular, setClienteCelular] = useState('');
  const [direccion, setDireccion] = useState('');
  const [referencia, setReferencia] = useState('');
  const [mesa, setMesa] = useState('');
  const [metodoPago, setMetodoPago] = useState<MetodoPago>('EFECTIVO');
  const [momentoPago, setMomentoPago] = useState<MomentoPago>('AL_RECOGER');
  const [pagoConfirmadoInmediato, setPagoConfirmadoInmediato] = useState(false);
  const [confirmarInmediato, setConfirmarInmediato] = useState(true);
  const [notaModificacion, setNotaModificacion] = useState('');

  const [ticketItems, setTicketItems] = useState<CartItem[]>([]);
  const [clienteMsg, setClienteMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void Promise.all([catalogApi.getCategories(), catalogApi.getProducts()]).then(
      ([cats, prods]) => {
        setCategories(cats);
        setProducts(prods);
      },
    );
  }, []);

  useEffect(() => {
    if (!id) return;
    void ordersApi.getDetail(id).then((order) => {
      setEditOrderCode(order.codigo);
      if (order.estado !== 'PENDIENTE' && order.estado !== 'CONFIRMADO') {
        setEditBlockedState(order.estado);
        return;
      }
      setOrigen(order.origen);
      setModalidad(order.modalidad);
      setClienteNombre(order.clienteNombre);
      setClienteCelular(order.clienteCelular ?? '');
      setDireccion(order.direccion ?? '');
      setReferencia(order.referencia ?? '');
      setMesa(order.mesa ?? '');
      setTicketItems(
        order.items.map((it, idx) => ({
          key: `${it.presentationId}-${idx}`,
          productId: it.productId,
          productNombre: it.nombreSnapshot,
          presentationId: it.presentationId,
          presentationNombre: it.presentacionSnapshot,
          precioBase: Number(it.precioBaseSnapshot),
          cantidad: it.cantidad,
          ingredientesRemovidos: it.ingredientesRemovidos,
          adicionales: it.adicionalesSnapshot,
          observaciones: it.observaciones ?? '',
        })),
      );
    });
  }, [id]);

  // Sincroniza canal -> modalidad válida (RN-03) -> momento/método válidos (RN-22 / RN-23)
  const handleChannelChange = (nextOrigin: OrigenPedido) => {
    setOrigen(nextOrigin);
    if (nextOrigin === 'LOCAL') {
      if (modalidad === 'DELIVERY') setModalidad('EN_LOCAL');
    } else if (modalidad === 'EN_LOCAL') {
      setModalidad('RECOJO');
    }
  };

  useEffect(() => {
    if (isEdit) return;
    if (modalidad === 'EN_LOCAL') {
      if (origen !== 'LOCAL') setOrigen('LOCAL');
      if (momentoPago === 'AL_RECOGER') {
        setMomentoPago('AL_FINALIZAR_CONSUMO');
      }
    } else if (modalidad === 'DELIVERY') {
      if (origen === 'LOCAL') setOrigen('WHATSAPP');
      setMomentoPago('ANTICIPADO');
      setMetodoPago('YAPE');
    } else {
      // RECOJO: remoto (WHATSAPP/TELEFONO) siempre es YAPE + ANTICIPADO; presencial (LOCAL) permite YAPE/EFECTIVO ANTICIPADO
      setMomentoPago('ANTICIPADO');
      if (origen !== 'LOCAL' && metodoPago !== 'YAPE') {
        setMetodoPago('YAPE');
      }
    }
  }, [modalidad, origen, momentoPago, metodoPago, isEdit]);

  // RN-23: Al finalizar consumo nace pendiente; pago anticipado exige confirmación antes de cocina
  useEffect(() => {
    if (isEdit) return;
    if (momentoPago !== 'ANTICIPADO') {
      setPagoConfirmadoInmediato(false);
    } else if (!pagoConfirmadoInmediato) {
      setConfirmarInmediato(false);
    }
  }, [momentoPago, pagoConfirmadoInmediato, isEdit]);

  const lookupCustomer = async (phoneValue?: string) => {
    const clean = (phoneValue ?? clienteCelular).trim();
    if (!isValidWhatsappContact(clean)) return;
    try {
      const res = await customersApi.getHistory(clean);
      if (res.cliente && !res.cliente.anonimizado) {
        setClienteNombre(res.cliente.nombre);
        if (res.cliente.ultimaDireccion) setDireccion(res.cliente.ultimaDireccion);
        if (res.cliente.ultimaReferencia) setReferencia(res.cliente.ultimaReferencia);
        setClienteMsg(`Cliente frecuente (${res.totalPedidos} pedidos previos)`);
      } else {
        setClienteMsg('Cliente nuevo');
      }
    } catch {
      // ignore
    }
  };

  const filteredProducts = useMemo(() => {
    const q = normalizeSearchText(search);
    return products.filter((p) => {
      if (selectedCat !== 'all' && p.categoryId !== selectedCat) return false;
      if (!q) return true;
      return normalizeSearchText(p.nombre).includes(q);
    });
  }, [products, selectedCat, search]);

  const total = useMemo(
    () =>
      ticketItems.reduce(
        (acc, it) => acc + computeItemUnitPrice(it) * it.cantidad,
        0,
      ),
    [ticketItems],
  );

  const ticketCount = ticketItems.reduce((acc, it) => acc + it.cantidad, 0);

  const updateItemQty = (key: string, nextQty: number) => {
    if (nextQty <= 0) {
      setTicketItems((prev) => prev.filter((x) => x.key !== key));
      return;
    }
    setTicketItems((prev) =>
      prev.map((x) => (x.key === key ? { ...x, cantidad: nextQty } : x)),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!ticketItems.length) {
      setError('Agrega al menos un producto al ticket.');
      return;
    }

    setSaving(true);
    try {
      const itemsPayload = ticketItems.map((it) => ({
        productId: it.productId,
        presentationId: it.presentationId,
        cantidad: it.cantidad,
        addonIds: it.adicionales.map((a) => a.id),
        ingredientesRemovidos: it.ingredientesRemovidos,
        observaciones: it.observaciones || undefined,
      }));

      if (isEdit && id) {
        await ordersApi.updateOrder(id, {
          clienteNombre: clienteNombre.trim(),
          clienteCelular: clienteCelular.trim() || null,
          direccion: modalidad === 'DELIVERY' ? direccion.trim() : null,
          referencia: modalidad === 'DELIVERY' ? referencia.trim() : null,
          mesa: modalidad === 'EN_LOCAL' ? mesa.trim() : null,
          notaModificacion: notaModificacion.trim() || undefined,
          items: itemsPayload,
        });
        toast(`Pedido ${editOrderCode} actualizado`, 'success');
      } else {
        const created = await ordersApi.createCashier({
          origen,
          modalidad,
          clienteNombre: clienteNombre.trim() || undefined,
          clienteCelular: clienteCelular.trim() || undefined,
          direccion: modalidad === 'DELIVERY' ? direccion.trim() : undefined,
          referencia: modalidad === 'DELIVERY' ? referencia.trim() : undefined,
          mesa: modalidad === 'EN_LOCAL' ? mesa.trim() : undefined,
          metodoPago,
          momentoPago,
          pagoConfirmadoInmediato,
          confirmarInmediato,
          items: itemsPayload,
        });
        toast(`Pedido ${created.codigo} registrado`, 'success');
      }

      navigate('/caja');
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo guardar el pedido.',
      );
    } finally {
      setSaving(false);
    }
  };

  if (editBlockedState) {
    return (
      <StaffShell title={`Editar ${editOrderCode}`}>
        <div className="max-w-lg mx-auto surface-card p-6 text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-[#C81E1E] mx-auto" />
          <h2 className="font-display font-extrabold text-xl text-[#1C1613]">
            Este pedido ya no puede editarse
          </h2>
          <p className="text-xs text-[#6E6057]">
            El pedido <strong>{editOrderCode}</strong> se encuentra en estado{' '}
            <strong>{editBlockedState}</strong>. Solo se pueden modificar tickets en estado{' '}
            <strong>PENDIENTE</strong> o <strong>CONFIRMADO</strong>.
          </p>
          <Link
            to="/caja"
            className="inline-flex touch-target px-5 items-center justify-center rounded-xl btn-julita text-xs gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" /> Volver a Bandeja de Caja
          </Link>
        </div>
      </StaffShell>
    );
  }

  return (
    <StaffShell
      title={isEdit ? `Editar Pedido ${editOrderCode}` : 'Registrar Pedido (Caja)'}
      headerRight={
        <Link
          to="/caja"
          className="hidden lg:inline-flex touch-target px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-bold items-center gap-1 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[#F5B700]" /> Bandeja
        </Link>
      }
    >
      {/* Selector móvil Carta / Ticket */}
      <div className="lg:hidden grid grid-cols-2 gap-2 mb-4 bg-white p-1.5 rounded-2xl border border-[var(--julita-border)]">
        <button
          type="button"
          onClick={() => setMobilePane('carta')}
          className={`touch-target rounded-xl text-xs font-extrabold ${
            mobilePane === 'carta' ? 'bg-[#1C1613] text-white' : 'text-[#6E6057]'
          }`}
        >
          Carta ({filteredProducts.length})
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('ticket')}
          className={`touch-target rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 ${
            mobilePane === 'ticket' ? 'bg-[#C81E1E] text-white' : 'text-[#6E6057]'
          }`}
        >
          <ShoppingBag className="w-4 h-4" /> Ticket ({ticketCount}) · {formatMoney(total)}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* CARTA POS */}
        <div
          className={`lg:col-span-7 space-y-3 ${
            mobilePane === 'carta' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="relative">
            <Search className="w-4 h-4 text-[#6E6057] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar producto en carta..."
              className="input-warm pl-10"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setSelectedCat('all')}
              className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-bold transition ${
                selectedCat === 'all'
                  ? 'bg-[#C81E1E] text-white'
                  : 'bg-white border border-[var(--julita-border)]'
              }`}
            >
              Todos
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCat(c.id)}
                className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-bold transition ${
                  selectedCat === c.id
                    ? 'bg-[#C81E1E] text-white'
                    : 'bg-white border border-[var(--julita-border)]'
                }`}
              >
                {c.nombre}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredProducts.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setActiveProduct(p)}
                className="text-left surface-card-interactive p-4 flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-display font-extrabold text-sm text-[#1C1613]">
                      {p.nombre}
                    </span>
                    <span className="text-xs font-extrabold text-[#C81E1E] tabular-nums shrink-0">
                      {formatMoney(p.precioDesde ?? 0)}
                    </span>
                  </div>
                  {p.descripcion && (
                    <p className="text-[11px] text-[#6E6057] mt-1 line-clamp-2">
                      {p.descripcion}
                    </p>
                  )}
                </div>
                <span className="text-[11px] font-bold text-[#B84A27]">
                  + Elegir tamaño
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* TICKET POS */}
        <form
          onSubmit={handleSubmit}
          className={`lg:col-span-5 surface-card p-5 space-y-4 lg:sticky lg:top-20 ${
            mobilePane === 'ticket' ? 'block' : 'hidden lg:block'
          }`}
        >
          <h2 className="font-display font-extrabold text-base text-[#1C1613]">
            Comanda / Ticket
          </h2>

          {!isEdit && (
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-bold text-[#6E6057] block mb-1">
                  Canal
                </label>
                <select
                  value={origen}
                  onChange={(e) => handleChannelChange(e.target.value as OrigenPedido)}
                  className="input-warm text-xs"
                >
                  <option value="WHATSAPP">WhatsApp</option>
                  <option value="TELEFONO">Teléfono</option>
                  <option value="LOCAL">Salón / Caja</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold text-[#6E6057] block mb-1">
                  Modalidad
                </label>
                <select
                  value={modalidad}
                  onChange={(e) => setModalidad(e.target.value as ModalidadAtencion)}
                  className="input-warm text-xs"
                >
                  {origen === 'LOCAL' ? (
                    <>
                      <option value="EN_LOCAL">Consumo en salón</option>
                      <option value="RECOJO">Recojo en local (para llevar)</option>
                    </>
                  ) : (
                    <>
                      <option value="RECOJO">Recojo en local</option>
                      <option value="DELIVERY">Delivery</option>
                    </>
                  )}
                </select>
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            <div className="flex gap-2">
              <input
                value={clienteCelular}
                maxLength={40}
                onChange={(e) => {
                  const val = e.target.value.replace(/\s+/g, '');
                  setClienteCelular(val);
                  if (isValidWhatsappContact(val)) void lookupCustomer(val);
                }}
                placeholder="Celular (9 dígitos) o @usuario"
                className="input-warm text-xs flex-1"
              />
              <button
                type="button"
                onClick={() => void lookupCustomer()}
                className="touch-target px-3 rounded-xl bg-[#FAF7F2] border border-[var(--julita-border)] text-xs font-bold inline-flex items-center gap-1"
              >
                <UserCheck className="w-4 h-4 text-[#B84A27]" /> Buscar
              </button>
            </div>
            {clienteMsg && (
              <p className="text-[11px] font-bold text-emerald-700">{clienteMsg}</p>
            )}
            <input
              value={clienteNombre}
              onChange={(e) => setClienteNombre(e.target.value)}
              placeholder={modalidad === 'EN_LOCAL' ? 'Cliente o referencia' : 'Nombre del cliente *'}
              required={modalidad !== 'EN_LOCAL'}
              className="input-warm text-xs"
            />
            {modalidad === 'DELIVERY' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  required
                  value={direccion}
                  onChange={(e) => setDireccion(e.target.value)}
                  placeholder="Dirección exacta *"
                  className="input-warm text-xs"
                />
                <input
                  required
                  value={referencia}
                  onChange={(e) => setReferencia(e.target.value)}
                  placeholder="Referencia *"
                  className="input-warm text-xs"
                />
              </div>
            )}
            {modalidad === 'EN_LOCAL' && (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_TABLES.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMesa(m)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                        mesa === m
                          ? 'bg-[#C81E1E] text-white border-[#C81E1E]'
                          : 'bg-[#FAF7F2] border-[var(--julita-border)] text-[#1C1613]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <input
                  required
                  value={mesa}
                  onChange={(e) => setMesa(e.target.value)}
                  placeholder="Mesa asignada (ej: Mesa 4) *"
                  className="input-warm text-xs"
                />
              </div>
            )}
            {isEdit && (
              <input
                value={notaModificacion}
                onChange={(e) => setNotaModificacion(e.target.value)}
                placeholder="Nota para cocina (ej: Cambiar tamaño a Familiar)"
                className="input-warm text-xs"
              />
            )}
          </div>

          <div className="space-y-2 max-h-56 overflow-y-auto warm-scroll border-t border-b border-[var(--julita-border)] py-3">
            {ticketItems.length === 0 ? (
              <p className="text-xs text-[#6E6057] text-center py-4">
                Toca productos de la carta para armar el ticket.
              </p>
            ) : (
              ticketItems.map((it) => (
                <div
                  key={it.key}
                  className="flex items-center justify-between gap-2 text-xs bg-[#FAF7F2] p-2.5 rounded-xl"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-[#1C1613] truncate">
                      {it.productNombre} ({it.presentationNombre})
                    </p>
                    {it.adicionales.length > 0 && (
                      <p className="text-[11px] text-emerald-700">
                        + {it.adicionales.map((a) => a.nombre).join(', ')}
                      </p>
                    )}
                    {it.ingredientesRemovidos.length > 0 && (
                      <p className="text-[11px] text-[#B45309]">
                        Sin: {it.ingredientesRemovidos.join(', ')}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateItemQty(it.key, it.cantidad - 1)}
                      className="w-7 h-7 rounded-lg bg-white border border-[var(--julita-border)] inline-flex items-center justify-center"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-5 text-center font-extrabold tabular-nums">
                      {it.cantidad}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateItemQty(it.key, it.cantidad + 1)}
                      className="w-7 h-7 rounded-lg bg-white border border-[var(--julita-border)] inline-flex items-center justify-center"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <span className="font-bold tabular-nums w-14 text-right">
                      {formatMoney(computeItemUnitPrice(it) * it.cantidad)}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateItemQty(it.key, 0)}
                      className="text-[#B91C1C] p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {!isEdit && (
            <div className="space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-bold text-[#6E6057] block mb-1">
                    Método de pago
                  </label>
                  <select
                    value={metodoPago}
                    onChange={(e) => setMetodoPago(e.target.value as MetodoPago)}
                    disabled={
                      modalidad === 'DELIVERY' ||
                      (modalidad === 'RECOJO' && origen !== 'LOCAL')
                    }
                    className="input-warm text-xs"
                  >
                    {(modalidad === 'DELIVERY' ||
                      (modalidad === 'RECOJO' && origen !== 'LOCAL')) ? (
                      <option value="YAPE">Yape</option>
                    ) : (
                      <>
                        <option value="EFECTIVO">Efectivo</option>
                        <option value="YAPE">Yape</option>
                      </>
                    )}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-[#6E6057] block mb-1">
                    Momento de pago
                  </label>
                  <select
                    value={momentoPago}
                    onChange={(e) => setMomentoPago(e.target.value as MomentoPago)}
                    disabled={modalidad === 'DELIVERY' || modalidad === 'RECOJO'}
                    className="input-warm text-xs"
                  >
                    {(modalidad === 'DELIVERY' || modalidad === 'RECOJO') && (
                      <option value="ANTICIPADO">Anticipado</option>
                    )}
                    {modalidad === 'EN_LOCAL' && (
                      <>
                        <option value="AL_FINALIZAR_CONSUMO">Al finalizar consumo</option>
                        <option value="ANTICIPADO">Anticipado (paga ahora)</option>
                      </>
                    )}
                  </select>
                </div>
              </div>

              {momentoPago === 'ANTICIPADO' && (
                <label className="flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pagoConfirmadoInmediato}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setPagoConfirmadoInmediato(checked);
                      if (checked) setConfirmarInmediato(true);
                    }}
                  />
                  Pago ya recibido y verificado ahora
                </label>
              )}

              <label
                className={`flex items-center gap-2 font-semibold ${
                  momentoPago === 'ANTICIPADO' && !pagoConfirmadoInmediato
                    ? 'opacity-50 cursor-not-allowed'
                    : 'cursor-pointer'
                }`}
              >
                <input
                  type="checkbox"
                  checked={confirmarInmediato}
                  disabled={momentoPago === 'ANTICIPADO' && !pagoConfirmadoInmediato}
                  onChange={(e) => setConfirmarInmediato(e.target.checked)}
                />
                Pasar directo a Cocina al guardar
              </label>

              {momentoPago === 'ANTICIPADO' && !pagoConfirmadoInmediato && (
                <p className="text-[11px] text-[#B45309] bg-[#FEF3C7]/70 px-3 py-2 rounded-xl">
                  Pago anticipado pendiente: el pedido quedará en <strong>Por Confirmar</strong> hasta que valides el Yape.
                </p>
              )}
            </div>
          )}

          <div className="flex items-center justify-between text-base font-display font-extrabold pt-1">
            <span>Total Ticket</span>
            <span className="text-[#C81E1E] text-xl tabular-nums">
              {formatMoney(total)}
            </span>
          </div>

          {error && (
            <div className="rounded-xl bg-[#FEE2E2] text-[#B91C1C] px-3 py-2 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full touch-target rounded-2xl btn-julita text-sm inline-flex items-center justify-center gap-2 shadow-md"
          >
            <CheckCircle2 className="w-4 h-4" />
            {saving
              ? 'Guardando...'
              : isEdit
                ? 'Actualizar Pedido'
                : 'Confirmar y Guardar'}
          </button>
        </form>
      </div>

      <ProductCustomSheet
        product={activeProduct}
        onClose={() => setActiveProduct(null)}
        onConfirm={(sel) => {
          const itemKey = [
            sel.presentationId,
            [...sel.ingredientesRemovidos].sort().join(','),
            sel.adicionales.map((a) => a.id).sort().join(','),
            sel.observaciones.trim(),
          ].join('|');
          const nextItem: CartItem = { ...sel, key: itemKey };
          setTicketItems((prev) => {
            const idx = prev.findIndex((p) => p.key === itemKey);
            if (idx >= 0) {
              const next = [...prev];
              next[idx] = { ...next[idx], cantidad: next[idx].cantidad + nextItem.cantidad };
              return next;
            }
            return [...prev, nextItem];
          });
          setActiveProduct(null);
          toast(`${sel.productNombre} agregado al ticket`, 'success');
        }}
      />
    </StaffShell>
  );
}
