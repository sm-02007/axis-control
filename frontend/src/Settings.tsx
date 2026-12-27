import { useEffect, useState } from 'react';
import { api } from './api';
import './Crud.css';

type Data = {
  kwh_price: number | null;
  error_percent: number | null;
  supplies_percent: number;
  hourly_rate: number | null;
};

const toNumber = (value: string) => (value === '' ? null : Number(value));

function Settings() {
  const [data, setData] = useState<Record<keyof Data, string> | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api<Data>('/settings')
      .then((s) => setData({
        kwh_price: String(s.kwh_price ?? ''),
        error_percent: String(s.error_percent ?? ''),
        supplies_percent: String(s.supplies_percent),
        hourly_rate: String(s.hourly_rate ?? ''),
      }))
      .catch((e: Error) => setError(e.message));
  }, []);

  if (!data) return <p>{error || 'Cargando...'}</p>;

  async function save() {
    setMessage('');
    setError('');
    try {
      await api('/settings', 'PUT', {
        kwh_price: toNumber(data!.kwh_price),
        error_percent: toNumber(data!.error_percent),
        supplies_percent: Number(data!.supplies_percent),
        hourly_rate: toNumber(data!.hourly_rate),
      });
      setMessage('Guardado');
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div className="crud">
      <h1>Configuración</h1>
      <form
        className="crud-form"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <label>
          Precio del kWh (ARS)
          <input type="number" min="0" step="0.01" value={data.kwh_price}
            onChange={(e) => setData({ ...data, kwh_price: e.target.value })} />
        </label>
        <label>
          Margen de error (%)
          <input type="number" min="0" max="100" step="0.01" value={data.error_percent}
            onChange={(e) => setData({ ...data, error_percent: e.target.value })} />
        </label>
        <label>
          Recargo de insumos (%)
          <input type="number" min="0" max="500" step="0.01" value={data.supplies_percent} required
            onChange={(e) => setData({ ...data, supplies_percent: e.target.value })} />
        </label>
        <label>
          Precio de tu hora de trabajo (ARS)
          <input type="number" min="0" step="0.01" value={data.hourly_rate}
            onChange={(e) => setData({ ...data, hourly_rate: e.target.value })} />
        </label>
        {error && <p role="alert">{error}</p>}
        {message && <p>{message}</p>}
        <div><button>Guardar</button></div>
      </form>
    </div>
  );
}

export default Settings;