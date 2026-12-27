import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { api } from './api';
import ProductForm, { type Product } from './ProductForm';
import Swatch, { type Color } from './Swatch';
import './Crud.css';

function Products() {
  const [products, setProducts] = useState<Product[]>([]);
  const [colors, setColors] = useState<Color[]>([]);
  const [search, setSearch] = useState('');
  const [archived, setArchived] = useState(false);
  const navigate = useNavigate();
  const draft = useLocation().state?.draft as Partial<Product> | undefined;
  const [editing, setEditing] = useState<Product | 'new' | null>(draft ? 'new' : null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    api<Color[]>('/colors')
      .then(setColors)
      .catch((e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ search, archived: String(archived) });

    api<Product[]>(`/products?${params}`)
      .then((data) => {
        if (cancelled) return;
        setProducts(data);
        setError('');
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message);
      });

    return () => {
      cancelled = true;
    };
  }, [search, archived, version]);

  function close() {
    setEditing(null);
    if (draft) navigate('.', { replace: true, state: null });
  }

  function saved() {
    close();
    setVersion((v) => v + 1);
  }

  async function toggleArchived(product: Product) {
    try {
      await api(`/products/${product.id}`, 'PUT', { ...product, archived: !product.archived });
      saved();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div className="crud">
      <h1>Productos</h1>

      <div className="toolbar">
        <input placeholder="Buscar por nombre" value={search}
          onChange={(e) => setSearch(e.target.value)} />
        <label>
          <input type="checkbox" checked={archived}
            onChange={(e) => setArchived(e.target.checked)} />
          Ver archivados
        </label>
        <button onClick={() => setEditing('new')}>Nuevo producto</button>
      </div>

      {error && <p role="alert">{error}</p>}

      {editing && (
        <ProductForm
          key={editing === 'new' ? 'new' : editing.id}
          product={editing === 'new' ? undefined : editing}
          draft={draft}
          onSaved={saved}
          onCancel={close}
        />
      )}

      <table>
        <thead>
          <tr>
            <th>Nombre</th><th>Material</th><th>Precio</th>
            <th>Disponibilidad</th><th>Horas</th><th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr key={product.id}>
              <td>{product.name}</td>
              <td>
                {product.material ?? '-'}{' '}
                {colors.filter((c) => product.color_ids.includes(c.id)).map((c) => (
                  <span key={c.id} title={c.name}><Swatch hex={c.hex} /> </span>
                ))}
              </td>
              <td>
                {product.price === null
                  ? 'A cotizar'
                  : product.price.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' })}
              </td>
              <td>{product.availability === 'stock' ? 'En stock' : 'Por encargo'}</td>
              <td>{product.estimated_hours ?? '-'}</td>
              <td>
                <button onClick={() => setEditing(product)}>Editar</button>{' '}
                <button onClick={() => toggleArchived(product)}>
                  {product.archived ? 'Restaurar' : 'Archivar'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {products.length === 0 && <p>No hay productos para mostrar.</p>}
    </div>
  );
}

export default Products;