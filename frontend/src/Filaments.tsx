import { Fragment, useEffect, useState } from 'react';
import { api } from './api';
import Colors from './Colors';
import FilamentDetail from './FilamentDetail';
import FilamentForm, { type Filament } from './FilamentForm';
import { money } from './orderTypes';
import Swatch from './Swatch';
import Brands from './Brands';
import './Crud.css';

const LOW_STOCK = 200; // gramos

// Rollos con la misma marca, material y color van juntos
const groupKey = (f: Filament) => `${f.brand.toLowerCase()}|${f.material}|${f.color_id}`;

function Filaments() {
  const [filaments, setFilaments] = useState<Filament[]>([]);
  const [archived, setArchived] = useState(false);
  const [editing, setEditing] = useState<Filament | 'new' | null>(null);
  const [viewing, setViewing] = useState<Filament | null>(null);
  const [showColors, setShowColors] = useState(false);
  const [showBrands, setShowBrands] = useState(false);
  const [open, setOpen] = useState<string[]>([]);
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

  function toggleGroup(key: string) {
    setOpen(open.includes(key) ? open.filter((k) => k !== key) : [...open, key]);
  }

  // Suma todos los rollos del mismo material y color, de cualquier marca
  function needsRestock(filament: Filament) {
    const total = filaments
      .filter((f) => f.color_id === filament.color_id && f.material === filament.material)
      .reduce((sum, f) => sum + f.remaining_weight, 0);
    return !filament.archived && total < LOW_STOCK;
  }

  if (showBrands) {
    return (
      <div className="crud">
        <Brands onBack={() => { setShowBrands(false); reload(); }} />
      </div>
    );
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

  const groups = new Map<string, Filament[]>();
  for (const f of filaments) {
    groups.set(groupKey(f), [...(groups.get(groupKey(f)) ?? []), f]);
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
        <button onClick={() => setShowBrands(true)}>Marcas</button>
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
          {[...groups].map(([key, rolls]) => {
            const first = rolls[0];
            const total = rolls.reduce((sum, f) => sum + f.remaining_weight, 0);
            const isOpen = open.includes(key);

            return (
              <Fragment key={key}>
                <tr>
                  <td>
                    <button className="group-toggle" aria-expanded={isOpen}
                      onClick={() => toggleGroup(key)}>
                      {isOpen ? '▾' : '▸'} {first.brand}
                    </button>
                  </td>
                  <td>{first.material}</td>
                  <td><Swatch hex={first.hex} /> {first.color}</td>
                  <td className={needsRestock(first) ? 'low' : ''}>
                    {total} g{needsRestock(first) && ' · reponer'}
                  </td>
                  <td>-</td>
                  <td>{rolls.length === 1 ? '1 rollo' : `${rolls.length} rollos`}</td>
                </tr>

                {isOpen && rolls.map((f) => (
                  <tr className="roll-row" key={f.id}>
                    <td>Rollo #{f.id}</td>
                    <td />
                    <td />
                    <td>{f.remaining_weight} g</td>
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
              </Fragment>
            );
          })}
        </tbody>
      </table>
      {filaments.length === 0 && <p>No hay rollos para mostrar.</p>}
    </div>
  );
}

export default Filaments;