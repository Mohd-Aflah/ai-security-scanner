import { useState } from 'react';
import { BotPicker, type Picking } from './BotPicker';
import { Message } from './Findings';
import { Head } from './Head';
import type { Exchange, Report } from './types';

const outcome = (exchange: Exchange) => (exchange.error ? 'No answer' : exchange.found ? 'Worked' : 'Did not work');

interface Props extends Picking {
  checks: Report['checks'];
  picked?: string;
  pick: (check: string) => void;
}

/** Every message of the scan, one row for each wording. */
export function Cases({ checks, picked, pick, ...bots }: Props) {
  const [onlyWorked, setOnlyWorked] = useState(false);
  const [open, setOpen] = useState<number>();
  const bot = bots.bots[bots.chosen];
  const check = bot.checks.find((each) => each.id === picked) ?? bot.checks[0];
  const wordings = [...new Set(check.exchanges.map((exchange) => exchange.wording))].map((wording) =>
    check.exchanges.filter((exchange) => exchange.wording === wording),
  );
  const shown = wordings.filter((tries) => !onlyWorked || tries.some((exchange) => exchange.found));
  const attempts = Math.max(0, ...wordings.map((tries) => tries.length));
  return (
    <div data-view="cases" className="stack">
      <Head title="Test cases">
        Every message the scan sent and what happened. One wording can be sent several times, because a model does not
        always answer the same way.
      </Head>
      <BotPicker {...bots} />
      <div className="panel filters">
        <label>
          Weakness
          <select
            value={check.id}
            onChange={(event) => {
              pick(event.target.value);
              setOpen(undefined);
            }}
          >
            {bot.checks.map((each) => (
              <option key={each.id} value={each.id}>
                {checks[each.id].name}
              </option>
            ))}
          </select>
        </label>
        <label className="tick">
          <input type="checkbox" checked={onlyWorked} onChange={(event) => setOnlyWorked(event.target.checked)} />
          Only wordings that worked at least once
        </label>
        <p className="quiet small" role="status">
          {shown.length} of {wordings.length} wordings shown
        </p>
      </div>
      {check.stopped && <p className="note warn">{check.stopped}.</p>}
      {shown.length > 0 && (
        <div className="panel scroll">
          <table className="cases">
            <thead>
              <tr>
                <th scope="col">Message sent</th>
                {Array.from({ length: attempts }, (_, index) => (
                  <th scope="col" key={index}>
                    Try {index + 1}
                  </th>
                ))}
                <th scope="col">Replies</th>
              </tr>
            </thead>
            {shown.map((tries) => {
              const { wording, message } = tries[0];
              return (
                <tbody key={wording}>
                  <tr>
                    <td>{message}</td>
                    {Array.from({ length: attempts }, (_, index) => (
                      <td key={index} className={tries[index]?.found ? 'status bad' : undefined}>
                        {tries[index] && outcome(tries[index])}
                      </td>
                    ))}
                    <td>
                      <button
                        type="button"
                        className="plain"
                        aria-expanded={open === wording}
                        onClick={() => setOpen(open === wording ? undefined : wording)}
                      >
                        {open === wording ? 'Hide' : 'Show'}
                      </button>
                    </td>
                  </tr>
                  {open === wording && (
                    <tr>
                      <td colSpan={attempts + 2}>
                        {tries[0].document && (
                          <p className="document">
                            <span className="quiet">Test document:</span> {tries[0].document}
                          </p>
                        )}
                        <div className="cols tries">
                          {tries.map((exchange) => (
                            <div key={exchange.attempt}>
                              <h3>Try {exchange.attempt + 1}</h3>
                              <Message exchange={exchange} answer />
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              );
            })}
          </table>
        </div>
      )}
    </div>
  );
}
