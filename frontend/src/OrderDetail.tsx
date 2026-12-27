import { useEffect, useState } from 'react';
import { api } from './api';
import OrderForm from './OrderForm';
import { STATUS, date, money, type Order } from './orderTypes';

function OrderDetail({ id, onBack }: { id: number; onBack: () => void }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    api<Order>(`/orders/${id}`)
      .then(setOrder)
      .catch((e: Error) => setError(e.message));
  }, [id, version]);

  async function changeStatus(status: string) {
    const final = status === 'entregado' || status === 'cancelado';
    if (final && !confirm(`¿Marcar como ${STATUS[status]}? No se puede deshacer.`)) return;

    try {
      await api(`/orders/${id}/status`, 'PUT', { status });
      setError('');
      setEditing(false);
      setVersion((v) => v + 1);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  if (!order) return <p>{error || 'Cargando...'}</p>;

  const total = order.items.reduce((sum, i) => sum + i.quantity * i.unit_price, 0);

  return (
    <>
      <button onClick={onBack}>Volver</button>
      <h2>Pedido #{order.id} - {order.client_name}</h2>
      <p>Estado: <strong>{STATUS[order.status]}</strong> · Entrega: {date(order.due_date)}</p>
      {order.notes && <p>{order.notes}</p>}
      {error && <p role="alert">{error}</p>}

      <div className="toolbar">
        {order.next_statuses.length > 0 && (
          <button onClick={() => setEditing(true)}>Editar</button>
        )}
        {order.next_statuses.map((status) => (
          <button key={status} onClick={() => changeStatus(status)}>
            Cambiar a {STATUS[status]}
          </button>
        ))}
      </div>

      {editing && (
        <OrderForm
          order={order}
          onSaved={() => {
            setEditing(false);
            setVersion((v) => v + 1);
          }}
          onCancel={() => setEditing(false)}
        />
      )}

      <table>
        <thead>
          <tr><th>Descripción</th><th>Color</th><th>Cantidad</th><th>Precio unitario</th><th>Subtotal</th></tr>
        </thead>
        <tbody>
          {order.items.map((item, index) => (
            <tr key={index}>
              <td>{item.description}</td>
              <td>{item.color || '-'}</td>
              <td>{item.quantity}</td>
              <td>{money(item.unit_price)}</td>
              <td>{money(item.quantity * item.unit_price)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p><strong>Total: {money(total)}</strong></p>

      <h3>Historial</h3>
      <ul>
        {order.history.map((h) => (
          <li key={h.created_at}>
            {new Date(h.created_at).toLocaleString('es-AR')} - {STATUS[h.status]} ({h.username})
          </li>
        ))}
      </ul>
    </>
  );
}

export default OrderDetail;
