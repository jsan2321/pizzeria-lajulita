import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Search, Trash2, UserCheck } from 'lucide-react';
import { catalogApi, customersApi, ordersApi } from '../../api/endpoints';
import { ApiError } from '../../api/httpClient';
import { ProductCustomSheet } from '../../components/ProductCustomSheet';
import { StaffShell } from '../../components/StaffShell';
import { computeItemUnitPrice } from '../../context/CartContext';
import {
  CartItem,
  Category,
  MetodoPago,
  ModalidadAtencion,
  MomentoPago,
  OrigenPedido,
  Product,
} from '../../types/domain';
import { formatMoney, normalizeSearchText } from '../../utils/format';

export default function CajaPedidoPage() {
  const { id } = useParams<{ id?: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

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

  // Ajustes automáticos de RN-03 / RN-22
  useEffect(() => {
    if (isEdit) return;
    if (modalidad === 'EN_LOCAL') {
      setOrigen('LOCAL');
      setMomentoPago('AL_FINALIZAR_CONSUMO');
    } else if (modalidad === 'DELIVERY') {
      if (origen === 'LOCAL') setOrigen('WHATSAPP');
      setMomentoPago('ANTICIPADO');
      setMetodoPago('YAPE');
    } else {
      if (momentoPago === 'AL_FINALIZAR_CONSUMO') {
        setMomentoPago('AL_RECOGER');
      }
    }
  }, [modalidad, origen, momentoPago, isEdit]);

  const lookupCustomer = async () => {
    if (!/^9\d{8}$/.test(clienteCelular.trim())) return;
    try {
      const res = await customersApi.getHistory(clienteCelular.trim());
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
      } else {
        await ordersApi.createCashier({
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

  return (
    <StaffShell title={isEdit ? 'Editar Pedido' : 'Nuevo Pedido POS (Multicanal)'}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#6E6057] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar producto..."
                className="input-warm pl-10"
              />
            </div>
          </div>

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedCat('all')}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
                selectedCat === 'all'
                  ? 'bg-[#C81E1E] text-white border-[#C81E1E]'
                  : 'bg-white border-[#E6DFD5]'
              }`}
            >
              Todos
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCat(c.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border shrink-0 ${
                  selectedCat === c.id
                    ? 'bg-[#C81E1E] text-white border-[#C81E1E]'
                    : 'bg-white border-[#E6DFD5]'
                }`}
              >
                {c.nombre}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {filteredProducts.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setActiveProduct(p)}
                className="p-3.5 rounded-2xl bg-white border border-[#E6DFD5] hover:border-[#C81E1E] text-left transition flex flex-col justify-between min-h-[100px]"
              >
                <span className="font-display font-bold text-sm text-[#1C1613]">
                  {p.nombre}
                </span>
                <span className="text-xs font-extrabold text-[#C81E1E] tabular-nums mt-2">
                  Desde {formatMoney(p.precioDesde ?? 0)}
                </span>
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white rounded-3xl border border-[#E6DFD5] p-5 space-y-4"
        >
          <h2 className="font-display font-extrabold text-base">Ticket de Caja</h2>

          {!isEdit && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-bold block mb-1">Canal origen</label>
                <select
                  value={origen}
                  onChange={(e) => setOrigen(e.target.value as OrigenPedido)}
                  className="input-warm text-xs"
                >
                  <option value="WHATSAPP">WHATSAPP</option>
                  <option value="TELEFONO">TELEFONO</option>
                  <option value="LOCAL">LOCAL</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold block mb-1">Modalidad</label>
                <select
                  value={modalidad}
                  onChange={(e) => setModalidad(e.target.value as ModalidadAtencion)}
                  className="input-warm text-xs"
                >
                  <option value="RECOJO">RECOJO</option>
                  <option value="DELIVERY">DELIVERY</option>
                  <option value="EN_LOCAL">EN_LOCAL</option>
                </select>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <div className="flex gap-2">
              <input
                value={clienteCelular}
                maxLength={9}
                onChange={(e) =>
                  setClienteCelular(e.target.value.replace(/\D/g, ''))
                }
                placeholder={
                  modalidad === 'EN_LOCAL'
                    ? 'Celular (opcional)'
                    : 'Celular 9 dígitos *'
                }
                className="input-warm text-xs tabular-nums"
              />
              <button
                type="button"
                onClick={() => void lookupCustomer()}
                className="touch-target px-3 rounded-xl bg-[#FAF7F2] border border-[#E6DFD5] text-xs font-bold inline-flex items-center gap-1 shrink-0"
              >
                <UserCheck className="w-4 h-4 text-[#C81E1E]" /> Buscar
              </button>
            </div>
            {clienteMsg && (
              <p className="text-[11px] font-bold text-[#15803D]">{clienteMsg}</p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                value={clienteNombre}
                onChange={(e) => setClienteNombre(e.target.value)}
                placeholder="Nombre cliente"
                className="input-warm text-xs"
              />
              {modalidad === 'EN_LOCAL' && (
                <input
                  value={mesa}
                  onChange={(e) => setMesa(e.target.value)}
                  placeholder="N.° de Mesa (Ej: Mesa 4)"
                  className="input-warm text-xs"
                />
              )}
            </div>
            {modalidad === 'DELIVERY' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  value={direccion}
                  onChange={(e) => setDireccion(e.target.value)}
                  placeholder="Dirección exacta *"
                  className="input-warm text-xs"
                />
                <input
                  value={referencia}
                  onChange={(e) => setReferencia(e.target.value)}
                  placeholder="Referencia *"
                  className="input-warm text-xs"
                />
              </div>
            )}
            {isEdit && (
              <input
                value={notaModificacion}
                onChange={(e) => setNotaModificacion(e.target.value)}
                placeholder="Nota de cambio para cocina (opcional)"
                className="input-warm text-xs"
              />
            )}
          </div>

          {!isEdit && (
            <div className="space-y-2 border-t border-[#E6DFD5] pt-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold block mb-1">Momento pago</label>
                  <select
                    value={momentoPago}
                    onChange={(e) => setMomentoPago(e.target.value as MomentoPago)}
                    className="input-warm text-xs"
                  >
                    {modalidad === 'DELIVERY' && (
                      <option value="ANTICIPADO">ANTICIPADO</option>
                    )}
                    {modalidad === 'RECOJO' && (
                      <>
                        <option value="AL_RECOGER">AL_RECOGER</option>
                        <option value="ANTICIPADO">ANTICIPADO</option>
                      </>
                    )}
                    {modalidad === 'EN_LOCAL' && (
                      <>
                        <option value="AL_FINALIZAR_CONSUMO">AL_FINALIZAR_CONSUMO</option>
                        <option value="ANTICIPADO">ANTICIPADO</option>
                      </>
                    )}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold block mb-1">Método</label>
                  <select
                    value={metodoPago}
                    onChange={(e) => setMetodoPago(e.target.value as MetodoPago)}
                    className="input-warm text-xs"
                  >
                    <option value="YAPE">YAPE</option>
                    {!(modalidad === 'DELIVERY' || (modalidad === 'RECOJO' && momentoPago === 'ANTICIPADO')) && (
                      <option value="EFECTIVO">EFECTIVO</option>
                    )}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 text-xs font-semibold pt-1">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={pagoConfirmadoInmediato}
                    onChange={(e) => setPagoConfirmadoInmediato(e.target.checked)}
                  />
                  Cobro ya verificado
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={confirmarInmediato}
                    onChange={(e) => setConfirmarInmediato(e.target.checked)}
                  />
                  Enviar directo a Cocina
                </label>
              </div>
            </div>
          )}

          <div className="border-t border-[#E6DFD5] pt-3 space-y-2 max-h-52 overflow-y-auto warm-scroll">
            {ticketItems.map((it, idx) => (
              <div
                key={it.key}
                className="flex items-center justify-between gap-2 text-xs bg-[#FAF7F2] p-2.5 rounded-xl"
              >
                <div className="min-w-0">
                  <p className="font-bold truncate">
                    {it.cantidad}x {it.productNombre} ({it.presentationNombre})
                  </p>
                  <p className="text-[11px] text-[#6E6057] tabular-nums">
                    {formatMoney(computeItemUnitPrice(it) * it.cantidad)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setTicketItems((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="text-[#B91C1C] p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-between font-display font-extrabold text-base border-t border-[#E6DFD5] pt-3">
            <span>Total</span>
            <span className="text-[#C81E1E] tabular-nums">{formatMoney(total)}</span>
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
            className="w-full touch-target rounded-xl btn-julita text-sm inline-flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            {saving
              ? 'Guardando...'
              : isEdit
                ? 'Guardar Cambios'
                : 'Registrar Pedido'}
          </button>
        </form>
      </div>

      <ProductCustomSheet
        product={activeProduct}
        onClose={() => setActiveProduct(null)}
        onConfirm={(sel) => {
          setTicketItems((prev) => [
            ...prev,
            { ...sel, key: `${sel.presentationId}-${Date.now()}` },
          ]);
          setActiveProduct(null);
        }}
      />
    </StaffShell>
  );
}
