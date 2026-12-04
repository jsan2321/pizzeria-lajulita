import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Bike, CheckCircle2, Store } from 'lucide-react';
import { ordersApi } from '../../api/endpoints';
import { ApiError } from '../../api/httpClient';
import { PublicLayout } from '../../components/PublicLayout';
import { useBusiness } from '../../context/BusinessContext';
import { computeItemUnitPrice, useCart } from '../../context/CartContext';
import { MetodoPago, ModalidadAtencion, MomentoPago } from '../../types/domain';
import { formatMoney } from '../../utils/format';

const SAVED_CONTACT_KEY = 'julita_saved_contact_v1';

interface SavedContact {
  nombre: string;
  celular: string;
  direccion: string;
  referencia: string;
}

export default function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const { info } = useBusiness();
  const navigate = useNavigate();

  const [modalidad, setModalidad] = useState<'RECOJO' | 'DELIVERY'>('RECOJO');
  const [nombre, setNombre] = useState('');
  const [celular, setCelular] = useState('');
  const [direccion, setDireccion] = useState('');
  const [referencia, setReferencia] = useState('');
  const [recordar, setRecordar] = useState(false);

  const [momentoPago, setMomentoPago] = useState<MomentoPago>('AL_RECOGER');
  const [metodoPago, setMetodoPago] = useState<MetodoPago>('YAPE');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVED_CONTACT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SavedContact>;
        setNombre(parsed.nombre ?? '');
        setCelular(parsed.celular ?? '');
        setDireccion(parsed.direccion ?? '');
        setReferencia(parsed.referencia ?? '');
        setRecordar(true);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Aplicar reglas de modalidad / pago (RN-22)
  useEffect(() => {
    if (modalidad === 'DELIVERY') {
      setMomentoPago('ANTICIPADO');
      setMetodoPago('YAPE');
    }
  }, [modalidad]);

  useEffect(() => {
    if (momentoPago === 'ANTICIPADO') {
      setMetodoPago('YAPE');
    }
  }, [momentoPago]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!items.length) {
      setError('Tu carrito está vacío.');
      return;
    }

    if (!/^9\d{8}$/.test(celular.trim())) {
      setError('Ingresa un número celular peruano de 9 dígitos que inicie con 9.');
      return;
    }

    if (modalidad === 'DELIVERY' && (!direccion.trim() || !referencia.trim())) {
      setError('Para delivery debes indicar dirección exacta y referencia.');
      return;
    }

    setSubmitting(true);
    try {
      if (recordar) {
        localStorage.setItem(
          SAVED_CONTACT_KEY,
          JSON.stringify({ nombre, celular, direccion, referencia }),
        );
      } else {
        localStorage.removeItem(SAVED_CONTACT_KEY);
      }

      const created = await ordersApi.createPublic({
        modalidad: modalidad as ModalidadAtencion,
        clienteNombre: nombre.trim(),
        clienteCelular: celular.trim(),
        direccion: modalidad === 'DELIVERY' ? direccion.trim() : undefined,
        referencia: modalidad === 'DELIVERY' ? referencia.trim() : undefined,
        metodoPago,
        momentoPago,
        items: items.map((i) => ({
          productId: i.productId,
          presentationId: i.presentationId,
          cantidad: i.cantidad,
          addonIds: i.adicionales.map((a) => a.id),
          ingredientesRemovidos: i.ingredientesRemovidos,
          observaciones: i.observaciones || undefined,
        })),
      });

      clearCart();
      navigate(`/confirmacion/${created.codigo}`, {
        state: { order: created },
      });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No pudimos registrar tu pedido. Intenta nuevamente.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <PublicLayout hideCartButton>
        <div className="max-w-xl mx-auto px-4 py-14 text-center space-y-4">
          <h1 className="font-display font-extrabold text-2xl text-[#1C1613]">
            No tienes productos en tu pedido
          </h1>
          <Link
            to="/catalogo"
            className="inline-flex touch-target px-6 items-center justify-center rounded-xl btn-julita text-sm"
          >
            Ir a la Carta Digital
          </Link>
        </div>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout hideCartButton>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-16">
        <Link
          to="/catalogo"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6E6057] hover:text-[#C81E1E] mb-4"
        >
          <ArrowLeft className="w-4 h-4" /> Volver a la carta
        </Link>

        <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1613] mb-6">
          Finalizar Pedido
        </h1>

        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
        >
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white rounded-3xl border border-[#E6DFD5] p-5 space-y-4">
              <h2 className="font-display font-bold text-base text-[#1C1613]">
                1. Modalidad de entrega
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setModalidad('RECOJO')}
                  className={`touch-target p-3.5 rounded-2xl border text-left transition ${
                    modalidad === 'RECOJO'
                      ? 'border-[#C81E1E] bg-[#FEF2F2] ring-2 ring-[#C81E1E]/20'
                      : 'border-[#E6DFD5] bg-white'
                  }`}
                >
                  <Store className="w-5 h-5 text-[#C81E1E] mb-1" />
                  <p className="font-display font-bold text-sm">Recojo en local</p>
                  <p className="text-[11px] text-[#6E6057]">Sin costo adicional</p>
                </button>
                <button
                  type="button"
                  onClick={() => setModalidad('DELIVERY')}
                  className={`touch-target p-3.5 rounded-2xl border text-left transition ${
                    modalidad === 'DELIVERY'
                      ? 'border-[#C81E1E] bg-[#FEF2F2] ring-2 ring-[#C81E1E]/20'
                      : 'border-[#E6DFD5] bg-white'
                  }`}
                >
                  <Bike className="w-5 h-5 text-[#C81E1E] mb-1" />
                  <p className="font-display font-bold text-sm">Delivery (Aló Tito)</p>
                  <p className="text-[11px] text-[#6E6057]">
                    Envío pagado directo al repartidor (~{formatMoney(info?.settings?.deliveryFee ?? 5)})
                  </p>
                </button>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-[#E6DFD5] p-5 space-y-4">
              <h2 className="font-display font-bold text-base text-[#1C1613]">
                2. Tus datos de contacto
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#1C1613] block mb-1">
                    Nombre completo *
                  </label>
                  <input
                    required
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder="Ej: Ana Torres"
                    className="input-warm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#1C1613] block mb-1">
                    Celular (9 dígitos) *
                  </label>
                  <input
                    required
                    type="tel"
                    maxLength={9}
                    value={celular}
                    onChange={(e) => setCelular(e.target.value.replace(/\D/g, ''))}
                    placeholder="987654321"
                    className="input-warm tabular-nums"
                  />
                </div>
              </div>

              {modalidad === 'DELIVERY' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-[#1C1613] block mb-1">
                      Dirección exacta *
                    </label>
                    <input
                      required
                      value={direccion}
                      onChange={(e) => setDireccion(e.target.value)}
                      placeholder="Av. / Calle / N.°"
                      className="input-warm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#1C1613] block mb-1">
                      Referencia *
                    </label>
                    <input
                      required
                      value={referencia}
                      onChange={(e) => setReferencia(e.target.value)}
                      placeholder="Frente al parque, portón..."
                      className="input-warm"
                    />
                  </div>
                </div>
              )}

              <label className="flex items-center gap-2 text-xs font-semibold text-[#6E6057] cursor-pointer">
                <input
                  type="checkbox"
                  checked={recordar}
                  onChange={(e) => setRecordar(e.target.checked)}
                  className="rounded border-[#E6DFD5] text-[#C81E1E]"
                />
                Recordar mis datos en este navegador para futuros pedidos
              </label>

              <p className="text-[11px] text-[#6E6057] bg-[#FAF7F2] px-3 py-2 rounded-xl border border-[#E6DFD5]">
                Tus datos se usan únicamente para gestionar y entregar tu pedido conforme a la Ley N.° 29733 de Protección de Datos Personales.
              </p>
            </div>

            <div className="bg-white rounded-3xl border border-[#E6DFD5] p-5 space-y-4">
              <h2 className="font-display font-bold text-base text-[#1C1613]">
                3. Forma y momento de pago
              </h2>

              {modalidad === 'DELIVERY' ? (
                <div className="rounded-2xl bg-[#F5E8F8] border border-[#742384]/25 p-4 text-xs text-[#742384] font-semibold">
                  Para pedidos por Delivery el pago es únicamente <strong>Yape anticipado</strong> antes de iniciar la preparación.
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setMomentoPago('AL_RECOGER')}
                      className={`touch-target px-3 py-2.5 rounded-xl border text-xs font-bold ${
                        momentoPago === 'AL_RECOGER'
                          ? 'border-[#C81E1E] bg-[#FEF2F2] text-[#C81E1E]'
                          : 'border-[#E6DFD5] bg-white'
                      }`}
                    >
                      Pagar al recoger
                    </button>
                    <button
                      type="button"
                      onClick={() => setMomentoPago('ANTICIPADO')}
                      className={`touch-target px-3 py-2.5 rounded-xl border text-xs font-bold ${
                        momentoPago === 'ANTICIPADO'
                          ? 'border-[#742384] bg-[#F5E8F8] text-[#742384]'
                          : 'border-[#E6DFD5] bg-white'
                      }`}
                    >
                      Yape anticipado
                    </button>
                  </div>

                  {momentoPago === 'AL_RECOGER' && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setMetodoPago('YAPE')}
                        className={`touch-target px-3 py-2 rounded-xl border text-xs font-bold ${
                          metodoPago === 'YAPE'
                            ? 'border-[#742384] bg-[#F5E8F8] text-[#742384]'
                            : 'border-[#E6DFD5]'
                        }`}
                      >
                        Yape
                      </button>
                      <button
                        type="button"
                        onClick={() => setMetodoPago('EFECTIVO')}
                        className={`touch-target px-3 py-2 rounded-xl border text-xs font-bold ${
                          metodoPago === 'EFECTIVO'
                            ? 'border-[#15803D] bg-[#DCFCE7] text-[#15803D]'
                            : 'border-[#E6DFD5]'
                        }`}
                      >
                        Efectivo
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-3xl border border-[#E6DFD5] p-5 space-y-4 lg:sticky lg:top-24">
            <h2 className="font-display font-bold text-base text-[#1C1613]">
              Resumen del pedido
            </h2>
            <div className="space-y-2.5 max-h-72 overflow-y-auto warm-scroll">
              {items.map((i) => (
                <div
                  key={i.key}
                  className="flex items-start justify-between gap-2 text-xs border-b border-[#E6DFD5] pb-2"
                >
                  <div>
                    <p className="font-bold text-[#1C1613]">
                      {i.cantidad}x {i.productNombre} ({i.presentationNombre})
                    </p>
                    {i.adicionales.length > 0 && (
                      <p className="text-[#15803D]">
                        + {i.adicionales.map((a) => a.nombre).join(', ')}
                      </p>
                    )}
                    {i.ingredientesRemovidos.length > 0 && (
                      <p className="text-[#B45309]">
                        Sin: {i.ingredientesRemovidos.join(', ')}
                      </p>
                    )}
                  </div>
                  <span className="font-bold tabular-nums shrink-0">
                    {formatMoney(computeItemUnitPrice(i) * i.cantidad)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-2 space-y-1">
              <div className="flex items-center justify-between text-base font-display font-extrabold text-[#1C1613]">
                <span>Total a pagar</span>
                <span className="text-[#C81E1E] tabular-nums">
                  {formatMoney(subtotal)}
                </span>
              </div>
              {modalidad === 'DELIVERY' && (
                <p className="text-[11px] text-[#6E6057]">
                  El costo del delivery se abona directamente al repartidor al recibir el pedido.
                </p>
              )}
            </div>

            {error && (
              <div className="rounded-xl bg-[#FEE2E2] text-[#B91C1C] px-3 py-2.5 text-xs font-semibold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || info?.abiertoAhora === false}
              className="w-full touch-target rounded-2xl btn-julita text-sm flex items-center justify-center gap-2 shadow-md"
            >
              <CheckCircle2 className="w-4 h-4" />
              {submitting ? 'Enviando pedido...' : 'Confirmar y Enviar Pedido'}
            </button>
          </div>
        </form>
      </div>
    </PublicLayout>
  );
}
