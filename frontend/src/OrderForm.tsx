import { useEffect, useState } from 'react';
import { api } from './api';
import type { Client } from './ClientForm';
import type { Product } from './ProductForm';
import type { Color } from './Swatch';
import { stock, type Order } from './orderTypes';

export type ItemDraft = { description: string; color: string; unit_price: number };

type Props = { order?: Order; draft?: ItemDraft; onSaved: () => void; onCancel: () => void };

const EMPTY_ITEM = {
  product_id: null as number | null, description: '', color: '', quantity: '1', unit_price: '',
};

function OrderForm({ order, draft, onSaved, onCancel }: Props) {
  const locked = order !== undefined && order.status !== 'presupuestado';
  const [clients, setClients] = useState<Client[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [colors, setColors] = useState<Color[]>([]);
  const [clientId, setClientId] = useState(String(order?.client_id ?? ''));
  const [dueDate, setDueDate] = useState(order?.due_date ?? '');
  const [notes, setNotes] = useState(order?.notes ?? '');
  const [items, setItems] = useState(
    order?.items.map((i) => ({
      ...i,
      quantity: String(i.quantity),
      unit_price: String(i.unit_price),
      })) ?? [draft
       ? { ...EMPTY_ITEM, ...draft, unit_price: String(draft.unit_price) }
       : EMPTY_ITEM],
  );
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    Promise.all([api<Client[]>('/clients'), api<Product[]>('/products'), api<Color[]>('/colors')])
      .then(([c, p, col]) => {
        setClients(c);
        setProducts(p);
        setColors(col);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  function changeItem(index: number, changes: Partial<typeof EMPTY_ITEM>) {
    setItems(items.map((item, i) => (i === index ? { ...item, ...changes } : item)));
  }

  // Copia nombre, precio y colores fijos del catálogo
  function chooseProduct(index: number, value: string) {
    const product = products.find((p) => p.id === Number(value));
    if (!product) {
      changeItem(index, { product_id: null, color: '' });
      return;
    }
    const fixed = colors.filter((c) => product.color_ids.includes(c.id)).map((c) => c.name);
    changeItem(index, {
      product_id: product.id,
      description: product.name,
      unit_price: String(product.price ?? ''),
      color: product.color_mode === 'fijos' ? fixed.join(', ').slice(0, 500) : '',
    });
  }

  function colorField(item: typeof EMPTY_ITEM, index: number) {
    const product = products.find((p) => p.id === item.product_id);

    if (product?.color_mode === 'fijos') {
      return <p>Colores: {item.color || '-'}</p>;
    }

    const offered = product && product.color_ids.length > 0
      ? colors.filter((c) => product.color_ids.includes(c.id))
      : colors;

    return (
      <label>
        Color
        <select value={item.color} required={product?.color_mode === 'eleccion'}
          onChange={(e) => changeItem(index, { color: e.target.value })}>
          <option value="">{product ? 'Elegir...' : 'Sin color'}</option>
          {item.color && !offered.some((c) => c.name === item.color) && (
            <option value={item.color}>{item.color}</option>
          )}
          {offered.map((c) => (
            <option key={c.id} value={c.name}>
              {c.name} ({stock(c, product?.material ?? null)})
            </option>
          ))}
        </select>
      </label>
    );
  }

  async function save() {
    setSending(true);
    const details = { due_date: dueDate || null, notes };
    const body = locked ? details : {
      ...details,
      client_id: Number(clientId),
      items: items.map((i) => ({
        ...i,
        quantity: Number(i.quantity),
        unit_price: Number(i.unit_price),
      })),
    };
    try {
      await api(order ? `/orders/${order.id}` : '/orders', order ? 'PUT' : 'POST', body);
      onSaved();
    } catch (e) {
      setError((e as Error).message);
      setSending(false);
    }
  }

  return (
    <form
      className="crud-form order-form"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <h2>{order ? 'Editar pedido' : 'Nuevo pedido'}</h2>

      {!locked && (
        <>
          <label>
            Cliente
            <select value={clientId} required onChange={(e) => setClientId(e.target.value)}>
              <option value="">Elegir...</option>
              {order && !clients.some((c) => c.id === order.client_id) && (
                <option value={order.client_id}>{order.client_name}</option>
              )}
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>

          {items.map((item, index) => (
            <div className="item-row" key={index}>
              <label>
                Catálogo
                <select value={item.product_id ?? ''}
                  onChange={(e) => chooseProduct(index, e.target.value)}>
                  <option value="">Personalizado</option>
                  {item.product_id && !products.some((p) => p.id === item.product_id) && (
                    <option value={item.product_id}>{item.description}</option>
                  )}
                  {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
              <label>
                Descripción
                <input value={item.description} maxLength={500} required
                  onChange={(e) => changeItem(index, { description: e.target.value })} />
              </label>
              {colorField(item, index)}
              <label>
                Cantidad
                <input type="number" min="1" max="9999" value={item.quantity} required
                  onChange={(e) => changeItem(index, { quantity: e.target.value })} />
              </label>
              <label>
                Precio unitario
                <input type="number" min="0" step="0.01" value={item.unit_price} required
                  onChange={(e) => changeItem(index, { unit_price: e.target.value })} />
              </label>
              {items.length > 1 && (
                <button type="button" onClick={() => setItems(items.filter((_, i) => i !== index))}>
                  Quitar
                </button>
              )}
            </div>
          ))}
          <div>
            <button type="button" onClick={() => setItems([...items, EMPTY_ITEM])}>
              Agregar ítem
            </button>
          </div>
        </>
      )}

      <label>
        Entrega estimada
        <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
      </label>
      <label>
        Notas
        <textarea value={notes} maxLength={1000} rows={3} onChange={(e) => setNotes(e.target.value)} />
      </label>
      {error && <p role="alert">{error}</p>}
      <div>
        <button disabled={sending}>Guardar</button>{' '}
        <button type="button" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
}

export default OrderForm;