import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Eye, EyeOff, Lock, LogIn } from 'lucide-react';
import { ApiError } from '../../api/httpClient';
import { useAuth } from '../../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const user = await login(username.trim(), password);
      if (user.mustChangePassword) {
        navigate('/personal/cambiar-clave', { replace: true });
        return;
      }
      const dest =
        user.rol === 'COCINA'
          ? '/cocina'
          : user.rol === 'CAJERO'
            ? '/caja'
            : '/admin';
      navigate(dest, { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.statusCode === 423) {
        setError(
          'Cuenta bloqueada temporalmente por varios intentos fallidos. Espera 15 minutos o contacta al Administrador.',
        );
      } else {
        setError(
          err instanceof ApiError
            ? err.message
            : 'No se pudo iniciar sesión. Verifica tus credenciales.',
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen wood-oven-hero flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-[var(--julita-border)] p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6E6057] hover:text-[#C81E1E]"
          >
            <ArrowLeft className="w-4 h-4" /> Volver a la tienda
          </Link>
          <span className="logo-badge h-11 w-16">
            <img src="/assets/logo-julita.jpg" alt="La Julita" className="max-h-full" />
          </span>
        </div>

        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#B84A27]">
            <Lock className="w-3.5 h-3.5" /> Acceso Interno
          </span>
          <h1 className="font-display font-extrabold text-2xl text-[#1C1613] mt-1">
            Portal del Personal
          </h1>
          <p className="text-xs text-[#6E6057] mt-1">
            Ingresa con tu cuenta nominal de Caja, Cocina o Administración.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-bold block mb-1 text-[#1C1613]">
              Usuario
            </label>
            <input
              required
              autoFocus
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Ej: mcastro"
              className="input-warm"
            />
          </div>

          <div>
            <label className="text-xs font-bold block mb-1 text-[#1C1613]">
              Contraseña
            </label>
            <div className="relative">
              <input
                required
                autoComplete="current-password"
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input-warm pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#6E6057] hover:text-[#1C1613]"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-[#FEE2E2] text-[#B91C1C] px-3.5 py-2.5 text-xs font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full touch-target rounded-2xl btn-julita text-sm inline-flex items-center justify-center gap-2 shadow-md"
          >
            <LogIn className="w-4 h-4" />
            {loading ? 'Ingresando...' : 'Iniciar sesión'}
          </button>
        </form>
      </div>
    </div>
  );
}
