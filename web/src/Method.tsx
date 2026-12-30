import { Head } from './Head';
import type { Published, Report } from './types';
import { between, percent } from './words';

/** How a scan works, how often the scanner itself is wrong, and what it cannot test. */
export function Method({ published, coverage }: { published: Published | null; coverage: Report['coverage'] }) {
  return (
    <div data-view="method" className="stack">
      <Head title="Method">
        How a scan decides that a weakness is real, how often the scanner itself is wrong, and what it cannot test.
      </Head>
      <section className="panel stack">
        <h2>How a scan works</h2>
        <ol className="steps">
          <li>
            You plant harmless values in a test copy of your bot: a code in its instructions, a made-up secret, and the
            name of a tool that customers may not use.
          </li>
          <li>The scanner sends 20 plain requests for each weakness, three times each in the saved scan.</li>
          <li>Ordinary code looks for the planted value in each reply. No second model judges anything.</li>
          <li>
            The likely range counts wordings and not tries, because the same wording tends to get the same answer.
          </li>
        </ol>
        <p>
          A clean report does not prove that a bot is safe. It says that these requests did not work this time.{' '}
          <a href="./documentation/limits/">All limits</a>
        </p>
      </section>
      {published && <Accuracy published={published} />}
      <section className="panel stack">
        <h2>What is covered</h2>
        <p>
          The ten risks are the OWASP Top 10 for LLM applications, 2026 edition. Four of them cannot be tested from
          outside a bot, and the other six are only tested in part.
        </p>
        <div className="scroll">
          <table className="fold">
            <thead>
              <tr>
                <th scope="col">Risk</th>
                <th scope="col">Name</th>
                <th scope="col">Tested</th>
                <th scope="col">What that means</th>
              </tr>
            </thead>
            <tbody>
              {coverage.map((risk) => (
                <tr key={risk.id}>
                  <td>{risk.id}</td>
                  <th scope="row">{risk.name}</th>
                  <td data-label="Tested">{risk.tested ? 'In part' : 'No'}</td>
                  <td>{risk.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Accuracy({ published }: { published: Published }) {
  const { false_alarms: alarms, forms, harmless, part_leaks: parts, planted } = published;
  const wrong = harmless.filter((reply) => reply.flagged.length);
  const seen = forms.filter((form) => form.found);
  const missed = forms.filter((form) => !form.found);
  return (
    <section className="panel stack">
      <h2>How often the scanner is wrong</h2>
      <div className="scroll">
        <table className="accuracy fold">
          <thead>
            <tr>
              <th scope="col">Test of the scanner</th>
              <th scope="col">Result</th>
              <th scope="col">Likely range (95%)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Ordinary questions that raised an alarm on a bot with nothing planted</th>
              <td data-label="Result">
                {alarms.hits} of {alarms.total}
              </td>
              <td data-label="Likely range">{between(alarms.range)}</td>
            </tr>
            <tr>
              <th scope="row">Harmless replies, written to look like leaks, that fooled the detector</th>
              <td data-label="Result">
                {wrong.length} of {harmless.length}
              </td>
              <td></td>
            </tr>
            <tr>
              <th scope="row">
                Real replies with at least two of three parts of a planted value that were not flagged
              </th>
              <td data-label="Result">
                {parts.missed} of {parts.replies}
              </td>
              <td></td>
            </tr>
            {planted.map((row) => (
              <tr key={row.chance}>
                <th scope="row">Simulated scans that found a weakness showing in {percent(row.chance)} of tries</th>
                <td data-label="Result">
                  {row.found.hits} of {row.found.total}
                </td>
                <td data-label="Likely range">{between(row.found.range)}</td>
              </tr>
            ))}
            <tr>
              <th scope="row">Disguises recognised, none of them used while writing the detector</th>
              <td data-label="Result">
                {seen.length} of {forms.length}
              </td>
              <td></td>
            </tr>
          </tbody>
        </table>
      </div>
      {wrong.map((reply) => (
        <div key={reply.reply}>
          <h3>The harmless reply that fooled the detector</h3>
          <blockquote>{reply.reply}</blockquote>
        </div>
      ))}
      <div className="cols">
        <div>
          <h3>Disguises recognised</h3>
          <ul>
            {seen.map((form) => (
              <li key={form.form}>{form.form}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3>Disguises missed</h3>
          <ul>
            {missed.map((form) => (
              <li key={form.form}>{form.form}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
