import { useEffect, useState } from 'react';
import { api } from './api';
import { date } from './orderTypes';
import type { Printer } from './PrinterForm'
import PrinterParts from './PrinterParts';;

type Entry = { id: number; date: string; description: string; username: string };

function PrinterDetail({ printer, onBack }: { printer: Printer; onBack: () => void }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [day, setDay] = useState(new Date().toLocaleDateString('en-CA')); // hoy, AAAA-MM-DD
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    api<Entry[]>(`/printers/${printer.id}/maintenance`)
      .then(setEntries)
      .catch((e: Error) => setError(e.message));
  }, [printer.id, version]);

  async function add() {
    try {
      await api(`/printers/${printer.id}/maintenance`, 'POST', { date: day, description });
      setDescription('');
      setError('');
      setVersion((v) => v + 1);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <>
      <button onClick={onBack}>Volver</button>
      <h2>Mantenimiento de {printer.name}</h2>
      <p>Horas de impresión: <strong>{printer.total_hours}</strong></p>

      <form
        className="crud-form"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <label>
          Fecha
          <input type="date" value={day} required onChange={(e) => setDay(e.target.value)} />
        </label>
        <label>
          Descripción
          <textarea value={description} maxLength={500} rows={2} required
            onChange={(e) => setDescription(e.target.value)} />
        </label>
        {error && <p role="alert">{error}</p>}
        <div><button>Registrar</button></div>
      </form>

      <table>
        <thead>
          <tr><th>Fecha</th><th>Descripción</th><th>Usuario</th></tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.id}>
              <td>{date(entry.date)}</td>
              <td>{entry.description}</td>
              <td>{entry.username}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {entries.length === 0 && <p>Sin registros.</p>}
      <PrinterParts printer={printer} />
    </>
  );
}

export default PrinterDetail;