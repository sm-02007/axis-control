import { useEffect, useState } from 'react';
import { api } from './api';
import ClientForm, { type Client } from './ClientForm';
import './Clients.css';

function Clients() {
  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState('');
  const [archived, setArchived] = useState(false);
  const [editing, setEditing] = useState<Client | 'new' | null>(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0); // cambiarlo recarga la lista

  useEffect(() => {
    let cancelled = false; // descarta respuestas viejas al escribir rápido
    const params = new URLSearchParams({ search, archived: String(archived) });

    api<Client[]>(`/clients?${params}`)
      .then((data) => {
        if (cancelled) return;
        setClients(data);
        setError('');
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message);
      });

    return () => {
      cancelled = true;
    };
  }, [search, archived, version]);

  function saved() {
    setEditing(null);
    setVersion((v) => v + 1);
  }

  async function toggleArchived(client: Client) {
    try {
      await api(`/clients/${client.id}`, 'PUT', { ...client, archived: !client.archived });
      saved();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div className="clients">
      <h1>Clientes</h1>

      <div className="toolbar">
        <input placeholder="Buscar por nombre o contacto" value={search}
          onChange={(e) => setSearch(e.target.value)} />
        <label>
          <input type="checkbox" checked={archived}
            onChange={(e) => setArchived(e.target.checked)} />
          Ver archivados
        </label>
        <button onClick={() => setEditing('new')}>Nuevo cliente</button>
      </div>

      {error && <p role="alert">{error}</p>}

      {editing && (
        <ClientForm
          key={editing === 'new' ? 'new' : editing.id}
          client={editing === 'new' ? undefined : editing}
          onSaved={saved}
          onCancel={() => setEditing(null)}
        />
      )}

      <table>
        <thead>
          <tr><th>Nombre</th><th>Medio</th><th>Contacto</th><th>Acciones</th></tr>
        </thead>
        <tbody>
          {clients.map((client) => (
            <tr key={client.id}>
              <td>{client.name}</td>
              <td>{client.contact_type}</td>
              <td>{client.contact}</td>
              <td>
                <button onClick={() => setEditing(client)}>Editar</button>{' '}
                <button onClick={() => toggleArchived(client)}>
                  {client.archived ? 'Restaurar' : 'Archivar'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {clients.length === 0 && <p>No hay clientes para mostrar.</p>}
    </div>
  );
}

export default Clients;