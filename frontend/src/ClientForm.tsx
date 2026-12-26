import { useState } from 'react';
import { api } from './api';

export type Client = {
  id: number;
  name: string;
  contact_type: string;
  contact: string;
  notes: string;
  archived: boolean;
};

type Props = { client?: Client; onSaved: () => void; onCancel: () => void };

function ClientForm({ client, onSaved, onCancel }: Props) {
  const [data, setData] = useState({
    name: client?.name ?? '',
    contact_type: client?.contact_type ?? 'whatsapp',
    contact: client?.contact ?? '',
    notes: client?.notes ?? '',
    archived: client?.archived ?? false,
  });
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  async function save() {
    setSending(true);
    try {
      await api(client ? `/clients/${client.id}` : '/clients', client ? 'PUT' : 'POST', data);
      onSaved();
    } catch (e) {
      setError((e as Error).message);
      setSending(false);
    }
  }

  return (
    <form
      className="client-form"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <h2>{client ? 'Editar cliente' : 'Nuevo cliente'}</h2>
      <label>
        Nombre
        <input value={data.name} maxLength={100} required autoFocus
          onChange={(e) => setData({ ...data, name: e.target.value })} />
      </label>
      <label>
        Medio
        <select value={data.contact_type}
          onChange={(e) => setData({ ...data, contact_type: e.target.value })}>
          <option value="whatsapp">WhatsApp</option>
          <option value="instagram">Instagram</option>
          <option value="email">Email</option>
          <option value="otro">Otro</option>
        </select>
      </label>
      <label>
        Contacto
        <input value={data.contact} maxLength={100} required
          onChange={(e) => setData({ ...data, contact: e.target.value })} />
      </label>
      <label>
        Notas
        <textarea value={data.notes} maxLength={1000} rows={3}
          onChange={(e) => setData({ ...data, notes: e.target.value })} />
      </label>
      {error && <p role="alert">{error}</p>}
      <div>
        <button disabled={sending}>Guardar</button>{' '}
        <button type="button" onClick={onCancel}>Cancelar</button>
      </div>
    </form>
  );
}

export default ClientForm;