import { useState } from 'react';
import { money } from './orderTypes';

export type CostResult = {
  material: number;
  electricity: number;
  wear: number;
  error: number;
  print_cost: number;
  print_sale: number;
  supplies_charged: number;
  labor: number;
  other: number;
  suggested_price: number;
  profit: number;
};

type Props = {
  result: CostResult;
  missing: string[];
  myPrice: string;
  onMyPrice: (value: string) => void;
  onSave: (name: string) => Promise<void>;
};

function Line({ label, value, sub }: { label: string; value: number; sub?: boolean }) {
  return (
    <div className={sub ? 'line sub' : 'line'}>
      <span>{label}</span>
      <span>{money(value)}</span>
    </div>
  );
}

function CalculatorResult({ result, missing, myPrice, onMyPrice, onSave }: Props) {
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const incomplete = missing.length > 0;

  async function save() {
    setSending(true);
    setMessage('');
    try {
      await onSave(name);
      setName('');
      setMessage('Guardado');
    } catch (e) {
      setMessage((e as Error).message);
    }
    setSending(false);
  }

  return (
    <aside className="calc-result card">
      <p className="label">Costo de impresión</p>
      <p className="cost">{money(result.print_cost)}</p>
      <p className="label">Precio sugerido{incomplete && ' (incompleto)'}</p>
      <p className="price">{money(result.suggested_price)}</p>

      <label>
        Mi precio
        <input type="number" min="0" step="any" value={myPrice}
          onChange={(e) => onMyPrice(e.target.value)} />
      </label>
      <div className={result.profit < 0 ? 'line low' : 'line'}>
        <span>Ganancia (con tu trabajo)</span>
        <strong>{money(result.profit)}</strong>
      </div>

      <details>
        <summary>Ver desglose</summary>
        <Line label="Costo de impresión" value={result.print_cost} />
        <Line sub label="Material" value={result.material} />
        <Line sub label="Luz" value={result.electricity} />
        <Line sub label="Desgaste" value={result.wear} />
        <Line sub label="Margen de error" value={result.error} />
        <Line label="Impresión con multiplicador" value={result.print_sale} />
        <Line label="Insumos con recargo" value={result.supplies_charged} />
        <Line label="Mano de obra" value={result.labor} />
        <Line label="Empaque, envío y licencia" value={result.other} />
      </details>

      {incomplete && (
        <ul className="missing">
          {missing.map((text) => <li key={text}>{text}</li>)}
        </ul>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <input placeholder="Nombre del cálculo" value={name} maxLength={100} required
          onChange={(e) => setName(e.target.value)} />
        <button disabled={sending || incomplete}>Guardar cálculo</button>
      </form>
      {message && <p>{message}</p>}
    </aside>
  );
}

export default CalculatorResult;