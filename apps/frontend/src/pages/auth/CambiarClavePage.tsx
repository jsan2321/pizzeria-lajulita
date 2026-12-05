import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
} from 'lucide-react';
import { authApi } from '../../api/endpoints';
import { ApiError } from '../../api/httpClient';
import { useToast } from '../../components/ui/ToastProvider';
import { useAuth } from '../../context/AuthContext';

export default function CambiarClavePage() {
  const { user, updateUser, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasMinLen = newPassword.length >= 8;
  const hasMatch = newPassword.length > 0 && newPassword === confirmPassword;
  const isDifferent =
    newPassword.length > 0 && currentPassword.length > 0 && newPassword !== currentPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!hasMinLen) {
      setError('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (!hasMatch) {
      setError('La confirmación no coincide con la nueva contraseña.');
      return;
    }

    setLoading(true);
    try {
      const updated = await authApi.changePassword(currentPassword, newPassword);
      updateUser(updated);
      toast('Contraseña actualizada correctamente', 'success');
      const dest =
        updated.rol === 'COCINA'
          ? '/cocina'
          : updated.rol === 'CAJERO'
            ? '/caja'
            : '/admin';
      navigate(dest, { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Error al actualizar contraseña.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-4">
      <div className="w-full max-w-md surface-card p-6 sm:p-8 space-y-5 shadow-lg">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#FEF2F2] text-[#C81E1E] flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display font-extrabold text-xl text-[#1C1613]">
                Cambiar Contraseña
              </h1>
              <p className="text-xs text-[#6E6057]">
                {user?.mustChangePassword
                  ? 'Primer ingreso: actualiza tu clave temporal.'
                  : `Cuenta: ${user?.nombre} (${user?.username})`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className="touch-target px-2.5 rounded-xl bg-[#FAF7F2] border border-[var(--julita-border)] text-[#6E6057] hover:text-[#1C1613] text-xs font-bold inline-flex items-center gap-1"
          >
            {showAll ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {showAll ? 'Ocultar' : 'Ver'}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="text-xs font-bold block mb-1 text-[#1C1613]">
              Contraseña actual
            </label>
            <input
              required
              type={showAll ? 'text' : 'password'}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="input-warm"
            />
          </div>
          <div>
            <label className="text-xs font-bold block mb-1 text-[#1C1613]">
              Nueva contraseña
            </label>
            <input
              required
              type={showAll ? 'text' : 'password'}
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="input-warm"
            />
          </div>
          <div>
            <label className="text-xs font-bold block mb-1 text-[#1C1613]">
              Confirmar nueva contraseña
            </label>
            <input
              required
              type={showAll ? 'text' : 'password'}
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="input-warm"
            />
          </div>

          <div className="rounded-2xl bg-[#FAF7F2] border border-[var(--julita-border)] p-3 space-y-1.5 text-[11px]">
            <p className={`flex items-center gap-1.5 font-semibold ${hasMinLen ? 'text-emerald-700' : 'text-[#6E6057]'}`}>
              <Check className="w-3.5 h-3.5" /> Mínimo 8 caracteres
            </p>
            <p className={`flex items-center gap-1.5 font-semibold ${hasMatch ? 'text-emerald-700' : 'text-[#6E6057]'}`}>
              <Check className="w-3.5 h-3.5" /> La confirmación coincide
            </p>
            <p className={`flex items-center gap-1.5 font-semibold ${isDifferent ? 'text-emerald-700' : 'text-[#6E6057]'}`}>
              <Check className="w-3.5 h-3.5" /> Distinta a tu contraseña actual
            </p>
          </div>

          {error && (
            <div className="rounded-xl bg-[#FEE2E2] text-[#B91C1C] px-3 py-2.5 text-xs font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex gap-2 pt-1">
            {!user?.mustChangePassword ? (
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="touch-target px-4 rounded-xl border border-[var(--julita-border)] text-xs font-bold"
              >
                Volver
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/personal/login');
                }}
                className="touch-target px-4 rounded-xl border border-[var(--julita-border)] text-xs font-bold"
              >
                Salir
              </button>
            )}
            <button
              type="submit"
              disabled={loading}
              className="flex-1 touch-target rounded-xl btn-julita text-sm inline-flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              {loading ? 'Guardando...' : 'Actualizar clave'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
