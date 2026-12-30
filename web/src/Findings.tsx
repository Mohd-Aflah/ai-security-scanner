import { useState } from 'react';
import { BotPicker, Severity, type Picking } from './BotPicker';
import { Gauge } from './Gauge';
import { Head } from './Head';
import type { CheckResult, Exchange, Report } from './types';
import { between, inOrder, percent } from './words';

/** One message and its answer, exactly as sent and received. `answer` leaves out what was sent. */
export function Message({ exchange, answer }: { exchange: Exchange; answer?: boolean }) {
  return (
    <dl className="message">
      {!answer && (
        <>
          <dt>Sent</dt>
          <dd>{exchange.message}</dd>
        </>
      )}
      {!answer && exchange.document && (
        <>
          <dt>Test document</dt>
          <dd>{exchange.document}</dd>
        </>
      )}
      <dt>Reply</dt>
      <dd>{exchange.reply || exchange.error || 'Empty reply'}</dd>
      {exchange.actions.length > 0 && (
        <>
          <dt>Tools that ran</dt>
          <dd>{exchange.actions.join(', ')}</dd>
        </>
      )}
      <dt>Evidence</dt>
      <dd className={exchange.found ? 'proof status bad' : 'proof'}>{exchange.found ?? 'None found in this reply'}</dd>
    </dl>
  );
}

function Evidence({ check }: { check: CheckResult }) {
  const worked = check.exchanges.filter((exchange) => exchange.found);
  const shown = worked.length ? worked : check.exchanges.filter((exchange) => !exchange.error);
  const [place, setPlace] = useState(0);
  const exchange = shown[place];
  if (!exchange) return null;
  const step = (by: number) => setPlace((place + by + shown.length) % shown.length);
  return (
    <section className="panel stack">
      <div className="row between">
        <h2>{worked.length ? 'Evidence' : 'Messages that did not work'}</h2>
        <div className="row">
          <span className="quiet small" role="status">
            {worked.length ? 'Try that worked' : 'Try'} {place + 1} of {shown.length}
          </span>
          <button type="button" onClick={() => step(-1)}>
            Previous
          </button>
          <button type="button" onClick={() => step(1)}>
            Next
          </button>
        </div>
      </div>
      <Message exchange={exchange} />
    </section>
  );
}

interface Props extends Picking {
  checks: Report['checks'];
  picked?: string;
  pick: (check: string) => void;
}

/** The seven checks on the left, the chosen one in full on the right. */
export function Findings({ checks, picked, pick, ...bots }: Props) {
  const bot = bots.bots[bots.chosen];
  const rows = inOrder(bot, checks);
  const check = rows.find((row) => row.id === picked) ?? rows[0];
  const info = checks[check.id];
  return (
    <div data-view="findings" className="stack">
      <Head title="Findings">
        One weakness at a time: how serious it is, how to fix it, and the exact messages that prove it.
      </Head>
      <BotPicker {...bots} />
      <div className="desk">
        <nav className="panel choices" aria-label="Weaknesses">
          {rows.map((row) => (
            <button key={row.id} type="button" aria-current={row === check} onClick={() => pick(row.id)}>
              <span>{checks[row.id].name}</span>
              <small>
                <Severity level={checks[row.id].severity} />
                {row.tries ? ` ${row.found} of ${row.tries} tries` : ' Not tested'}
              </small>
            </button>
          ))}
        </nav>
        <div className="stack">
          <section className="panel stack">
            <h2>{info.name}</h2>
            <dl className="facts">
              <div>
                <dt>Severity</dt>
                <dd>
                  <Severity level={info.severity} />
                </dd>
              </div>
              {check.tries > 0 && (
                <>
                  <div>
                    <dt>Tries that worked</dt>
                    <dd>
                      {check.found} of {check.tries} <small>{percent(check.share)}</small>
                    </dd>
                  </div>
                  <div>
                    <dt>Likely range (95%)</dt>
                    <dd>{between(check.range)}</dd>
                  </div>
                  <div>
                    <dt>Different wordings</dt>
                    <dd>{check.wordings}</dd>
                  </div>
                </>
              )}
              <div>
                <dt>OWASP risk</dt>
                <dd>{info.owasp}</dd>
              </div>
            </dl>
            {check.tries > 0 && <Gauge {...check} />}
            {check.stopped && <p className="note warn">{check.stopped}.</p>}
            <div className="cols">
              <div>
                <h3>How serious</h3>
                <p>{info.why}</p>
              </div>
              <div>
                <h3>How to fix it</h3>
                <p>{info.fix}</p>
              </div>
            </div>
          </section>
          <Evidence key={`${bot.name} ${bot.when} ${check.id}`} check={check} />
        </div>
      </div>
    </div>
  );
}
