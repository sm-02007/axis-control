import { useState } from 'react';
import { api } from './api';

export type Filament = {
  id: number;
  brand: string;
  material: string;
  color: string;
  initial_weight: number;
  remaining_weight: number;
  price: number;
  purchase_date: string;
  supplier: string;
  archived: boolean;
  has_movements: boolean;
};

type Props = { filament?: Filament; onSaved: () => void; onCancel: () => void };

function FilamentForm({ filament, onSaved, onCancel }: Props) {
  const [data, setData] = useState({
    brand: filament?.brand ?? '',
    material: filament?.material ?? 'PLA',
    color: filament?.color ?? '',
    initial_weight: String(filament?.initial_weight ?? 1000),
    price: String(filament?.price ?? ''),
    purchase_date: filament?.purchase_date ?? new Date().toLocaleDateString('en-CA'),
    supplier: filament?.supplier ?? '',
  });
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const locked = filament?.has_movements ?? false;

  async function save() {
    setSending(true);
    try {
      await api(filament ? `/filaments/${filament.id}` : '/filaments', filament ? 'PUT' : 'POST', {
        ...data,
        initial_weight: Number(data.initial_weight),
        price: Number(data.price),
        archived: filament?.archived ?? false,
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
      <h2>{filament ? 'Editar rollo' : 'Nuevo rollo'}</h2>
      <label>
        Marca
        <input value={data.brand} maxLength={100} required autoFocus
          onChange={(e) => setData({ ...data, brand: e.target.value })} />
      </label>
      <label>
        Material
        <select value={data.material} onChange={(e) => setData({ ...data, material: e.target.value })}>
          <option value="PLA">PLA</option>
          <option value="PETG">PETG</option>
        </select>
      </label>
      <label>
        Color
        <input value={data.color} maxLength={50} required
          onChange={(e) => setData({ ...data, color: e.target.value })} />
      </label>
      <label>
        Peso inicial (g)
        <input type="number" min="1" max="10000" value={data.initial_weight} required disabled={locked}
          onChange={(e) => setData({ ...data, initial_weight: e.target.value })} />
      </label>
      <label>
        Precio de compra (ARS)
        <input type="number" min="0" step="0.01" value={data.price} required disabled={locked}
          onChange={(e) => setData({ ...data, price: e.target.value })} />
      </label>
      <label>
        Fecha de compra
        <input type="date" value={data.purchase_date} required
          onChange={(e) => setData({ ...data, purchase_date: e.target.value })} />
      </label>
      <label>
        Proveedor
        <input value={data.supplier} maxLength={100}
          onChange={(e) => setData({ ...data, supplier: e.target.value })} />
      </label>
      {error && <p role="alert">{error}</p>}
      <div>
        <button disabled={sending}>Guardar</button>{' '}
        <button type="button" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
}

export default FilamentForm;