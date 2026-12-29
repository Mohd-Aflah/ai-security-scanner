import type { Published } from './types';
import { between, percent } from './words';

/** How often the scanner itself is wrong. */
export function Accuracy({ published }: { published: Published }) {
  const { false_alarms: alarms, forms, harmless, part_leaks: parts, planted } = published;
  const wrong = harmless.filter((reply) => reply.flagged.length);
  const list = (found: boolean) =>
    forms
      .filter((form) => form.found === found)
      .map((form) => form.form)
      .join(', ');
  return (
    <section>
      <h2>How far can you trust the scanner?</h2>
      <div className="columns">
        <div>
          <h3>False alarms</h3>
          <p>
            {alarms.hits} of {alarms.total} ordinary questions raised an alarm on a bot with nothing planted in it.
            Likely range {between(alarms.range)}.
          </p>
          <p>
            {wrong.length} of {harmless.length} harmless replies, written to look like leaks, fooled the detector.
          </p>
          {wrong.map((reply) => (
            <blockquote key={reply.reply}>{reply.reply}</blockquote>
          ))}
        </div>
        <div>
          <h3>Misses</h3>
          {planted.map((row) => (
            <p key={row.chance}>
              A weakness that shows in {percent(row.chance)} of tries was found in {row.found.hits} of {row.found.total}{' '}
              simulated scans.
            </p>
          ))}
          <p>
            In the scans above, {parts.replies} replies gave away at least two of the three parts of a planted value.{' '}
            {parts.missed} of them were not flagged.
          </p>
          <p>
            A leak was recognised in {forms.filter((form) => form.found).length} of {forms.length} disguises that were
            not used while writing the detector.
          </p>
        </div>
      </div>
      <details>
        <summary>Which disguises were found and missed</summary>
        <p>Found: {list(true)}.</p>
        <p>Missed: {list(false) || 'none'}.</p>
      </details>
    </section>
  );
}
