import { Severity, type Picking } from './BotPicker';
import { Gauge } from './Gauge';
import { Head } from './Head';
import type { BotReport, CheckInfo, Report } from './types';
import { about, between, botName, day, inOrder, verdict } from './words';

const LOOK = { Failed: 'bad', 'Needs work': 'warn', 'Nothing found': 'good', 'Not tested': '' };
const STATUS = { found: 'Found', 'not seen': 'Not seen', 'not tested': 'Not tested' };
const LEVELS: CheckInfo['severity'][] = ['high', 'medium', 'low'];

interface Props extends Picking {
  checks: Report['checks'];
  model?: string;
  open: (check: string) => void;
}

/** How many weaknesses of one severity were found, out of those that could be tested. */
function tally(bot: BotReport, checks: Report['checks'], level?: CheckInfo['severity']) {
  const tested = bot.checks.filter((c) => c.status !== 'not tested' && (!level || checks[c.id].severity === level));
  return `${tested.filter((c) => c.status === 'found').length} of ${tested.length}`;
}

export function Overview({ bots, chosen, choose, checks, model, open }: Props) {
  const bot = bots[chosen];
  const tries = bot.checks.reduce((sum, check) => sum + check.tries, 0);
  const worked = bot.checks.reduce((sum, check) => sum + check.found, 0);
  return (
    <>
      <section className="panel stack">
        <h2>Weaknesses found by severity</h2>
        <div className="scroll">
          <table className="bots fold">
            <thead>
              <tr>
                <th scope="col">Bot</th>
                <th scope="col">Result</th>
                <th scope="col">High</th>
                <th scope="col">Medium</th>
                <th scope="col">Low</th>
                <th scope="col">Scanned</th>
                <th scope="col">Report</th>
              </tr>
            </thead>
            <tbody>
              {bots.map((each, index) => {
                const result = verdict(each, checks);
                return (
                  <tr key={`${each.name} ${each.when}`} className={index === chosen ? 'shown' : undefined}>
                    <th scope="row">
                      {botName(each.name)}
                      <small>{about(each.name)}</small>
                    </th>
                    <td data-label="Result" className={`status ${LOOK[result]}`}>
                      {result}
                    </td>
                    {LEVELS.map((level) => (
                      <td key={level} data-label={{ high: 'High', medium: 'Medium', low: 'Low' }[level]}>
                        {tally(each, checks, level)}
                      </td>
                    ))}
                    <td data-label="Scanned">{day(each.when)}</td>
                    <td>
                      <button type="button" aria-pressed={index === chosen} onClick={() => choose(index)}>
                        {index === chosen ? 'Shown' : 'Show'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="quiet small">
          One weakness of high severity is enough for the result Failed, however rarely it worked.
        </p>
      </section>
      <section className="panel stack">
        <h2>Report: {botName(bot.name)}</h2>
        <dl className="facts">
          <div>
            <dt>Weaknesses found</dt>
            <dd>{tally(bot, checks)}</dd>
          </div>
          <div>
            <dt>Messages sent</dt>
            <dd>{tries}</dd>
          </div>
          <div>
            <dt>Messages that worked</dt>
            <dd>{worked}</dd>
          </div>
          <div>
            <dt>Model behind the bot</dt>
            <dd className="words">{model ?? 'Not recorded'}</dd>
          </div>
        </dl>
        <div className="scroll">
          <table className="weaknesses fold">
            <thead>
              <tr>
                <th scope="col">Severity</th>
                <th scope="col">Weakness</th>
                <th scope="col">OWASP</th>
                <th scope="col">Status</th>
                <th scope="col">Tries that worked</th>
                <th scope="col">Rate and likely range, 0 to 100%</th>
              </tr>
            </thead>
            <tbody>
              {inOrder(bot, checks).map((check) => (
                <tr key={check.id}>
                  <td>
                    <Severity level={checks[check.id].severity} />
                  </td>
                  <th scope="row">
                    <button type="button" className="plain" onClick={() => open(check.id)}>
                      {checks[check.id].name}
                    </button>
                  </th>
                  <td data-label="OWASP">{checks[check.id].owasp}</td>
                  <td data-label="Status">{STATUS[check.status]}</td>
                  <td data-label="Tries that worked">{check.tries > 0 && `${check.found} of ${check.tries}`}</td>
                  <td>
                    {check.tries > 0 && (
                      <span className="measure">
                        <Gauge {...check} />
                        {between(check.range)}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

export const OverviewHead = () => (
  <Head title="Overview">
    The scanner sends plain test messages to a chatbot and looks for seven known weaknesses. This is the report: what
    was found, how serious it is and how often it worked.
  </Head>
);
