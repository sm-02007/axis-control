import { useEffect, useState } from 'react';
import { api } from './api';
import { money } from './orderTypes';
import type { Printer } from './PrinterForm';

type Part = { id: number; name: string; price: number; life_hours: number };

const EMPTY = { name: '', price: '', life_hours: '' };

function PrinterParts({ printer }: { printer: Printer }) {
  const [parts, setParts] = useState<Part[]>([]);
  const [data, setData] = useState(EMPTY);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [version, setVersion] = useState(0);
  const url = `/printers/${printer.id}/parts`;

  useEffect(() => {
    api<Part[]>(url)
      .then(setParts)
      .catch((e: Error) => setError(e.message));
  }, [url, version]);

  function done() {
    setData(EMPTY);
    setEditingId(null);
    setError('');
    setVersion((v) => v + 1);
  }

  async function save() {
    setSending(true);
    try {
      await api(editingId ? `${url}/${editingId}` : url, editingId ? 'PUT' : 'POST', {
        name: data.name,
        price: Number(data.price),
        life_hours: Number(data.life_hours),
      });
      done();
    } catch (e) {
      setError((e as Error).message);
    }
    setSending(false);
  }

  async function remove(part: Part) {
    if (!confirm(`¿Quitar "${part.name}"?`)) return;
    try {
      await api(`${url}/${part.id}`, 'DELETE');
      done();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function edit(part: Part) {
    setEditingId(part.id);
    setData({ name: part.name, price: String(part.price), life_hours: String(part.life_hours) });
  }

  // Sin costo o vida útil de la impresora no se puede calcular
  const wear = printer.purchase_price === null || printer.lifetime_hours === null
    ? null
    : printer.purchase_price / printer.lifetime_hours +
      parts.reduce((sum, p) => sum + p.price / p.life_hours, 0);

  return (
    <>
      <h3>Repuestos</h3>
      <p>
        Desgaste por hora:{' '}
        <strong>{wear === null ? 'falta el costo o la vida útil de la impresora' : money(wear)}</strong>
      </p>

      <form
        className="crud-form"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <label>
          Repuesto
          <input value={data.name} maxLength={100} required
            onChange={(e) => setData({ ...data, name: e.target.value })} />
        </label>
        <label>
          Precio (ARS)
          <input type="number" min="0" step="0.01" value={data.price} required
            onChange={(e) => setData({ ...data, price: e.target.value })} />
        </label>
        <label>
          Duración (horas)
          <input type="number" min="1" value={data.life_hours} required
            onChange={(e) => setData({ ...data, life_hours: e.target.value })} />
        </label>
        {error && <p role="alert">{error}</p>}
        <div>
          <button disabled={sending}>{editingId ? 'Guardar cambios' : 'Agregar repuesto'}</button>{' '}
          {editingId && <button type="button" onClick={done}>Cancelar</button>}
        </div>
      </form>

      <table>
        <thead>
          <tr><th>Repuesto</th><th>Precio</th><th>Duración</th><th>Acciones</th></tr>
        </thead>
        <tbody>
          {parts.map((part) => (
            <tr key={part.id}>
              <td>{part.name}</td>
              <td>{money(part.price)}</td>
              <td>{part.life_hours} h</td>
              <td>
                <button onClick={() => edit(part)}>Editar</button>{' '}
                <button onClick={() => remove(part)}>Quitar</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {parts.length === 0 && <p>Sin repuestos cargados.</p>}
    </>
  );
}

export default PrinterParts;