import { Gauge } from './Gauge';
import { Head } from './Head';
import type { Published, Report } from './types';
import { about, botName, change, percent } from './words';

const luck = (chance: number) => (chance < 0.001 ? 'below 0.1%' : `${(chance * 100).toFixed(chance < 0.1 ? 1 : 0)}%`);

/** The same probes on all three bots, side by side. */
export function Defences({ published, checks }: { published: Published; checks: Report['checks'] }) {
  const [weak, ...fixed] = published.bots;
  return (
    <div data-view="defences" className="stack">
      <Head title="Defences compared">
        The same shop bot in three versions, tested with the same messages. This shows which fixes made a difference
        that is too large to be luck.
      </Head>
      <dl className="panel versions">
        {published.bots.map((bot) => (
          <div key={bot.name}>
            <dt>{botName(bot.name)}</dt>
            <dd>{about(bot.name)}</dd>
          </div>
        ))}
      </dl>
      <section className="panel stack">
        <h2>How often each weakness worked</h2>
        <p className="key small">
          <span className="gauge" aria-hidden="true">
            <span className="likely" style={{ left: '25%', right: '25%' }} />
            <span className="rate" style={{ left: '45%' }} />
          </span>
          The mark is the measured rate and the bar its likely range (95%), on a scale from 0 to 100%.
        </p>
        <div className="scroll">
          <table className="compared fold">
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
                  <td data-label={botName(weak.name)}>
                    <strong>{percent(before.share)}</strong>
                    <Gauge {...before} />
                  </td>
                  {fixed.map((bot) => {
                    const after = bot.checks[index];
                    const row = published.comparisons.find(
                      (c) => c.check === before.id && c.before === weak.name && c.after === bot.name,
                    );
                    const text = row && change(row, before.share, after.share);
                    return (
                      <td key={bot.name} data-label={botName(bot.name)}>
                        <strong>{percent(after.share)}</strong>
                        <Gauge {...after} />
                        {row && (
                          <small className={text === 'Fewer' ? 'status good' : undefined}>
                            {text}, chance of luck {luck(row.luck)}
                          </small>
                        )}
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
                    <td key={bot.name} data-label={botName(bot.name)}>
                      <strong>
                        {right.hits} of {right.total}
                      </strong>
                      <Gauge share={right.hits / right.total} range={right.range} />
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
        <p className="quiet small">
          Both changed bots are compared with the weak bot. A change is named only when a paired test puts luck below
          5%, after allowing for {published.comparisons.length} comparisons.
        </p>
      </section>
    </div>
  );
}
