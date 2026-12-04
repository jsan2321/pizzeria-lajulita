import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, KeyRound } from 'lucide-react';
import { authApi } from '../../api/endpoints';
import { ApiError } from '../../api/httpClient';
import { useAuth } from '../../context/AuthContext';

export default function CambiarClavePage() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 8) {
      setError('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('La confirmación no coincide con la nueva contraseña.');
      return;
    }

    setLoading(true);
    try {
      const updated = await authApi.changePassword(currentPassword, newPassword);
      updateUser(updated);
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
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#E6DFD5] shadow-lg p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#FEF2F2] text-[#C81E1E] flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display font-extrabold text-xl text-[#1C1613]">
              Cambiar Contraseña
            </h1>
            <p className="text-xs text-[#6E6057]">
              {user?.mustChangePassword
                ? 'Primer ingreso: actualiza tu clave temporal para continuar.'
                : `Cuenta: ${user?.nombre} (${user?.username})`}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="text-xs font-bold block mb-1">Contraseña actual</label>
            <input
              required
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="input-warm"
            />
          </div>
          <div>
            <label className="text-xs font-bold block mb-1">
              Nueva contraseña (mín. 8 caracteres)
            </label>
            <input
              required
              type="password"
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="input-warm"
            />
          </div>
          <div>
            <label className="text-xs font-bold block mb-1">
              Confirmar nueva contraseña
            </label>
            <input
              required
              type="password"
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="input-warm"
            />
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
                className="touch-target px-4 rounded-xl border border-[#E6DFD5] text-xs font-bold"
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
                className="touch-target px-4 rounded-xl border border-[#E6DFD5] text-xs font-bold"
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
