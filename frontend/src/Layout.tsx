import { NavLink, Outlet } from 'react-router';
import './Layout.css';

function Layout() {
  return (
    <div className="layout">
      <aside className="sidebar">
        <strong className="brand">AXIS Control</strong>
        <nav>
          <NavLink to="/" end>Inicio</NavLink>
          <NavLink to="/clientes">Clientes</NavLink>
          <NavLink to="/productos">Productos</NavLink>
          <NavLink to="/pedidos">Pedidos</NavLink>
        </nav>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}

export default Layout;