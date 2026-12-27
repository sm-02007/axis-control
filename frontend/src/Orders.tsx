import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { api } from './api';
import OrderDetail from './OrderDetail';
import OrderForm, { type ItemDraft } from './OrderForm';
import { STATUS, date, money } from './orderTypes';
import './Crud.css';

type Row = {
  id: number;
  client_name: string;
  status: string;
  due_date: string | null;
  total: number;
};

function Orders() {
  const navigate = useNavigate();
  const draft = useLocation().state?.draft as ItemDraft | undefined;
  const [orders, setOrders] = useState<Row[]>([]);
  const [status, setStatus] = useState('');
  const [view, setView] = useState<number | 'new' | null>(draft ? 'new' : null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;

    api<Row[]>(`/orders?status=${status}`)
      .then((data) => {
        if (cancelled) return;
        setOrders(data);
        setError('');
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message);
      });

    return () => {
      cancelled = true;
    };
  }, [status, version]);

  function close() {
    setView(null);
    setVersion((v) => v + 1);
    if (draft) navigate('.', { replace: true, state: null });
  }

  if (typeof view === 'number') {
    return (
      <div className="crud">
        <OrderDetail id={view} onBack={close} />
      </div>
    );
  }

  return (
    <div className="crud">
      <h1>Pedidos</h1>

      <div className="toolbar">
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Todos los estados</option>
          {Object.entries(STATUS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <button onClick={() => setView('new')}>Nuevo pedido</button>
      </div>

      {error && <p role="alert">{error}</p>}
      {view === 'new' && <OrderForm draft={draft} onSaved={close} onCancel={close} />}

      <table>
        <thead>
          <tr>
            <th>N°</th><th>Cliente</th><th>Estado</th><th>Entrega</th><th>Total</th><th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id}>
              <td>{order.id}</td>
              <td>{order.client_name}</td>
              <td>{STATUS[order.status]}</td>
              <td>{date(order.due_date)}</td>
              <td>{money(order.total)}</td>
              <td><button onClick={() => setView(order.id)}>Ver</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      {orders.length === 0 && <p>No hay pedidos para mostrar.</p>}
    </div>
  );
}

export default Orders;