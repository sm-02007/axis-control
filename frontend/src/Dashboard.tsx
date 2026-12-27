import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from './api';
import { STATUS, date, money } from './orderTypes';
import Swatch from './Swatch';
import './Crud.css';

type Order = {
  id: number;
  client_name: string;
  status: string;
  due_date: string | null;
  late: boolean;
  total: number;
};

type Data = {
  orders?: Order[];
  prints?: { id: number; description: string; started_at: string; printer: string }[];
  stock?: { material: string; color: string; hex: string; grams: number }[];
};

function Dashboard() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api<Data>('/dashboard')
      .then(setData)
      .catch((e: Error) => setError(e.message));
  }, []);

  if (!data) return <p>{error || 'Cargando...'}</p>;

  const pending = data.orders?.filter((o) => o.status !== 'presupuestado');
  const quotes = data.orders?.filter((o) => o.status === 'presupuestado');

  return (
    <div className="crud">
      <h1>Inicio</h1>
      <div className="dashboard">
        {pending && (
          <section className="card">
            <h2><Link to="/pedidos">Pedidos pendientes ({pending.length})</Link></h2>
            {pending.map((o) => (
              <div className={o.late ? 'line low' : 'line'} key={o.id}>
                <span>#{o.id} {o.client_name} · {STATUS[o.status]}</span>
                <span>{date(o.due_date)}{o.late && ' (atrasado)'}</span>
              </div>
            ))}
            {pending.length === 0 && <p>Nada pendiente.</p>}
          </section>
        )}

        {quotes && (
          <section className="card">
            <h2><Link to="/pedidos">Presupuestos sin confirmar ({quotes.length})</Link></h2>
            {quotes.map((o) => (
              <div className="line" key={o.id}>
                <span>#{o.id} {o.client_name}</span>
                <span>{money(o.total)}</span>
              </div>
            ))}
            {quotes.length === 0 && <p>No hay presupuestos.</p>}
          </section>
        )}

        {data.prints && (
          <section className="card">
            <h2><Link to="/impresiones">En producción ({data.prints.length})</Link></h2>
            {data.prints.map((p) => (
              <div className="line" key={p.id}>
                <span>{p.description} · {p.printer}</span>
                <span>desde {new Date(p.started_at).toLocaleString('es-AR')}</span>
              </div>
            ))}
            {data.prints.length === 0 && <p>No hay impresiones en curso.</p>}
          </section>
        )}

        {data.stock && (
          <section className="card">
            <h2><Link to="/filamentos">A reponer ({data.stock.length})</Link></h2>
            {data.stock.map((s) => (
              <div className="line" key={`${s.material}-${s.color}`}>
                <span><Swatch hex={s.hex} /> {s.material} {s.color}</span>
                <span>{s.grams} g</span>
              </div>
            ))}
            {data.stock.length === 0 && <p>Stock suficiente.</p>}
          </section>
        )}
      </div>
    </div>
  );
}

export default Dashboard;