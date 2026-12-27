import { useEffect, useState } from 'react';
import { api } from './api';
import FilamentDetail from './FilamentDetail';
import FilamentForm, { type Filament } from './FilamentForm';
import { money } from './orderTypes';
import './Crud.css';
import Colors from './Colors';
import Swatch from './Swatch';

const LOW_STOCK = 200; // gramos

function Filaments() {
  const [filaments, setFilaments] = useState<Filament[]>([]);
  const [archived, setArchived] = useState(false);
  const [editing, setEditing] = useState<Filament | 'new' | null>(null);
  const [viewing, setViewing] = useState<Filament | null>(null);
  const [showColors, setShowColors] = useState(false);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;

    api<Filament[]>(`/filaments?archived=${archived}`)
      .then((data) => {
        if (cancelled) return;
        setFilaments(data);
        setError('');
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message);
      });

    return () => {
      cancelled = true;
    };
  }, [archived, version]);

  function reload() {
    setEditing(null);
    setViewing(null);
    setVersion((v) => v + 1);
  }

  async function toggleArchived(filament: Filament) {
    try {
      await api(`/filaments/${filament.id}`, 'PUT', { ...filament, archived: !filament.archived });
      reload();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  // Suma todos los rollos del mismo material y color
  function needsRestock(filament: Filament) {
    const total = filaments
      .filter((f) => f.color_id === filament.color_id && f.material === filament.material)
      .reduce((sum, f) => sum + f.remaining_weight, 0);
    return !filament.archived && total < LOW_STOCK;
  }

    if (showColors) {
    return (
      <div className="crud">
        <Colors onBack={() => { setShowColors(false); reload(); }} />
      </div>
    );
  }

  if (viewing) {
    return (
      <div className="crud">
        <FilamentDetail filament={viewing} onBack={reload} />
      </div>
    );
  }

  return (
    <div className="crud">
      <h1>Filamentos</h1>

      <div className="toolbar">
        <label>
          <input type="checkbox" checked={archived}
            onChange={(e) => setArchived(e.target.checked)} />
          Ver archivados
        </label>
        <button onClick={() => setEditing('new')}>Nuevo rollo</button>
        <button onClick={() => setShowColors(true)}>Colores</button>
      </div>

      {error && <p role="alert">{error}</p>}

      {editing && (
        <FilamentForm
          key={editing === 'new' ? 'new' : editing.id}
          filament={editing === 'new' ? undefined : editing}
          onSaved={reload}
          onCancel={() => setEditing(null)}
        />
      )}

      <table>
        <thead>
          <tr>
            <th>Marca</th><th>Material</th><th>Color</th><th>Restante</th>
            <th>Precio</th><th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {filaments.map((f) => (
            <tr key={f.id}>
              <td>{f.brand}</td>
              <td>{f.material}</td>
              <td><Swatch hex={f.hex} /> {f.color}</td>
              <td className={needsRestock(f) ? 'low' : ''}>
                {f.remaining_weight} g{needsRestock(f) && ' · reponer'}
              </td>
              <td>{money(f.price)}</td>
              <td>
                <button onClick={() => setEditing(f)}>Editar</button>{' '}
                <button onClick={() => setViewing(f)}>Peso</button>{' '}
                <button onClick={() => toggleArchived(f)}>
                  {f.archived ? 'Restaurar' : 'Archivar'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {filaments.length === 0 && <p>No hay rollos para mostrar.</p>}
    </div>
  );
}

export default Filaments;