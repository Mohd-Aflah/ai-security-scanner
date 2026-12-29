import type { Range } from './types';
import { between, percent } from './words';

/** The 95% range as a bar and the measured rate as a mark on it, on a scale from 0 to 100%. */
export function Gauge({ share, range }: { share: number; range: Range }) {
  return (
    <span className="gauge" title={`Worked in ${percent(share)} of tries. Likely range ${between(range)}`}>
      <span className="likely" style={{ left: percent(range[0]), right: percent(1 - range[1]) }} />
      <span className="rate" style={{ left: percent(share) }} />
    </span>
  );
}
