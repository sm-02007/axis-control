import { useState } from 'react';
import { api } from './api';

export type Printer = {
  id: number;
  name: string;
  model: string;
  status: string;
  notes: string;
  watts: number | null;
  lifetime_hours: number | null;
  spare_parts_cost: number | null;
  initial_hours: number;
  total_hours: number;
};

type Props = { printer?: Printer; onSaved: () => void; onCancel: () => void };

function PrinterForm({ printer, onSaved, onCancel }: Props) {
  const [data, setData] = useState({
    name: printer?.name ?? '',
    model: printer?.model ?? '',
    status: printer?.status ?? 'disponible',
    notes: printer?.notes ?? '',
    watts: String(printer?.watts ?? ''),
    lifetime_hours: String(printer?.lifetime_hours ?? ''),
    spare_parts_cost: String(printer?.spare_parts_cost ?? ''),
    initial_hours: String(printer?.initial_hours ?? 0),
  });
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  async function save() {
    setSending(true);
    try {
      const toNumber = (value: string) => (value === '' ? null : Number(value));
      await api(printer ? `/printers/${printer.id}` : '/printers', printer ? 'PUT' : 'POST', {
        ...data,
        watts: toNumber(data.watts),
        lifetime_hours: toNumber(data.lifetime_hours),
        spare_parts_cost: toNumber(data.spare_parts_cost),
        initial_hours: Number(data.initial_hours),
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
      <h2>{printer ? 'Editar impresora' : 'Nueva impresora'}</h2>
      <label>
        Nombre
        <input value={data.name} maxLength={100} required autoFocus
          onChange={(e) => setData({ ...data, name: e.target.value })} />
      </label>
      <label>
        Modelo
        <input value={data.model} maxLength={100} required
          onChange={(e) => setData({ ...data, model: e.target.value })} />
      </label>
      <label>
        Estado
        <select value={data.status} onChange={(e) => setData({ ...data, status: e.target.value })}>
          <option value="disponible">Disponible</option>
          <option value="mantenimiento">En mantenimiento</option>
          <option value="fuera_de_servicio">Fuera de servicio</option>
        </select>
      </label>
      <label>
        Notas
        <textarea value={data.notes} maxLength={1000} rows={3}
          onChange={(e) => setData({ ...data, notes: e.target.value })} />
      </label>
            <label>
        Consumo (W)
        <input type="number" min="0" step="0.01" value={data.watts}
          onChange={(e) => setData({ ...data, watts: e.target.value })} />
      </label>
      <label>
        Vida útil (horas)
        <input type="number" min="1" value={data.lifetime_hours}
          onChange={(e) => setData({ ...data, lifetime_hours: e.target.value })} />
      </label>
      <label>
        Costo de repuestos (ARS)
        <input type="number" min="0" step="0.01" value={data.spare_parts_cost}
          onChange={(e) => setData({ ...data, spare_parts_cost: e.target.value })} />
      </label>
      <label>
        Horas previas
        <input type="number" min="0" step="0.01" value={data.initial_hours}
          onChange={(e) => setData({ ...data, initial_hours: e.target.value })} />
      </label>
      {error && <p role="alert">{error}</p>}
      <div>
        <button disabled={sending}>Guardar</button>{' '}
        <button type="button" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
}

export default PrinterForm;