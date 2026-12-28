import { useEffect, useState } from 'react';
import { api } from './api';

export type Brand = { id: number; name: string; rolls: number };

function Brands({ onBack }: { onBack: () => void }) {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    api<Brand[]>('/brands')
      .then(setBrands)
      .catch((e: Error) => setError(e.message));
  }, [version]);

  function reset() {
    setName('');
    setEditingId(null);
    setError('');
  }

  async function save() {
    try {
      await api(editingId ? `/brands/${editingId}` : '/brands', editingId ? 'PUT' : 'POST', { name });
      reset();
      setVersion((v) => v + 1);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <>
      <button onClick={onBack}>Volver</button>
      <h2>Marcas</h2>

      <form
        className="crud-form"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <label>
          Nombre
          <input value={name} maxLength={100} required onChange={(e) => setName(e.target.value)} />
        </label>
        {error && <p role="alert">{error}</p>}
        <div>
          <button>{editingId ? 'Guardar cambios' : 'Agregar marca'}</button>{' '}
          {editingId && <button type="button" onClick={reset}>Cancelar</button>}
        </div>
      </form>

      <table>
        <thead>
          <tr><th>Marca</th><th>Rollos</th><th>Acciones</th></tr>
        </thead>
        <tbody>
          {brands.map((b) => (
            <tr key={b.id}>
              <td>{b.name}</td>
              <td>{b.rolls}</td>
              <td>
                <button onClick={() => {
                  setEditingId(b.id);
                  setName(b.name);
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

export default Brands;