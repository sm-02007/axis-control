import type { Color } from './Swatch';
export const STATUS: Record<string, string> = {
  presupuestado: 'Presupuestado',
  confirmado: 'Confirmado',
  en_produccion: 'En producción',
  listo: 'Listo',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
};

export type Item = {
  product_id: number | null;
  description: string;
  quantity: number;
  unit_price: number;
  color: string;
};

export type Order = {
  id: number;
  client_id: number;
  client_name: string;
  status: string;
  due_date: string | null;
  notes: string;
  next_statuses: string[];
  items: Item[];
  history: { status: string; created_at: string; username: string }[];
};

export const money = (value: number) =>
  value.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });

export const date = (value: string | null) =>
  value ? value.split('-').reverse().join('/') : '-';

export function stock(color: Color, material: string | null) {
  const grams = material === 'PLA' || material === 'PETG' ? color[material] : color.PLA + color.PETG;
  return grams < 200 ? `${grams} g · reponer` : `${grams} g`;
}