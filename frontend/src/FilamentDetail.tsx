import { useEffect, useState } from 'react';
import { api } from './api';
import type { Filament } from './FilamentForm';

type Movement = {
  id: number;
  previous_weight: number;
  new_weight: number;
  reason: string;
  created_at: string;
  username: string;
};

function FilamentDetail({ filament, onBack }: { filament: Filament; onBack: () => void }) {
  const [movements, setMovements] = useState<Movement[]>([]);
  const [weight, setWeight] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    api<Movement[]>(`/filaments/${filament.id}/movements`)
      .then(setMovements)
      .catch((e: Error) => setError(e.message));
  }, [filament.id, version]);

  async function save() {
    setSending(true);
    try {
      await api(`/filaments/${filament.id}/movements`, 'POST', {
        new_weight: Number(weight),
        reason,
      });
      setWeight('');
      setReason('');
      setError('');
      setVersion((v) => v + 1);
    } catch (e) {
      setError((e as Error).message);
    }
    setSending(false);
  }

  const current = movements[0]?.new_weight ?? filament.remaining_weight;

  return (
    <>
      <button onClick={onBack}>Volver</button>
      <h2>{filament.brand} {filament.material} {filament.color} #{filament.id}</h2>
      <p>Peso restante: <strong>{current} g</strong></p>

      <form
        className="crud-form"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <label>
          Nuevo peso restante (g)
          <input type="number" min="0" max="10000" value={weight} required
            onChange={(e) => setWeight(e.target.value)} />
        </label>
        <label>
          Motivo
          <input value={reason} maxLength={200} required onChange={(e) => setReason(e.target.value)} />
        </label>
        {error && <p role="alert">{error}</p>}
        <div><button disabled={sending}>Corregir peso</button></div>
      </form>

      <table>
        <thead>
          <tr><th>Fecha</th><th>Antes</th><th>Después</th><th>Motivo</th><th>Usuario</th></tr>
        </thead>
        <tbody>
          {movements.map((m) => (
            <tr key={m.id}>
              <td>{new Date(m.created_at).toLocaleString('es-AR')}</td>
              <td>{m.previous_weight} g</td>
              <td>{m.new_weight} g</td>
              <td>{m.reason}</td>
              <td>{m.username}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {movements.length === 0 && <p>Sin movimientos.</p>}
    </>
  );
}

export default FilamentDetail;