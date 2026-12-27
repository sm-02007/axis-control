import { useEffect, useState } from 'react';
import { api } from './api';
import PrintFinishForm from './PrintFinishForm';
import PrintStartForm from './PrintStartForm';
import './Crud.css';

type Job = {
  id: number;
  description: string;
  order_id: number | null;
  printer: string;
  filament: string;
  started_at: string;
  finished_at: string | null;
  grams_used: number | null;
  result: string | null;
  notes: string;
};

const dateTime = (value: string) => new Date(value).toLocaleString('es-AR');

function Prints() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [starting, setStarting] = useState(false);
  const [finishing, setFinishing] = useState<Job | null>(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    api<Job[]>('/prints')
      .then(setJobs)
      .catch((e: Error) => setError(e.message));
  }, [version]);

  function saved() {
    setStarting(false);
    setFinishing(null);
    setVersion((v) => v + 1);
  }

  return (
    <div className="crud">
      <h1>Impresiones</h1>

      <div className="toolbar">
        <button onClick={() => setStarting(true)}>Iniciar impresión</button>
      </div>

      {error && <p role="alert">{error}</p>}
      {starting && <PrintStartForm onSaved={saved} onCancel={() => setStarting(false)} />}
      {finishing && (
        <PrintFinishForm key={finishing.id} id={finishing.id} description={finishing.description}
        startedAt={finishing.started_at}
          onSaved={saved} onCancel={() => setFinishing(null)} />
      )}

      <table>
        <thead>
          <tr>
            <th>Descripción</th><th>Pedido</th><th>Impresora</th><th>Rollo</th>
            <th>Inicio</th><th>Fin</th><th>Gramos</th><th>Resultado</th>
          </tr>
        </thead>
        <tbody>
          {jobs.map((job) => (
            <tr key={job.id}>
              <td title={job.notes}>{job.description}</td>
              <td>{job.order_id ? `#${job.order_id}` : '-'}</td>
              <td>{job.printer}</td>
              <td>{job.filament}</td>
              <td>{dateTime(job.started_at)}</td>
              <td>{job.finished_at ? dateTime(job.finished_at) : 'En curso'}</td>
              <td>{job.grams_used ?? '-'}</td>
              <td>
                {job.result ?? <button onClick={() => setFinishing(job)}>Finalizar</button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {jobs.length === 0 && <p>No hay impresiones registradas.</p>}
    </div>
  );
}

export default Prints;