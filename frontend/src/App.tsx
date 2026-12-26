import { BrowserRouter, Route, Routes } from 'react-router';
import Layout from './Layout';

function Pagina({ titulo }: { titulo: string }) {
  return <h1>{titulo}</h1>;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Pagina titulo="Inicio" />} />
          <Route path="/clientes" element={<Pagina titulo="Clientes" />} />
          <Route path="/productos" element={<Pagina titulo="Productos" />} />
          <Route path="/pedidos" element={<Pagina titulo="Pedidos" />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;