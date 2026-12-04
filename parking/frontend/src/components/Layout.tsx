import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../auth/useAuth';

export function Layout() {
  const { logout } = useAuth();
  return (
    <div className="page">
      <header className="topbar">
        <h1>🅿️ Online parking</h1>
        <nav>
          <NavLink to="/park">Parkiraj</NavLink>
          <NavLink to="/sessions">Moje sesije</NavLink>
          <NavLink to="/vehicles">Vozila</NavLink>
          <button className="secondary" onClick={logout}>
            Odjava
          </button>
        </nav>
      </header>
      <Outlet />
    </div>
  );
}