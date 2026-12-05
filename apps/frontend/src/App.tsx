import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AlertsProvider } from './context/AlertsContext';
import { AuthProvider } from './context/AuthContext';
import { BusinessProvider } from './context/BusinessContext';
import { CartProvider } from './context/CartContext';
import { ToastProvider } from './components/ui/ToastProvider';

import InicioPage from './pages/public/InicioPage';
import CatalogoPage from './pages/public/CatalogoPage';
import CheckoutPage from './pages/public/CheckoutPage';
import ConfirmacionPage from './pages/public/ConfirmacionPage';
import SeguimientoPage from './pages/public/SeguimientoPage';
import LoginPage from './pages/auth/LoginPage';

// Lazy loading por rol para no cargar código administrativo en el canal público
const CambiarClavePage = lazy(() => import('./pages/auth/CambiarClavePage'));
const CajaBandejaPage = lazy(() => import('./pages/cashier/CajaBandejaPage'));
const CajaPedidoPage = lazy(() => import('./pages/cashier/CajaPedidoPage'));
const HistorialPedidosPage = lazy(
  () => import('./pages/cashier/HistorialPedidosPage'),
);
const CocinaColaPage = lazy(() => import('./pages/kitchen/CocinaColaPage'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const AdminCatalogoPage = lazy(() => import('./pages/admin/AdminCatalogoPage'));
const AdminPersonalPage = lazy(() => import('./pages/admin/AdminPersonalPage'));
const AdminNegocioPage = lazy(() => import('./pages/admin/AdminNegocioPage'));

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAF7F2] text-sm font-semibold text-[#6E6057]">
      Cargando módulo...
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <BusinessProvider>
            <CartProvider>
              <AlertsProvider>
                <Suspense fallback={<PageLoader />}>
                <Routes>
                  {/* Bloque Público */}
                  <Route path="/" element={<InicioPage />} />
                  <Route path="/catalogo" element={<CatalogoPage />} />
                  <Route path="/checkout" element={<CheckoutPage />} />
                  <Route path="/confirmacion/:codigo" element={<ConfirmacionPage />} />
                  <Route path="/seguimiento" element={<SeguimientoPage />} />

                  {/* Auth */}
                  <Route path="/personal/login" element={<LoginPage />} />
                  <Route
                    path="/personal/cambiar-clave"
                    element={
                      <ProtectedRoute allowMustChangePassword>
                        <CambiarClavePage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Bloque Operativo */}
                  <Route
                    path="/caja"
                    element={
                      <ProtectedRoute roles={['CAJERO', 'ADMIN']}>
                        <CajaBandejaPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/caja/pedido"
                    element={
                      <ProtectedRoute roles={['CAJERO', 'ADMIN']}>
                        <CajaPedidoPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/caja/pedido/:id"
                    element={
                      <ProtectedRoute roles={['CAJERO', 'ADMIN']}>
                        <CajaPedidoPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/historial"
                    element={
                      <ProtectedRoute roles={['CAJERO', 'ADMIN']}>
                        <HistorialPedidosPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/cocina"
                    element={
                      <ProtectedRoute roles={['COCINA', 'ADMIN']}>
                        <CocinaColaPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Bloque Admin */}
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute roles={['ADMIN']}>
                        <AdminDashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/catalogo"
                    element={
                      <ProtectedRoute roles={['ADMIN']}>
                        <AdminCatalogoPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/personal"
                    element={
                      <ProtectedRoute roles={['ADMIN']}>
                        <AdminPersonalPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/negocio"
                    element={
                      <ProtectedRoute roles={['ADMIN']}>
                        <AdminNegocioPage />
                      </ProtectedRoute>
                    }
                  />

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </AlertsProvider>
          </CartProvider>
        </BusinessProvider>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
