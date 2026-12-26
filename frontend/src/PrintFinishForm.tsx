import { useState } from 'react';
import { api } from './api';

type Props = { id: number; description: string; onSaved: () => void; onCancel: () => void };

function PrintFinishForm({ id, description, onSaved, onCancel }: Props) {
  const [grams, setGrams] = useState('');
  const [result, setResult] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  async function save() {
    setSending(true);
    try {
      await api(`/prints/${id}/finish`, 'POST', { grams_used: Number(grams), result, notes });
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
      <label>
        Gramos usados
        <input type="number" min="0" max="10000" value={grams} required autoFocus
          onChange={(e) => setGrams(e.target.value)} />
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