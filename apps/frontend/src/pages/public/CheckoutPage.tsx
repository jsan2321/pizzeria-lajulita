import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Bike,
  CheckCircle2,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { ordersApi } from '../../api/endpoints';
import { ApiError } from '../../api/httpClient';
import { PublicLayout } from '../../components/PublicLayout';
import { useBusiness } from '../../context/BusinessContext';
import { computeItemUnitPrice, useCart } from '../../context/CartContext';
import { MetodoPago, ModalidadAtencion, MomentoPago } from '../../types/domain';
import { formatMoney } from '../../utils/format';

const SAVED_CONTACT_KEY = 'julita_saved_contact_v1';
const LAST_ORDER_KEY = 'julita_last_order_v1';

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
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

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

  const validateFields = () => {
    const errs: Record<string, string> = {};
    if (nombre.trim().length < 2) {
      errs.nombre = 'Ingresa tu nombre completo.';
    }
    if (!/^9\d{8}$/.test(celular.trim())) {
      errs.celular = 'Ingresa 9 dígitos iniciando con 9 (ej. 987654321).';
    }
    if (modalidad === 'DELIVERY') {
      if (direccion.trim().length < 5) {
        errs.direccion = 'Indica la dirección exacta de entrega.';
      }
      if (referencia.trim().length < 3) {
        errs.referencia = 'Agrega una referencia visible para el repartidor.';
      }
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!items.length) {
      setError('Tu carrito está vacío.');
      return;
    }

    if (!validateFields()) {
      setError('Revisa los campos resaltados antes de confirmar.');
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

      try {
        sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify(created));
      } catch {
        // ignore storage errors
      }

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
        <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
          <h1 className="font-display font-extrabold text-2xl text-[#1C1613]">
            No tienes productos en tu pedido
          </h1>
          <p className="text-sm text-[#6E6057]">
            Explora nuestras pizzas artesanales a la leña y agrega tus favoritas para continuar.
          </p>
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

        <div className="mb-6">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#B84A27]">
            Paso final • Horno de leña
          </span>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#1C1613]">
            Finalizar Pedido
          </h1>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
        >
          <div className="lg:col-span-7 space-y-5">
            {/* 1. MODALIDAD */}
            <div className="surface-card p-5 space-y-4">
              <h2 className="font-display font-extrabold text-base text-[#1C1613]">
                1. Modalidad de entrega
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setModalidad('RECOJO')}
                  className={`touch-target p-4 rounded-2xl border text-left transition ${
                    modalidad === 'RECOJO'
                      ? 'border-[#C81E1E] bg-[#FEF2F2] ring-2 ring-[#C81E1E]/20'
                      : 'border-[var(--julita-border)] bg-[#FAF7F2] hover:bg-white'
                  }`}
                >
                  <Store className="w-5 h-5 text-[#C81E1E] mb-1.5" />
                  <p className="font-display font-extrabold text-sm text-[#1C1613]">
                    Recojo en local
                  </p>
                  <p className="text-[11px] text-[#6E6057] mt-0.5">
                    Sin costo adicional · Artemio Molina 110
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setModalidad('DELIVERY')}
                  className={`touch-target p-4 rounded-2xl border text-left transition ${
                    modalidad === 'DELIVERY'
                      ? 'border-[#C81E1E] bg-[#FEF2F2] ring-2 ring-[#C81E1E]/20'
                      : 'border-[var(--julita-border)] bg-[#FAF7F2] hover:bg-white'
                  }`}
                >
                  <Bike className="w-5 h-5 text-[#C81E1E] mb-1.5" />
                  <p className="font-display font-extrabold text-sm text-[#1C1613]">
                    Delivery (Aló Tito)
                  </p>
                  <p className="text-[11px] text-[#6E6057] mt-0.5">
                    Envío directo al repartidor (~{formatMoney(info?.settings?.deliveryFee ?? 5)})
                  </p>
                </button>
              </div>
            </div>

            {/* 2. DATOS DE CONTACTO */}
            <div className="surface-card p-5 space-y-4">
              <h2 className="font-display font-extrabold text-base text-[#1C1613]">
                2. Tus datos de contacto
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="text-xs font-bold text-[#1C1613] block mb-1">
                    Nombre completo *
                  </label>
                  <input
                    required
                    value={nombre}
                    onChange={(e) => {
                      setNombre(e.target.value);
                      if (fieldErrors.nombre) {
                        setFieldErrors((prev) => ({ ...prev, nombre: '' }));
                      }
                    }}
                    placeholder="Ej: Ana Torres"
                    className={`input-warm ${fieldErrors.nombre ? 'border-[#B91C1C]' : ''}`}
                  />
                  {fieldErrors.nombre && (
                    <p className="text-[11px] text-[#B91C1C] font-semibold mt-1">
                      {fieldErrors.nombre}
                    </p>
                  )}
                </div>
                <div>
                  <label className="text-xs font-bold text-[#1C1613] block mb-1">
                    Celular (9 dígitos) *
                  </label>
                  <input
                    required
                    type="tel"
                    inputMode="numeric"
                    maxLength={9}
                    value={celular}
                    onChange={(e) => {
                      setCelular(e.target.value.replace(/\D/g, ''));
                      if (fieldErrors.celular) {
                        setFieldErrors((prev) => ({ ...prev, celular: '' }));
                      }
                    }}
                    placeholder="987654321"
                    className={`input-warm tabular-nums ${fieldErrors.celular ? 'border-[#B91C1C]' : ''}`}
                  />
                  {fieldErrors.celular && (
                    <p className="text-[11px] text-[#B91C1C] font-semibold mt-1">
                      {fieldErrors.celular}
                    </p>
                  )}
                </div>
              </div>

              {modalidad === 'DELIVERY' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-xs font-bold text-[#1C1613] block mb-1">
                      Dirección exacta *
                    </label>
                    <input
                      required
                      value={direccion}
                      onChange={(e) => {
                        setDireccion(e.target.value);
                        if (fieldErrors.direccion) {
                          setFieldErrors((prev) => ({ ...prev, direccion: '' }));
                        }
                      }}
                      placeholder="Av. / Calle / N.°"
                      className={`input-warm ${fieldErrors.direccion ? 'border-[#B91C1C]' : ''}`}
                    />
                    {fieldErrors.direccion && (
                      <p className="text-[11px] text-[#B91C1C] font-semibold mt-1">
                        {fieldErrors.direccion}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#1C1613] block mb-1">
                      Referencia *
                    </label>
                    <input
                      required
                      value={referencia}
                      onChange={(e) => {
                        setReferencia(e.target.value);
                        if (fieldErrors.referencia) {
                          setFieldErrors((prev) => ({ ...prev, referencia: '' }));
                        }
                      }}
                      placeholder="Frente al parque, portón..."
                      className={`input-warm ${fieldErrors.referencia ? 'border-[#B91C1C]' : ''}`}
                    />
                    {fieldErrors.referencia && (
                      <p className="text-[11px] text-[#B91C1C] font-semibold mt-1">
                        {fieldErrors.referencia}
                      </p>
                    )}
                  </div>
                </div>
              )}

              <label className="flex items-center gap-2.5 text-xs font-semibold text-[#6E6057] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={recordar}
                  onChange={(e) => setRecordar(e.target.checked)}
                  className="w-4 h-4 rounded border-[var(--julita-border)] text-[#C81E1E]"
                />
                Recordar mis datos en este navegador para futuros pedidos
              </label>

              <div className="text-[11px] text-[#6E6057] bg-[#FAF7F2] px-3.5 py-2.5 rounded-xl border border-[var(--julita-border)] flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-[#B84A27] shrink-0 mt-0.5" />
                <span>
                  Tus datos se usan únicamente para gestionar y entregar tu pedido conforme a la{' '}
                  <strong className="text-[#1C1613]">Ley N.° 29733</strong> de Protección de Datos Personales.
                </span>
              </div>
            </div>

            {/* 3. PAGO */}
            <div className="surface-card p-5 space-y-4">
              <h2 className="font-display font-extrabold text-base text-[#1C1613]">
                3. Forma y momento de pago
              </h2>

              {modalidad === 'DELIVERY' ? (
                <div className="rounded-2xl bg-[#F5E8F8] border border-[#742384]/25 p-4 text-xs text-[#742384] font-semibold">
                  Para pedidos por Delivery el pago de tus productos es únicamente{' '}
                  <strong>Yape anticipado</strong> antes de iniciar la preparación en cocina.
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setMomentoPago('AL_RECOGER')}
                      className={`touch-target px-3 py-2.5 rounded-xl border text-xs font-bold transition ${
                        momentoPago === 'AL_RECOGER'
                          ? 'border-[#C81E1E] bg-[#FEF2F2] text-[#C81E1E]'
                          : 'border-[var(--julita-border)] bg-[#FAF7F2]'
                      }`}
                    >
                      Pagar al recoger
                    </button>
                    <button
                      type="button"
                      onClick={() => setMomentoPago('ANTICIPADO')}
                      className={`touch-target px-3 py-2.5 rounded-xl border text-xs font-bold transition ${
                        momentoPago === 'ANTICIPADO'
                          ? 'border-[#742384] bg-[#F5E8F8] text-[#742384]'
                          : 'border-[var(--julita-border)] bg-[#FAF7F2]'
                      }`}
                    >
                      Yape anticipado
                    </button>
                  </div>

                  {momentoPago === 'AL_RECOGER' && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setMetodoPago('YAPE')}
                        className={`touch-target px-3 py-2.5 rounded-xl border text-xs font-bold transition ${
                          metodoPago === 'YAPE'
                            ? 'border-[#742384] bg-[#F5E8F8] text-[#742384]'
                            : 'border-[var(--julita-border)] bg-white'
                        }`}
                      >
                        Yape en local
                      </button>
                      <button
                        type="button"
                        onClick={() => setMetodoPago('EFECTIVO')}
                        className={`touch-target px-3 py-2.5 rounded-xl border text-xs font-bold transition ${
                          metodoPago === 'EFECTIVO'
                            ? 'border-[#15803D] bg-[#DCFCE7] text-[#15803D]'
                            : 'border-[var(--julita-border)] bg-white'
                        }`}
                      >
                        Efectivo en local
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* RESUMEN */}
          <div className="lg:col-span-5 surface-card p-5 space-y-4 lg:sticky lg:top-24">
            <h2 className="font-display font-extrabold text-base text-[#1C1613]">
              Resumen del pedido
            </h2>
            <div className="space-y-2.5 max-h-72 overflow-y-auto warm-scroll pr-1">
              {items.map((i) => (
                <div
                  key={i.key}
                  className="flex items-start justify-between gap-2 text-xs border-b border-[var(--julita-border)] pb-2.5"
                >
                  <div>
                    <p className="font-bold text-[#1C1613]">
                      {i.cantidad}x {i.productNombre} ({i.presentationNombre})
                    </p>
                    {i.adicionales.length > 0 && (
                      <p className="text-[#15803D] mt-0.5">
                        + {i.adicionales.map((a) => a.nombre).join(', ')}
                      </p>
                    )}
                    {i.ingredientesRemovidos.length > 0 && (
                      <p className="text-[#B45309] mt-0.5">
                        Sin: {i.ingredientesRemovidos.join(', ')}
                      </p>
                    )}
                    {i.observaciones && (
                      <p className="text-[#6E6057] italic mt-0.5">“{i.observaciones}”</p>
                    )}
                  </div>
                  <span className="font-bold tabular-nums shrink-0 text-[#1C1613]">
                    {formatMoney(computeItemUnitPrice(i) * i.cantidad)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-1 space-y-1.5">
              <div className="flex items-center justify-between text-base font-display font-extrabold text-[#1C1613]">
                <span>Total a pagar</span>
                <span className="text-[#C81E1E] text-xl tabular-nums">
                  {formatMoney(subtotal)}
                </span>
              </div>
              {modalidad === 'DELIVERY' && (
                <p className="text-[11px] text-[#6E6057]">
                  El envío (Aló Tito) se paga aparte en efectivo o Yape directo al repartidor al recibir.
                </p>
              )}
            </div>

            {error && (
              <div className="rounded-xl bg-[#FEE2E2] text-[#B91C1C] px-3.5 py-2.5 text-xs font-semibold flex items-start gap-2">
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
