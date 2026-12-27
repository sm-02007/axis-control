import { useState } from 'react';
import { api } from './api';

type Props = {
  id: number;
  description: string;
  startedAt: string;
  filaments: { filament_id: number; label: string }[];
  onSaved: () => void;
  onCancel: () => void;
};

function PrintFinishForm({ id, description, startedAt, filaments, onSaved, onCancel }: Props) {
  const [hours, setHours] = useState(() =>
    Math.min(1000, (Date.now() - new Date(startedAt).getTime()) / 3600000).toFixed(2),
  );
  const [grams, setGrams] = useState(() => filaments.map(() => ''));
  const [result, setResult] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  async function save() {
    setSending(true);
    try {
      await api(`/prints/${id}/finish`, 'POST', {
        filaments: filaments.map((f, i) => ({
          filament_id: f.filament_id,
          grams_used: Number(grams[i]),
        })),
        hours: Number(hours),
        result,
        notes,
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
      <h2>Finalizar: {description}</h2>
      {filaments.map((f, index) => (
        <label key={f.filament_id}>
          Gramos usados de {f.label}
          <input type="number" min="0" max="10000" value={grams[index]} required
            onChange={(e) => setGrams(grams.map((g, i) => (i === index ? e.target.value : g)))} />
        </label>
      ))}
      <label>
        Horas de impresión
        <input type="number" min="0" max="1000" step="0.01" value={hours} required
          onChange={(e) => setHours(e.target.value)} />
      </label>
      <label>
        Resultado
        <select value={result} required onChange={(e) => setResult(e.target.value)}>
          <option value="">Elegir...</option>
          <option value="correcta">Correcta</option>
          <option value="rechazada">Rechazada en control de calidad</option>
          <option value="fallida">Fallida</option>
        </select>
      </label>
      <label>
        Observaciones
        <textarea value={notes} maxLength={1000} rows={3} onChange={(e) => setNotes(e.target.value)} />
      </label>
      {error && <p role="alert">{error}</p>}
      <div>
        <button disabled={sending}>Finalizar</button>{' '}
        <button type="button" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
}

export default PrintFinishForm;