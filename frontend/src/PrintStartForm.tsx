import { useEffect, useState } from 'react';
import { api } from './api';

type Options = {
  printers: { id: number; name: string }[];
  filaments: { id: number; brand: string; material: string; color: string; remaining_weight: number }[];
  orders: { id: number; client_name: string }[];
};

function PrintStartForm({ onSaved, onCancel }: { onSaved: () => void; onCancel: () => void }) {
  const [options, setOptions] = useState<Options>({ printers: [], filaments: [], orders: [] });
  const [data, setData] = useState({ printer_id: '', filament_id: '', order_id: '', description: '' });
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api<Options>('/prints/options')
      .then(setOptions)
      .catch((e: Error) => setError(e.message));
  }, []);

  async function save() {
    setSending(true);
    try {
      await api('/prints', 'POST', {
        printer_id: Number(data.printer_id),
        filament_id: Number(data.filament_id),
        order_id: data.order_id ? Number(data.order_id) : null,
        description: data.description,
      });
      onSaved();
    } catch (e) {
      setError((e as Error).message);
      setSending(false);
    }
  }

  return (
    <form
      className="crud-form"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <h2>Iniciar impresión</h2>
      <label>
        Descripción
        <input value={data.description} maxLength={200} required autoFocus
          onChange={(e) => setData({ ...data, description: e.target.value })} />
      </label>
      <label>
        Impresora
        <select value={data.printer_id} required
          onChange={(e) => setData({ ...data, printer_id: e.target.value })}>
          <option value="">Elegir...</option>
          {options.printers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </label>
      <label>
        Rollo
        <select value={data.filament_id} required
          onChange={(e) => setData({ ...data, filament_id: e.target.value })}>
          <option value="">Elegir...</option>
          {options.filaments.map((f) => (
            <option key={f.id} value={f.id}>
              {f.material} {f.color} ({f.brand}) - {f.remaining_weight} g
            </option>
          ))}
        </select>
      </label>
      <label>
        Pedido (opcional)
        <select value={data.order_id}
          onChange={(e) => setData({ ...data, order_id: e.target.value })}>
          <option value="">Sin pedido</option>
          {options.orders.map((o) => (
            <option key={o.id} value={o.id}>#{o.id} - {o.client_name}</option>
          ))}
        </select>
      </label>
      {error && <p role="alert">{error}</p>}
      <div>
        <button disabled={sending}>Iniciar</button>{' '}
        <button type="button" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
}

export default PrintStartForm;