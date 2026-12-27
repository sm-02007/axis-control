import { useEffect, useState } from 'react';
import { api } from './api';
import PrinterDetail from './PrinterDetail';
import PrinterForm, { type Printer } from './PrinterForm';
import './Crud.css';

const STATUS: Record<string, string> = {
  disponible: 'Disponible',
  mantenimiento: 'En mantenimiento',
  fuera_de_servicio: 'Fuera de servicio',
};

function Printers() {
  const [printers, setPrinters] = useState<Printer[]>([]);
  const [editing, setEditing] = useState<Printer | 'new' | null>(null);
  const [viewing, setViewing] = useState<Printer | null>(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    api<Printer[]>('/printers')
      .then(setPrinters)
      .catch((e: Error) => setError(e.message));
  }, [version]);

  if (viewing) {
    return (
      <div className="crud">
        <PrinterDetail printer={viewing} onBack={() => setViewing(null)} />
      </div>
    );
  }

  return (
    <div className="crud">
      <h1>Impresoras</h1>

      <div className="toolbar">
        <button onClick={() => setEditing('new')}>Nueva impresora</button>
      </div>

      {error && <p role="alert">{error}</p>}

      {editing && (
        <PrinterForm
          key={editing === 'new' ? 'new' : editing.id}
          printer={editing === 'new' ? undefined : editing}
          onSaved={() => {
            setEditing(null);
            setVersion((v) => v + 1);
          }}
          onCancel={() => setEditing(null)}
        />
      )}

      <table>
        <thead>
          <tr><th>Nombre</th><th>Modelo</th><th>Estado</th><th>Horas</th><th>Acciones</th></tr>
        </thead>
        <tbody>
          {printers.map((printer) => (
            <tr key={printer.id}>
              <td>{printer.name}</td>
              <td>{printer.model}</td>
              <td>{STATUS[printer.status]}</td>
              <td>{printer.total_hours}</td>
              <td>
                <button onClick={() => setEditing(printer)}>Editar</button>{' '}
                <button onClick={() => setViewing(printer)}>Mantenimiento</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {printers.length === 0 && <p>No hay impresoras cargadas.</p>}
    </div>
  );
}

export default Printers;