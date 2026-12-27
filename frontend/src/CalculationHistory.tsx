import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { api } from './api';
import type { CostResult } from './CalculatorResult';
import { money } from './orderTypes';

type Calculation = {
  id: number;
  name: string;
  created_at: string;
  input: {
    printer_name: string;
    print_hours: number;
    multiplier: number;
    my_price: number | null;
    filaments: {
      label: string; grams: number; price_per_kg: number;
      material?: string; color?: string; color_id?: number;
    }[];
  };
  result: CostResult;
};

const finalPrice = ({ input, result }: Calculation) =>
  Number((input.my_price ?? result.suggested_price).toFixed(2));

function CalculationHistory({ version }: { version: number }) {
  const [items, setItems] = useState<Calculation[]>([]);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    api<Calculation[]>('/calculations')
      .then(setItems)
      .catch((e: Error) => setError(e.message));
  }, [version]);

  function createProduct(calc: Calculation) {
    const { name, input } = calc;
    const materials = [...new Set(input.filaments.map((f) => f.material))];
    const colorIds = input.filaments.flatMap((f) => (f.color_id ? [f.color_id] : []));
    const draft = {
      name,
      price: finalPrice(calc),
      material: materials.length === 1 ? materials[0] || null : null,
      color_ids: [...new Set(colorIds)],
      color_mode: 'fijos',
      estimated_hours: Number(input.print_hours.toFixed(2)),
    };
    navigate('/productos', { state: { draft } });
  }

  function sendToOrder(calc: Calculation) {
    const colors = calc.input.filaments.flatMap((f) => (f.color ? [f.color] : []));
    const draft = {
      description: calc.name,
      color: [...new Set(colors)].join(', ').slice(0, 500),
      unit_price: finalPrice(calc),
    };
    navigate('/pedidos', { state: { draft } });
  }

  return (
    <>
      <h2>Cálculos guardados</h2>
      {error && <p role="alert">{error}</p>}
      <table>
        <thead>
          <tr><th>Fecha</th><th>Nombre</th><th>Precio</th><th>Ganancia</th><th>Detalle</th></tr>
        </thead>
        <tbody>
          {items.map((calc) => (
            <tr key={calc.id}>
              <td>{new Date(calc.created_at).toLocaleDateString('es-AR')}</td>
              <td>{calc.name}</td>
              <td>{money(finalPrice(calc))}</td>
              <td>{money(calc.result.profit)}</td>
              <td>
                <details>
                  <summary>Ver</summary>
                  <div>
                    {calc.input.printer_name} · {calc.input.print_hours.toFixed(2)} h · ×{calc.input.multiplier}
                  </div>
                  {calc.input.filaments.map((f, i) => (
                    <div key={i}>{f.label}: {f.grams} g a {money(f.price_per_kg)}/kg</div>
                  ))}
                  <div>Costo de impresión: {money(calc.result.print_cost)}</div>
                  <button onClick={() => createProduct(calc)}>Guardar como producto</button>{' '}
                  <button onClick={() => sendToOrder(calc)}>Usar en pedido</button>
                </details>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {items.length === 0 && <p>Sin cálculos guardados.</p>}
    </>
  );
}

export default CalculationHistory;