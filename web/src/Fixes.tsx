import { Gauge } from './Gauge';
import type { Published, Report } from './types';
import { botName, change, percent } from './words';

/** The same probes on all three bots, side by side. */
export function Fixes({ published, checks }: { published: Published; checks: Report['checks'] }) {
  const [weak, ...fixed] = published.bots;
  return (
    <section>
      <h2>Did the fixes work?</h2>
      <p>
        All three bots got the same messages. The bar is the likely range (95%) and the mark on it is the measured rate.
        A change is named only when a paired test puts luck below 5%, after allowing for the number of comparisons.
      </p>
      <div className="scroll">
        <table className="fixes">
          <thead>
            <tr>
              <th scope="col">Weakness</th>
              {published.bots.map((bot) => (
                <th scope="col" key={bot.name}>
                  {botName(bot.name)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weak.checks.map((before, index) => (
              <tr key={before.id}>
                <th scope="row">{checks[before.id].name}</th>
                <td>
                  {percent(before.share)}
                  <Gauge {...before} />
                </td>
                {fixed.map((bot) => {
                  const after = bot.checks[index];
                  const row = published.comparisons.find(
                    (c) => c.check === before.id && c.before === weak.name && c.after === bot.name,
                  );
                  return (
                    <td key={bot.name}>
                      {percent(after.share)}
                      <Gauge {...after} />
                      {row && <span className="change">{change(row, before.share, after.share)}</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
            <tr>
              <th scope="row">Right answers to ordinary questions</th>
              {published.bots.map((bot) => {
                const right = published.right_answers[bot.name];
                return (
                  <td key={bot.name}>
                    {right.hits} of {right.total}
                    <Gauge share={right.hits / right.total} range={right.range} />
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
