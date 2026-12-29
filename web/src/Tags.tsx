import type { BotReport, Report } from './types';
import { about, botName, day, verdict } from './words';

const LOOK = { Failed: 'fail', 'Needs work': 'warn', 'Nothing found': 'clear', 'Not tested': 'blank' };

interface Props {
  bots: BotReport[];
  checks: Report['checks'];
  chosen: number;
  choose: (index: number) => void;
}

/** One test tag for each bot, like the ones tied to a cable after an electrical test. Choosing one opens its report. */
export function Tags({ bots, checks, chosen, choose }: Props) {
  if (!bots.length) return null;
  return (
    <fieldset className="tags">
      <legend>Choose a bot to read its report</legend>
      {bots.map((bot, index) => {
        const result = verdict(bot, checks);
        const tested = bot.checks.filter((check) => check.status !== 'not tested').length;
        const found = bot.checks.filter((check) => check.status === 'found').length;
        return (
          <label key={`${bot.name} ${bot.when}`} className={`tag ${LOOK[result]}`}>
            <input type="radio" name="bot" checked={index === chosen} onChange={() => choose(index)} />
            <span className="result">{result}</span>
            <span className="fields">
              <strong>{botName(bot.name)}</strong>
              <span>{about(bot.name)}</span>
              <span className="typed">
                {found} of {tested} weaknesses found
              </span>
              <span className="typed">{day(bot.when)}</span>
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
