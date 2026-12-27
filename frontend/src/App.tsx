import { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router';
import Layout from './Layout';
import Login from './Login';
import { api, type User } from './api';
import Clients from './Clients';
import Products from './Products';
import Orders from './Orders';
import Printers from './Printers';
import Filaments from './Filaments';
import Prints from './Prints';
import Settings from './Settings';
import Calculator from './Calculator.tsx';

function Pagina({ titulo }: { titulo: string }) {
  return <h1>{titulo}</h1>;
}

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const expire = () => setUser(null);
    window.addEventListener('session-expired', expire);

    api<User>('/auth/me')
      .then(setUser)
      .catch(() => {})
      .finally(() => setLoading(false));

    return () => window.removeEventListener('session-expired', expire);
  }, []);

  if (loading) return null;
  if (!user) return <Login onLogin={setUser} />;
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout user={user} onLogout={() => setUser(null)} />}>
          <Route path="/" element={<Pagina titulo="Inicio" />} />
          <Route path="/clientes" element={<Clients />} />
          <Route path="/productos" element={<Products />} />
           <Route path="/pedidos" element={<Orders />} />
           <Route path="/impresoras" element={<Printers />} />
           <Route path="/filamentos" element={<Filaments />} />
           <Route path="/impresiones" element={<Prints />} />
           <Route path="/configuracion" element={<Settings />} />
           <Route path="/calculadora" element={<Calculator />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;