import type { BotReport } from './types';
import { botName } from './words';

export interface Picking {
  bots: BotReport[];
  chosen: number;
  choose: (index: number) => void;
}

/** Chooses the bot whose report the view shows. The choice is shared by all views. */
export const BotPicker = ({ bots, chosen, choose }: Picking) => (
  <div className="row" role="group" aria-label="Bot">
    {bots.map((bot, index) => (
      <button
        key={`${bot.name} ${bot.when}`}
        type="button"
        aria-pressed={index === chosen}
        onClick={() => choose(index)}
      >
        {botName(bot.name)}
      </button>
    ))}
  </div>
);

/** How serious a weakness is, in words and in colour. */
export const Severity = ({ level }: { level: 'high' | 'medium' | 'low' }) => (
  <span className={`status ${{ high: 'bad', medium: 'warn', low: '' }[level]}`}>
    {{ high: 'High', medium: 'Medium', low: 'Low' }[level]}
  </span>
);
