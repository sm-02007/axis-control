import { useEffect, useState } from 'react';
import { api } from './api';
import Swatch, { type Color } from './Swatch';

const EMPTY = { name: '', hex: '#9ca3af' };

function Colors({ onBack }: { onBack: () => void }) {
  const [colors, setColors] = useState<Color[]>([]);
  const [data, setData] = useState(EMPTY);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    api<Color[]>('/colors')
      .then(setColors)
      .catch((e: Error) => setError(e.message));
  }, [version]);

  function reset() {
    setData(EMPTY);
    setEditingId(null);
    setError('');
  }

  async function save() {
    try {
      await api(editingId ? `/colors/${editingId}` : '/colors', editingId ? 'PUT' : 'POST', data);
      reset();
      setVersion((v) => v + 1);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <>
      <button onClick={onBack}>Volver</button>
      <h2>Colores</h2>

      <form
        className="crud-form"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <label>
          Nombre
          <input value={data.name} maxLength={50} required
            onChange={(e) => setData({ ...data, name: e.target.value })} />
        </label>
        <label>
          Tono
          <input type="color" value={data.hex}
            onChange={(e) => setData({ ...data, hex: e.target.value })} />
        </label>
        {error && <p role="alert">{error}</p>}
        <div>
          <button>{editingId ? 'Guardar cambios' : 'Agregar color'}</button>{' '}
          {editingId && <button type="button" onClick={reset}>Cancelar</button>}
        </div>
      </form>

      <table>
        <thead>
          <tr><th>Color</th><th>PLA</th><th>PETG</th><th>Acciones</th></tr>
        </thead>
        <tbody>
          {colors.map((c) => (
            <tr key={c.id}>
              <td><Swatch hex={c.hex} /> {c.name}</td>
              <td>{c.PLA} g</td>
              <td>{c.PETG} g</td>
              <td>
                <button onClick={() => {
                  setEditingId(c.id);
                  setData({ name: c.name, hex: c.hex.toLowerCase() });
                }}>
                  Editar
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

export default Colors;