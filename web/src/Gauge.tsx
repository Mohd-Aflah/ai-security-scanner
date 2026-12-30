import type { Range } from './types';
import { between, percent } from './words';

/** The 95% range as a bar and the measured rate as a mark on it, on a scale from 0 to 100%. */
export function Gauge({ share, range }: { share: number; range: Range }) {
  const text = `${percent(share)}, likely range ${between(range)}`;
  return (
    <span className="gauge" role="img" aria-label={text} title={text}>
      <span className="likely" style={{ left: percent(range[0]), right: percent(1 - range[1]) }} />
      <span className="rate" style={{ left: percent(share) }} />
    </span>
  );
}
