import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AdminRoute } from './auth/AdminRoute';
import { AuthProvider } from './auth/AuthProvider';
import { HomeRedirect } from './auth/HomeRedirect';
import { ProtectedRoute } from './auth/ProtectedRoute';
import { Layout } from './components/Layout';
import { CheckoutPage } from './pages/CheckoutPage';
import { ClientsPage } from './pages/ClientsPage';
import { LoginPage } from './pages/LoginPage';
import { PaymentMethodsPage } from './pages/PaymentMethodsPage';
import { ResultPage } from './pages/ResultPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          {/* Javno – kupac ne mora da bude prijavljen */}
          <Route path="/checkout/:token" element={<CheckoutPage />} />
          <Route path="/result/:paymentId" element={<ResultPage />} />

          {/* Sve ispod traži prijavu i ima zajednički meni (Layout) */}
          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route path="/" element={<HomeRedirect />} />
              <Route path="/payment-methods" element={<PaymentMethodsPage />} />

              {/* Samo SUPER_ADMIN */}
              <Route element={<AdminRoute />}>
                <Route path="/clients" element={<ClientsPage />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}