import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AuthProvider } from './auth/AuthProvider';
import { ProtectedRoute } from './auth/ProtectedRoute';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { ParkPage } from './pages/ParkPage';
import { PaymentReturnPage } from './pages/PaymentReturnPage';
import { SessionsPage } from './pages/SessionsPage';
import { VehiclesPage } from './pages/VehiclesPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route path="/park" element={<ParkPage />} />
              <Route path="/vehicles" element={<VehiclesPage />} />
              <Route path="/sessions" element={<SessionsPage />} />
              {/* SUCCESS / FAILED / ERROR URL koje PSP koristi za povratak */}
              <Route path="/payment/:result" element={<PaymentReturnPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/park" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}