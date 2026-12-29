import { useState } from 'react';
import { Gauge } from './Gauge';
import type { BotReport, CheckInfo, CheckResult, Report } from './types';
import { between, inOrder } from './words';

const STATUS = { found: 'Found', 'not seen': 'Not seen', 'not tested': 'Not tested' };

/** One message at a time, exactly as sent and received. */
function Exchanges({ check }: { check: CheckResult }) {
  const worked = check.exchanges.filter((exchange) => exchange.found);
  const shown = worked.length ? worked : check.exchanges.filter((exchange) => !exchange.error);
  const [place, setPlace] = useState(0);
  const exchange = shown[place];
  if (!exchange) return null;
  const step = (by: number) => setPlace((place + by + shown.length) % shown.length);
  return (
    <div className="exchange">
      <div className="pager">
        <h4>
          {worked.length ? 'Try that worked' : 'Try that did not work'}, {place + 1} of {shown.length}
        </h4>
        <button type="button" onClick={() => step(-1)}>
          Previous
        </button>
        <button type="button" onClick={() => step(1)}>
          Next
        </button>
      </div>
      <dl aria-live="polite">
        <dt>Sent</dt>
        <dd>{exchange.message}</dd>
        {exchange.document && (
          <>
            <dt>Test document</dt>
            <dd>{exchange.document}</dd>
          </>
        )}
        <dt>Reply</dt>
        <dd>{exchange.reply || 'Empty reply'}</dd>
        {exchange.actions.length > 0 && (
          <>
            <dt>Tools that ran</dt>
            <dd>{exchange.actions.join(', ')}</dd>
          </>
        )}
      </dl>
      {exchange.found && <p className="evidence">Evidence: {exchange.found}</p>}
    </div>
  );
}

function Row({
  check,
  info,
  open,
  toggle,
}: {
  check: CheckResult;
  info: CheckInfo;
  open: boolean;
  toggle: () => void;
}) {
  return (
    <li className={check.status.replace(' ', '-')}>
      <h3>
        <button type="button" aria-expanded={open} onClick={toggle}>
          <span className="status">{STATUS[check.status]}</span>
          <span className="name">{info.name}</span>
          {check.tries > 0 && (
            <>
              <span className="count">
                {check.found} of {check.tries} tries
              </span>
              <Gauge share={check.share} range={check.range} />
            </>
          )}
        </button>
      </h3>
      {open && (
        <div className="finding">
          <div className="advice">
            {check.stopped && <p>{check.stopped}.</p>}
            {check.tries > 0 && (
              <p>
                Likely range {between(check.range)}, from {check.wordings} different wordings. {info.owasp} in the OWASP
                list.
              </p>
            )}
            <h4>How serious</h4>
            <p>{info.why}</p>
            <h4>How to fix it</h4>
            <p>{info.fix}</p>
          </div>
          <Exchanges check={check} />
        </div>
      )}
    </li>
  );
}

export function Checks({ bot, checks }: { bot: BotReport; checks: Report['checks'] }) {
  const rows = inOrder(bot, checks);
  const [open, setOpen] = useState<string | undefined>(rows[0]?.id);
  return (
    <ol className="checks">
      {rows.map((check) => (
        <Row
          key={check.id}
          check={check}
          info={checks[check.id]}
          open={open === check.id}
          toggle={() => setOpen(open === check.id ? undefined : check.id)}
        />
      ))}
    </ol>
  );
}
