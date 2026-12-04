import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { catalogApi } from '../../api/endpoints';
import { ApiError } from '../../api/httpClient';
import { StaffShell } from '../../components/StaffShell';
import { useBusiness } from '../../context/BusinessContext';
import { BusinessSchedule, BusinessSettings } from '../../types/domain';
import { DAY_NAMES } from '../../utils/format';

export default function AdminNegocioPage() {
  const { info, refreshBusiness } = useBusiness();
  const [settings, setSettings] = useState<Partial<BusinessSettings>>({});
  const [schedules, setSchedules] = useState<BusinessSchedule[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (info?.settings) setSettings(info.settings);
    if (info?.schedules) setSchedules(info.schedules);
  }, [info]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      await catalogApi.updateBusiness({
        settings: {
          nombreComercial: settings.nombreComercial,
          direccion: settings.direccion,
          telefono: settings.telefono,
          whatsappNumero: settings.whatsappNumero,
          correo: settings.correo,
          yapeNumero: settings.yapeNumero,
          yapeTitular: settings.yapeTitular,
          deliveryFee: Number(settings.deliveryFee ?? 5),
          tiempoEstimadoMin: Number(settings.tiempoEstimadoMin ?? 35),
        },
        schedules,
      });
      await refreshBusiness();
      setMsg('Configuración comercial y horarios guardados.');
    } catch (err) {
      setMsg(err instanceof ApiError ? err.message : 'Error guardando configuración.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <StaffShell title="Administración — Negocio y Horarios">
      <form onSubmit={handleSave} className="space-y-5 max-w-4xl">
        {msg && (
          <div className="rounded-xl bg-[#1C1613] text-white px-4 py-2.5 text-xs font-semibold">
            {msg}
          </div>
        )}

        <div className="bg-white rounded-3xl border border-[#E6DFD5] p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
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
            <label className="font-bold block mb-1">Dirección</label>
            <input
              value={settings.direccion ?? ''}
              onChange={(e) =>
                setSettings((s) => ({ ...s, direccion: e.target.value }))
              }
              className="input-warm"
            />
          </div>
          <div>
            <label className="font-bold block mb-1">WhatsApp oficial</label>
            <input
              value={settings.whatsappNumero ?? ''}
              onChange={(e) =>
                setSettings((s) => ({ ...s, whatsappNumero: e.target.value }))
              }
              className="input-warm"
            />
          </div>
          <div>
            <label className="font-bold block mb-1">Número Yape</label>
            <input
              value={settings.yapeNumero ?? ''}
              onChange={(e) =>
                setSettings((s) => ({ ...s, yapeNumero: e.target.value }))
              }
              className="input-warm"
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
          <div>
            <label className="font-bold block mb-1">Tarifa ref. Delivery (S/)</label>
            <input
              type="number"
              step="0.50"
              value={settings.deliveryFee ?? 5}
              onChange={(e) =>
                setSettings((s) => ({ ...s, deliveryFee: Number(e.target.value) }))
              }
              className="input-warm"
            />
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-[#E6DFD5] p-5 space-y-2.5 text-xs">
          <h2 className="font-display font-bold text-sm">Horarios Semanales</h2>
          {schedules.map((sc, idx) => (
            <div
              key={sc.diaSemana}
              className="grid grid-cols-4 gap-2 items-center p-2 rounded-xl bg-[#FAF7F2]"
            >
              <span className="font-bold">{DAY_NAMES[sc.diaSemana]}</span>
              <label className="flex items-center gap-1.5">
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
                value={sc.horaInicio}
                onChange={(e) => {
                  const copy = [...schedules];
                  copy[idx] = { ...sc, horaInicio: e.target.value };
                  setSchedules(copy);
                }}
                className="input-warm py-1"
              />
              <input
                type="time"
                value={sc.horaFin}
                onChange={(e) => {
                  const copy = [...schedules];
                  copy[idx] = { ...sc, horaFin: e.target.value };
                  setSchedules(copy);
                }}
                className="input-warm py-1"
              />
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="touch-target px-6 rounded-2xl btn-julita text-sm inline-flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Guardando...' : 'Guardar Configuración'}
        </button>
      </form>
    </StaffShell>
  );
}
