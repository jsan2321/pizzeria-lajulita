import React, { useEffect, useState } from 'react';
import { Clock, Copy, ExternalLink, QrCode, Save } from 'lucide-react';
import { catalogApi } from '../../api/endpoints';
import { ApiError } from '../../api/httpClient';
import { StaffShell } from '../../components/StaffShell';
import { useToast } from '../../components/ui/ToastProvider';
import { useBusiness } from '../../context/BusinessContext';
import { BusinessSchedule, BusinessSettings, ModoApertura } from '../../types/domain';
import { DAY_NAMES } from '../../utils/format';

export default function AdminNegocioPage() {
  const { info, refreshBusiness } = useBusiness();
  const { toast } = useToast();

  const [settings, setSettings] = useState<Partial<BusinessSettings>>({});
  const [schedules, setSchedules] = useState<BusinessSchedule[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (info?.settings) setSettings(info.settings);
    if (info?.schedules) setSchedules(info.schedules);
  }, [info]);

  const modoActual: ModoApertura = settings.modoApertura ?? 'SEGUN_HORARIO';

  const applyMondayToAll = () => {
    const mon = schedules.find((s) => s.diaSemana === 1) ?? schedules[0];
    if (!mon) return;
    setSchedules((prev) =>
      prev.map((s) => ({
        ...s,
        abierto: mon.abierto,
        horaInicio: mon.horaInicio,
        horaFin: mon.horaFin,
      })),
    );
    toast('Horario del lunes copiado a toda la semana', 'info');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await catalogApi.updateBusiness({
        settings: {
          nombreComercial: settings.nombreComercial ?? undefined,
          direccion: settings.direccion ?? undefined,
          telefono: settings.telefono ?? undefined,
          whatsappNumero: settings.whatsappNumero ?? undefined,
          correo: settings.correo ?? undefined,
          googleMapsUrl: settings.googleMapsUrl ?? undefined,
          redesSociales: settings.redesSociales ?? undefined,
          modoApertura: modoActual,
          yapeNumero: settings.yapeNumero ?? undefined,
          yapeTitular: settings.yapeTitular ?? undefined,
          deliveryFee: Number(settings.deliveryFee ?? 5),
          tiempoEstimadoMin: Number(settings.tiempoEstimadoMin ?? 35),
        },
        schedules: schedules.map((s) => ({
          diaSemana: Number(s.diaSemana),
          abierto: Boolean(s.abierto),
          horaInicio: s.horaInicio,
          horaFin: s.horaFin,
        })),
      });
      await refreshBusiness();
      toast('Configuración comercial y horarios guardados', 'success');
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : 'Error guardando configuración.',
        'error',
      );
    } finally {
      setSaving(false);
    }
  };

  const redes = settings.redesSociales ?? {};

  return (
    <StaffShell title="Administración — Negocio y Horarios">
      <form onSubmit={handleSave} className="space-y-6 max-w-5xl">
        {/* MODO DE APERTURA */}
        <div className="surface-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-extrabold text-base text-[#1C1613]">
                Control de Apertura en Tiempo Real
              </h2>
              <p className="text-xs text-[#6E6057]">
                Define si la tienda web acepta pedidos automáticamente o bajo control manual.
              </p>
            </div>
            <span
              className={`badge-status ${
                info?.abiertoAhora
                  ? 'bg-[#DCFCE7] text-[#15803D]'
                  : 'bg-[#FEE2E2] text-[#B91C1C]'
              }`}
            >
              Estado actual: {info?.abiertoAhora ? 'ABIERTO AHORA' : 'CERRADO AHORA'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {(
              [
                {
                  key: 'SEGUN_HORARIO',
                  title: 'Automático según horario',
                  desc: 'Respeta los días y horas configurados debajo.',
                },
                {
                  key: 'ABIERTO',
                  title: 'Forzar Abierto',
                  desc: 'Permite pedidos web inmediatamente sin restricción horaria.',
                },
                {
                  key: 'CERRADO',
                  title: 'Cerrar Temporalmente',
                  desc: 'Pausa recepción de pedidos web por contingencia o feriado.',
                },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setSettings((s) => ({ ...s, modoApertura: opt.key }))}
                className={`p-4 rounded-2xl border text-left transition ${
                  modoActual === opt.key
                    ? 'border-[#C81E1E] bg-[#FEF2F2] ring-2 ring-[#C81E1E]/20'
                    : 'border-[var(--julita-border)] bg-[#FAF7F2] hover:bg-white'
                }`}
              >
                <p className="font-display font-extrabold text-sm text-[#1C1613]">
                  {opt.title}
                </p>
                <p className="text-[11px] text-[#6E6057] mt-1">{opt.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* DATOS COMERCIALES Y REDES */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 surface-card p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
            <div className="sm:col-span-2">
              <h2 className="font-display font-extrabold text-base text-[#1C1613] mb-1">
                Datos del Local y Redes Sociales
              </h2>
            </div>

            <div>
              <label className="font-bold block mb-1">Nombre comercial</label>
              <input
                value={settings.nombreComercial ?? ''}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, nombreComercial: e.target.value }))
                }
                className="input-warm"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">Dirección física</label>
              <input
                value={settings.direccion ?? ''}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, direccion: e.target.value }))
                }
                className="input-warm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="font-bold block mb-1">URL Google Maps</label>
              <div className="flex gap-2">
                <input
                  value={settings.googleMapsUrl ?? ''}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, googleMapsUrl: e.target.value }))
                  }
                  placeholder="https://maps.google.com/?q=..."
                  className="input-warm flex-1"
                />
                {settings.googleMapsUrl && (
                  <a
                    href={settings.googleMapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="touch-target px-3 rounded-xl bg-[#FAF7F2] border border-[var(--julita-border)] font-bold inline-flex items-center gap-1 shrink-0"
                  >
                    Probar <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>

            <div>
              <label className="font-bold block mb-1">Teléfono visible</label>
              <input
                value={settings.telefono ?? ''}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, telefono: e.target.value }))
                }
                className="input-warm tabular-nums"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">WhatsApp oficial (519...)</label>
              <input
                value={settings.whatsappNumero ?? ''}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, whatsappNumero: e.target.value }))
                }
                className="input-warm tabular-nums"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">Correo electrónico</label>
              <input
                type="email"
                value={settings.correo ?? ''}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, correo: e.target.value }))
                }
                className="input-warm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="font-bold block mb-1">Delivery ref. (S/)</label>
                <input
                  type="number"
                  step="0.50"
                  value={settings.deliveryFee ?? 5}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, deliveryFee: Number(e.target.value) }))
                  }
                  className="input-warm tabular-nums"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Tiempo est. (min)</label>
                <input
                  type="number"
                  value={settings.tiempoEstimadoMin ?? 35}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      tiempoEstimadoMin: Number(e.target.value),
                    }))
                  }
                  className="input-warm tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="font-bold block mb-1">Instagram URL</label>
              <input
                value={redes.instagram ?? ''}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    redesSociales: { ...redes, instagram: e.target.value },
                  }))
                }
                className="input-warm"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">Facebook URL</label>
              <input
                value={redes.facebook ?? ''}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    redesSociales: { ...redes, facebook: e.target.value },
                  }))
                }
                className="input-warm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="font-bold block mb-1">TikTok URL</label>
              <input
                value={redes.tiktok ?? ''}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    redesSociales: { ...redes, tiktok: e.target.value },
                  }))
                }
                className="input-warm"
              />
            </div>
          </div>

          {/* PREVIEW YAPE */}
          <div className="lg:col-span-4 surface-card p-5 space-y-4 text-xs border-[#742384]/25">
            <div className="flex items-center gap-2 text-[#742384]">
              <QrCode className="w-5 h-5" />
              <h2 className="font-display font-extrabold text-base text-[#1C1613]">
                Cobros vía Yape
              </h2>
            </div>

            <div>
              <label className="font-bold block mb-1">Número Yape</label>
              <input
                value={settings.yapeNumero ?? ''}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, yapeNumero: e.target.value }))
                }
                className="input-warm tabular-nums"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">Titular Yape</label>
              <input
                value={settings.yapeTitular ?? ''}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, yapeTitular: e.target.value }))
                }
                className="input-warm"
              />
            </div>

            <div className="rounded-2xl bg-[#FAF7F2] border border-[var(--julita-border)] p-4 text-center space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#742384]">
                Vista previa cliente
              </p>
              <img
                src={
                  settings.yapeQrUrl
                    ? settings.yapeQrUrl.startsWith('http') || settings.yapeQrUrl.startsWith('/')
                      ? settings.yapeQrUrl
                      : `/${settings.yapeQrUrl}`
                    : '/assets/yape-qr-julita.png'
                }
                alt="Vista previa QR Yape"
                className="w-32 h-32 mx-auto object-contain rounded-xl bg-white p-2 border border-[var(--julita-border)]"
              />
              <p className="font-display font-extrabold text-lg text-[#742384] tabular-nums">
                {settings.yapeNumero || '950 167 906'}
              </p>
              <p className="text-[11px] text-[#6E6057] font-semibold">
                {settings.yapeTitular || 'Pizzería La Julita'}
              </p>
            </div>
          </div>
        </div>

        {/* HORARIOS SEMANALES */}
        <div className="surface-card p-5 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#C81E1E]" />
              <h2 className="font-display font-extrabold text-base text-[#1C1613]">
                Horarios Semanales (Lunes a Domingo)
              </h2>
            </div>
            <button
              type="button"
              onClick={applyMondayToAll}
              className="px-3 py-1.5 rounded-xl bg-[#FAF7F2] border border-[var(--julita-border)] font-bold inline-flex items-center gap-1.5 hover:bg-[#F3ECE2]"
            >
              <Copy className="w-3.5 h-3.5" /> Aplicar lunes a todos los días
            </button>
          </div>

          <div className="space-y-2">
            {schedules.map((sc, idx) => (
              <div
                key={sc.diaSemana}
                className="grid grid-cols-2 sm:grid-cols-4 gap-2 items-center p-2.5 rounded-xl bg-[#FAF7F2] border border-[var(--julita-border)]"
              >
                <span className="font-bold text-[#1C1613]">
                  {DAY_NAMES[sc.diaSemana]}
                </span>
                <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sc.abierto}
                    onChange={(e) => {
                      const copy = [...schedules];
                      copy[idx] = { ...sc, abierto: e.target.checked };
                      setSchedules(copy);
                    }}
                  />
                  Abierto
                </label>
                <input
                  type="time"
                  disabled={!sc.abierto}
                  value={sc.horaInicio}
                  onChange={(e) => {
                    const copy = [...schedules];
                    copy[idx] = { ...sc, horaInicio: e.target.value };
                    setSchedules(copy);
                  }}
                  className="input-warm py-1.5 disabled:opacity-45"
                />
                <input
                  type="time"
                  disabled={!sc.abierto}
                  value={sc.horaFin}
                  onChange={(e) => {
                    const copy = [...schedules];
                    copy[idx] = { ...sc, horaFin: e.target.value };
                    setSchedules(copy);
                  }}
                  className="input-warm py-1.5 disabled:opacity-45"
                />
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="touch-target px-6 rounded-2xl btn-julita text-sm inline-flex items-center gap-2 shadow-md"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Guardando...' : 'Guardar Configuración'}
        </button>
      </form>
    </StaffShell>
  );
}
