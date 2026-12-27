import { useEffect, useState } from 'react';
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
    filaments: { label: string; grams: number; price_per_kg: number }[];
  };
  result: CostResult;
};

function CalculationHistory({ version }: { version: number }) {
  const [items, setItems] = useState<Calculation[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api<Calculation[]>('/calculations')
      .then(setItems)
      .catch((e: Error) => setError(e.message));
  }, [version]);

  return (
    <>
      <h2>Cálculos guardados</h2>
      {error && <p role="alert">{error}</p>}
      <table>
        <thead>
          <tr><th>Fecha</th><th>Nombre</th><th>Precio</th><th>Ganancia</th><th>Detalle</th></tr>
        </thead>
        <tbody>
          {items.map(({ id, name, created_at, input, result }) => (
            <tr key={id}>
              <td>{new Date(created_at).toLocaleDateString('es-AR')}</td>
              <td>{name}</td>
              <td>{money(input.my_price ?? result.suggested_price)}</td>
              <td>{money(result.profit)}</td>
              <td>
                <details>
                  <summary>Ver</summary>
                  <div>{input.printer_name} · {input.print_hours.toFixed(2)} h · ×{input.multiplier}</div>
                  {input.filaments.map((f, i) => (
                    <div key={i}>{f.label}: {f.grams} g a {money(f.price_per_kg)}/kg</div>
                  ))}
                  <div>Costo de impresión: {money(result.print_cost)}</div>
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