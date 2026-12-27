import { useState } from 'react';
import { api } from './api';

export type Product = {
  id: number;
  name: string;
  description: string;
  price: number | null;
  material: string | null;
  color: string;
  availability: string;
  estimated_hours: number | null;
  archived: boolean;
};

type Props = {
  product?: Product;
  draft?: Partial<Product>;
  onSaved: () => void;
  onCancel: () => void;
};

// Un campo vacío se guarda como "sin dato"
const toNumber = (value: string) => (value === '' ? null : Number(value));

function ProductForm({ product, draft, onSaved, onCancel }: Props) {
  const initial = product ?? draft;
  const [data, setData] = useState({
    name: initial?.name ?? '',
    description: initial?.description ?? '',
    price: String(initial?.price ?? ''),
    material: initial?.material ?? '',
    color: initial?.color ?? '',
    availability: initial?.availability ?? 'encargo',
    estimated_hours: String(initial?.estimated_hours ?? ''),
  });
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  async function save() {
    setSending(true);
    try {
      await api(product ? `/products/${product.id}` : '/products', product ? 'PUT' : 'POST', {
        ...data,
        price: toNumber(data.price),
        material: data.material || null,
        estimated_hours: toNumber(data.estimated_hours),
        archived: product?.archived ?? false,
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
      <h2>{product ? 'Editar producto' : 'Nuevo producto'}</h2>
      <label>
        Nombre
        <input value={data.name} maxLength={100} required autoFocus
          onChange={(e) => setData({ ...data, name: e.target.value })} />
      </label>
      <label>
        Descripción
        <textarea value={data.description} maxLength={1000} rows={3}
          onChange={(e) => setData({ ...data, description: e.target.value })} />
      </label>
      <label>
        Precio (ARS)
        <input type="number" min="0" step="0.01" value={data.price}
          onChange={(e) => setData({ ...data, price: e.target.value })} />
      </label>
      <label>
        Material
        <select value={data.material}
          onChange={(e) => setData({ ...data, material: e.target.value })}>
          <option value="">Sin definir</option>
          <option value="PLA">PLA</option>
          <option value="PETG">PETG</option>
        </select>
      </label>
      <label>
        Color
        <input value={data.color} maxLength={100}
          onChange={(e) => setData({ ...data, color: e.target.value })} />
      </label>
      <label>
        Disponibilidad
        <select value={data.availability}
          onChange={(e) => setData({ ...data, availability: e.target.value })}>
          <option value="encargo">Por encargo</option>
          <option value="stock">En stock</option>
        </select>
      </label>
      <label>
        Horas de fabricación
        <input type="number" min="0" step="0.01" value={data.estimated_hours}
          onChange={(e) => setData({ ...data, estimated_hours: e.target.value })} />
      </label>
      {error && <p role="alert">{error}</p>}
      <div>
        <button disabled={sending}>Guardar</button>{' '}
        <button type="button" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
}

export default ProductForm;