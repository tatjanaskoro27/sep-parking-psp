import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../auth/useAuth';

// Zajednički okvir za sve stranice posle prijave: gornja traka + meni
export function Layout() {
  const { role, logout } = useAuth();

  return (
    <div className="page">
      <header className="topbar">
        <h1>PSP Dashboard</h1>
        <nav>
          {role === 'SUPER_ADMIN' && <NavLink to="/clients">Klijenti</NavLink>}
          <NavLink to="/payment-methods">Načini plaćanja</NavLink>
          <button className="secondary" onClick={logout}>
            Odjava
          </button>
        </nav>
      </header>

      {/* Ovde se prikazuje trenutna stranica */}
      <Outlet />
    </div>
  );
}