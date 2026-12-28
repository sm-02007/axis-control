import { useEffect, useState } from 'react';
import { api } from './api';
import type { Brand } from './Brands';
import Swatch, { type Color } from './Swatch';

export type Filament = {
  id: number;
  brand_id: number;
  brand: string;
  material: string;
  color_id: number;
  color: string;
  hex: string;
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
    brand_id: String(filament?.brand_id ?? ''),
    material: filament?.material ?? 'PLA',
    color_id: String(filament?.color_id ?? ''),
    quantity: '1',
    initial_weight: String(filament?.initial_weight ?? 1000),
    price: String(filament?.price ?? ''),
    purchase_date: filament?.purchase_date ?? new Date().toLocaleDateString('en-CA'),
    supplier: filament?.supplier ?? '',
  });
  const [brands, setBrands] = useState<Brand[]>([]);
  const [colors, setColors] = useState<Color[]>([]);
  const [newBrand, setNewBrand] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const locked = filament?.has_movements ?? false;
  const addingBrand = data.brand_id === 'new';
  const selected = colors.find((c) => c.id === Number(data.color_id));

  useEffect(() => {
    Promise.all([api<Brand[]>('/brands'), api<Color[]>('/colors')])
      .then(([b, c]) => {
        setBrands(b);
        setColors(c);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  async function createBrand() {
    const name = newBrand.trim();
    if (!name) return;
    try {
      const { id } = await api<{ id: number }>('/brands', 'POST', { name });
      setBrands([...brands, { id, name, rolls: 0 }]);
      setData({ ...data, brand_id: String(id) });
      setNewBrand('');
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function save() {
    setSending(true);
    try {
      await api(filament ? `/filaments/${filament.id}` : '/filaments', filament ? 'PUT' : 'POST', {
        ...data,
        brand_id: Number(data.brand_id),
        color_id: Number(data.color_id),
        quantity: Number(data.quantity),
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
        <select value={data.brand_id} required autoFocus
          onChange={(e) => setData({ ...data, brand_id: e.target.value })}>
          <option value="">Elegir...</option>
          {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          <option value="new">+ Nueva marca...</option>
        </select>
      </label>
      {addingBrand && (
        <div className="item-row">
          <label>
            Nombre de la marca
            <input value={newBrand} maxLength={100} autoFocus
              onChange={(e) => setNewBrand(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return;
                e.preventDefault();
                createBrand();
              }} />
          </label>
          <button type="button" onClick={createBrand}>Crear marca</button>
        </div>
      )}
      <label>
        Material
        <select value={data.material} onChange={(e) => setData({ ...data, material: e.target.value })}>
          <option value="PLA">PLA</option>
          <option value="PETG">PETG</option>
        </select>
      </label>
      <label>
        <span>Color {selected && <Swatch hex={selected.hex} />}</span>
        <select value={data.color_id} required
          onChange={(e) => setData({ ...data, color_id: e.target.value })}>
          <option value="">Elegir...</option>
          {colors.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      {!filament && (
        <label>
          Cantidad de rollos
          <input type="number" min="1" max="20" value={data.quantity} required
            onChange={(e) => setData({ ...data, quantity: e.target.value })} />
        </label>
      )}
      <label>
        Peso inicial de cada rollo (g)
        <input type="number" min="1" max="10000" value={data.initial_weight} required disabled={locked}
          onChange={(e) => setData({ ...data, initial_weight: e.target.value })} />
      </label>
      <label>
        Precio de cada rollo (ARS)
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
        <button disabled={sending || addingBrand}>Guardar</button>{' '}
        <button type="button" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
}

export default FilamentForm;