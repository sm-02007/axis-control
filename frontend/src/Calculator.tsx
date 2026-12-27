import { useEffect, useState } from 'react';
import { api } from './api';
import CalculationHistory from './CalculationHistory';
import CalculatorResult, { type CostResult } from './CalculatorResult';
import { money } from './orderTypes';
import './Crud.css';

type Options = {
  printers: { id: number; name: string }[];
  filaments: { id: number; brand: string; material: string; color: string; price_per_kg: number }[];
  settings: { hourly_rate: number | null };
};

const EMPTY_ROLL = { filament_id: '', grams: '', price_per_kg: '' };
const EMPTY_SUPPLY = { name: '', pack_price: '', pack_units: '1', quantity: '1' };

const EMPTY_RESULT: CostResult = {
  material: 0, electricity: 0, wear: 0, error: 0, print_cost: 0, print_sale: 0,
  supplies_charged: 0, labor: 0, other: 0, suggested_price: 0, profit: 0,
};

const INITIAL = {
  printer_id: '', hours: '', minutes: '', work_hours: '', work_minutes: '',
  packaging: '', shipping: '', license_monthly: '', license_units: '1',
  multiplier: '3', my_price: '',
  filaments: [EMPTY_ROLL],
  supplies: [] as (typeof EMPTY_SUPPLY)[],
};

type Form = typeof INITIAL;

const MULTIPLIERS = [
  [2, 'Alto volumen'], [2.5, 'Volumen medio'], [3, 'Mayorista'],
  [3.5, 'Intermedio'], [4, 'Minorista'], [5, 'Piezas chicas'],
] as const;

const optional = (value: string) => (value === '' ? null : Number(value));

function toBody(f: Form) {
  return {
    printer_id: Number(f.printer_id),
    hours: Number(f.hours),
    minutes: Number(f.minutes),
    work_hours: Number(f.work_hours),
    work_minutes: Number(f.work_minutes),
    packaging: Number(f.packaging),
    shipping: Number(f.shipping),
    license_monthly: Number(f.license_monthly),
    license_units: Number(f.license_units),
    multiplier: Number(f.multiplier),
    my_price: optional(f.my_price),
    filaments: f.filaments.map((r) => ({
      filament_id: Number(r.filament_id),
      grams: Number(r.grams),
      price_per_kg: optional(r.price_per_kg),
    })),
    supplies: f.supplies.map((s) => ({
      name: s.name,
      pack_price: Number(s.pack_price),
      pack_units: Number(s.pack_units),
      quantity: Number(s.quantity),
    })),
  };
}

type FieldProps = { label: string; value: string; onChange: (value: string) => void };

function NumberField({ label, value, onChange }: FieldProps) {
  return (
    <label>
      {label}
      <input type="number" min="0" step="any" value={value}
        onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function Calculator() {
  const [options, setOptions] = useState<Options | null>(null);
  const [form, setForm] = useState(INITIAL);
  const [result, setResult] = useState(EMPTY_RESULT);
  const [missing, setMissing] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const payload = JSON.stringify(toBody(form));

  const set = (changes: Partial<Form>) => setForm((f) => ({ ...f, ...changes }));

  useEffect(() => {
    api<Options>('/calculations/options')
      .then(setOptions)
      .catch((e: Error) => setError(e.message));
  }, []);

  // Recalcula cuando se deja de escribir
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      api<{ result: CostResult; missing: string[] }>('/calculations/preview', 'POST', JSON.parse(payload))
        .then((data) => {
          if (cancelled) return;
          setResult(data.result);
          setMissing(data.missing);
        })
        .catch((e: Error) => {
          if (cancelled) return;
          setResult(EMPTY_RESULT);
          setMissing([e.message]);
        });
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [payload]);

  if (!options) return <p>{error || 'Cargando...'}</p>;

  function changeRoll(index: number, changes: Partial<typeof EMPTY_ROLL>) {
    set({ filaments: form.filaments.map((r, i) => (i === index ? { ...r, ...changes } : r)) });
  }

  function chooseRoll(index: number, id: string) {
    const roll = options!.filaments.find((f) => f.id === Number(id));
    changeRoll(index, { filament_id: id, price_per_kg: roll ? roll.price_per_kg.toFixed(2) : '' });
  }

  function changeSupply(index: number, changes: Partial<typeof EMPTY_SUPPLY>) {
    set({ supplies: form.supplies.map((s, i) => (i === index ? { ...s, ...changes } : s)) });
  }

  async function save(name: string) {
    await api('/calculations', 'POST', { ...JSON.parse(payload), name });
    setVersion((v) => v + 1);
  }

  const rate = options.settings.hourly_rate;

  return (
    <div className="crud">
      <h1>Calculadora</h1>

      <div className="calculator">
        <div className="calc-inputs">
          <section className="card">
            <h2>Impresión</h2>
            <label>
              Impresora
              <select value={form.printer_id} onChange={(e) => set({ printer_id: e.target.value })}>
                <option value="">Elegir...</option>
                {options.printers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </label>
            <div className="item-row">
              <NumberField label="Horas" value={form.hours} onChange={(v) => set({ hours: v })} />
              <NumberField label="Minutos" value={form.minutes} onChange={(v) => set({ minutes: v })} />
            </div>
          </section>

          <section className="card">
            <h2>Filamentos</h2>
            {form.filaments.map((roll, index) => (
              <div className="item-row" key={index}>
                <label>
                  Rollo
                  <select value={roll.filament_id} onChange={(e) => chooseRoll(index, e.target.value)}>
                    <option value="">Elegir...</option>
                    {options.filaments.map((f) => (
                      <option key={f.id} value={f.id}>{f.material} {f.color} ({f.brand}) #{f.id}</option>
                    ))}
                  </select>
                </label>
                <NumberField label="Gramos" value={roll.grams}
                  onChange={(v) => changeRoll(index, { grams: v })} />
                <NumberField label="Precio por kg" value={roll.price_per_kg}
                  onChange={(v) => changeRoll(index, { price_per_kg: v })} />
                {form.filaments.length > 1 && (
                  <button onClick={() => set({ filaments: form.filaments.filter((_, i) => i !== index) })}>
                    Quitar
                  </button>
                )}
              </div>
            ))}
            <div>
              <button onClick={() => set({ filaments: [...form.filaments, EMPTY_ROLL] })}>
                Agregar filamento
              </button>
            </div>
          </section>

          <section className="card">
            <h2>Mano de obra</h2>
            <p>Precio por hora: {rate === null ? 'sin cargar (Configuración)' : money(rate)}</p>
            <div className="item-row">
              <NumberField label="Horas" value={form.work_hours}
                onChange={(v) => set({ work_hours: v })} />
              <NumberField label="Minutos" value={form.work_minutes}
                onChange={(v) => set({ work_minutes: v })} />
            </div>
          </section>

          <details className="card">
            <summary>Insumos</summary>
            {form.supplies.map((supply, index) => (
              <div className="item-row" key={index}>
                <label>
                  Nombre
                  <input value={supply.name} maxLength={100}
                    onChange={(e) => changeSupply(index, { name: e.target.value })} />
                </label>
                <NumberField label="Precio del paquete" value={supply.pack_price}
                  onChange={(v) => changeSupply(index, { pack_price: v })} />
                <NumberField label="Unidades por paquete" value={supply.pack_units}
                  onChange={(v) => changeSupply(index, { pack_units: v })} />
                <NumberField label="Cantidad usada" value={supply.quantity}
                  onChange={(v) => changeSupply(index, { quantity: v })} />
                <button onClick={() => set({ supplies: form.supplies.filter((_, i) => i !== index) })}>
                  Quitar
                </button>
              </div>
            ))}
            <div>
              <button onClick={() => set({ supplies: [...form.supplies, EMPTY_SUPPLY] })}>
                Agregar insumo
              </button>
            </div>
          </details>

          <details className="card">
            <summary>Empaque, envío y licencia</summary>
            <div className="item-row">
              <NumberField label="Empaque" value={form.packaging}
                onChange={(v) => set({ packaging: v })} />
              <NumberField label="Envío" value={form.shipping}
                onChange={(v) => set({ shipping: v })} />
              <NumberField label="Licencia por mes" value={form.license_monthly}
                onChange={(v) => set({ license_monthly: v })} />
              <NumberField label="Unidades por mes" value={form.license_units}
                onChange={(v) => set({ license_units: v })} />
            </div>
          </details>

          <section className="card">
            <h2>Multiplicador</h2>
            <div className="item-row">
              {MULTIPLIERS.map(([value, label]) => (
                <button key={value} title={label}
                  className={Number(form.multiplier) === value ? 'chip selected' : 'chip'}
                  onClick={() => set({ multiplier: String(value) })}>
                  ×{value}
                </button>
              ))}
              <NumberField label="Personalizado" value={form.multiplier}
                onChange={(v) => set({ multiplier: v })} />
            </div>
          </section>
        </div>

        <CalculatorResult result={result} missing={missing} myPrice={form.my_price}
          onMyPrice={(v) => set({ my_price: v })} onSave={save} />
      </div>

      <CalculationHistory version={version} />
    </div>
  );
}

export default Calculator;