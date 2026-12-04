import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { RolUsuario } from '../types/domain';

export function ProtectedRoute({
  children,
  roles,
  allowMustChangePassword = false,
}: {
  children: React.ReactNode;
  roles?: RolUsuario[];
  allowMustChangePassword?: boolean;
}) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF7F2] text-[#6E6057] font-semibold">
        Verificando sesión...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/personal/login" replace />;
  }

  if (user.mustChangePassword && !allowMustChangePassword) {
    return <Navigate to="/personal/cambiar-clave" replace />;
  }

  if (roles && !roles.includes(user.rol)) {
    const fallback =
      user.rol === 'COCINA'
        ? '/cocina'
        : user.rol === 'CAJERO'
          ? '/caja'
          : '/admin';
    return <Navigate to={fallback} replace />;
  }

  return <>{children}</>;
}
