export type CostInput = {
  print_hours: number;
  watts: number;
  wear_per_hour: number;
  kwh_price: number;
  error_percent: number;
  multiplier: number;
  filaments: { grams: number; price_per_kg: number }[];
  supplies: { pack_price: number; pack_units: number; quantity: number }[];
  supplies_percent: number;
  work_hours: number;
  hourly_rate: number;
  packaging: number;
  shipping: number;
  license_monthly: number;
  license_units: number;
  my_price: number | null;
};

const round = (value: number) => Math.round(value * 100) / 100;

export function calculateCost(d: CostInput) {
  const material = d.filaments.reduce((sum, f) => sum + (f.grams * f.price_per_kg) / 1000, 0);
  const electricity = (d.watts / 1000) * d.print_hours * d.kwh_price;
  const wear = d.wear_per_hour * d.print_hours;
  const error = ((material + electricity + wear) * d.error_percent) / 100;
  const printCost = material + electricity + wear + error;

  const supplies = d.supplies.reduce((sum, s) => sum + (s.pack_price / s.pack_units) * s.quantity, 0);
  const suppliesCharged = supplies * (1 + d.supplies_percent / 100);
  const labor = d.work_hours * d.hourly_rate;
  const license = d.license_monthly / d.license_units;
  const other = d.packaging + d.shipping + license;

  const total = printCost * d.multiplier + suppliesCharged + labor + other;
  const suggested = Math.ceil(round(total) / 100) * 100;
  const price = d.my_price ?? suggested;

  return {
    material: round(material),
    electricity: round(electricity),
    wear: round(wear),
    error: round(error),
    print_cost: round(printCost),
    print_sale: round(printCost * d.multiplier),
    other: round(other),
    supplies: round(supplies),
    supplies_charged: round(suppliesCharged),
    labor: round(labor),
    license: round(license),
    total: round(total),
    suggested_price: suggested,
    profit: round(price - (printCost + supplies + other)), // incluye tu mano de obra
  };
}

export type CostResult = ReturnType<typeof calculateCost>;