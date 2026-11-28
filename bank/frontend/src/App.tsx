import { BrowserRouter, Route, Routes } from 'react-router';
import { PayPage } from './pages/PayPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* PAYMENT_URL koji banka vraća PSP-u */}
        <Route path="/pay/:token" element={<PayPage />} />
        <Route
          path="*"
          element={<main className="page">Banka – stranica ne postoji</main>}
        />
      </Routes>
    </BrowserRouter>
  );
}