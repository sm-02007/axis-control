import { useEffect, useState } from 'react';
import { api } from './api';
import Swatch, { type Color } from './Swatch';

export type Product = {
  id: number;
  name: string;
  description: string;
  price: number | null;
  material: string | null;
  color_mode: string;
  color_ids: number[];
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

function stock(color: Color, material: string) {
  const grams = material === 'PLA' || material === 'PETG' ? color[material] : color.PLA + color.PETG;
  if (grams === 0) return 'sin stock';
  return grams < 200 ? 'poco' : 'disponible';
}

function ProductForm({ product, draft, onSaved, onCancel }: Props) {
  const initial = product ?? draft;
  const [data, setData] = useState({
    name: initial?.name ?? '',
    description: initial?.description ?? '',
    price: String(initial?.price ?? ''),
    material: initial?.material ?? '',
    color_mode: initial?.color_mode ?? 'fijos',
    color_ids: initial?.color_ids ?? [],
    availability: initial?.availability ?? 'encargo',
    estimated_hours: String(initial?.estimated_hours ?? ''),
  });
  const [colors, setColors] = useState<Color[]>([]);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api<Color[]>('/colors')
      .then(setColors)
      .catch((e: Error) => setError(e.message));
  }, []);

  function toggleColor(id: number) {
    const color_ids = data.color_ids.includes(id)
      ? data.color_ids.filter((c) => c !== id)
      : [...data.color_ids, id];
    setData({ ...data, color_ids });
  }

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
        Tipo de color
        <select value={data.color_mode}
          onChange={(e) => setData({ ...data, color_mode: e.target.value })}>
          <option value="fijos">Colores fijos (lleva todos)</option>
          <option value="eleccion">A elección (el cliente elige uno)</option>
        </select>
      </label>
      <div className="color-list">
        {colors.map((c) => (
          <label className="check" key={c.id}>
            <input type="checkbox" checked={data.color_ids.includes(c.id)}
              onChange={() => toggleColor(c.id)} />
            <Swatch hex={c.hex} /> {c.name} <small>({stock(c, data.material)})</small>
          </label>
        ))}
      </div>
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