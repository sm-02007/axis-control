import { NavLink, Outlet } from 'react-router';
import { api, type User } from './api'
import './Layout.css';

function Layout({ user, onLogout }: { user: User; onLogout: () => void }) {
async function logout() {
    try {
      await api('/auth/logout', 'POST');
      onLogout();
    } catch (e) {
      alert((e as Error).message);
    }
 }
  return (
    <div className="layout">
      <aside className="sidebar">
        <strong className="brand">AXIS Control</strong>
        <nav>
          <NavLink to="/" end>Inicio</NavLink>
          <NavLink to="/clientes">Clientes</NavLink>
          <NavLink to="/productos">Productos</NavLink>
          <NavLink to="/pedidos">Pedidos</NavLink>
          <NavLink to="/calculadora">Calculadora</NavLink>
          <NavLink to="/impresoras">Impresoras</NavLink>
          <NavLink to="/filamentos">Filamentos</NavLink>
          <NavLink to="/impresiones">Impresiones</NavLink>
          {user.role === 'admin' && <NavLink to="/configuracion">Configuración</NavLink>}
        </nav>
        <div className="session">
          <span>{user.username}</span>
          <button onClick={logout}>Cerrar sesión</button>
        </div>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}

export default Layout;