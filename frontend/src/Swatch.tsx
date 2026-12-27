export type Color = { id: number; name: string; hex: string; PLA: number; PETG: number };

function Swatch({ hex }: { hex: string }) {
  return <span className="swatch" style={{ background: hex }} />;
}

export default Swatch;