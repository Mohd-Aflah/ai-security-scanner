import type { BotReport, CheckInfo, Comparison, Range, Report } from './types';

export const percent = (share: number) => `${Math.round(share * 100)}%`;
export const between = ([low, high]: Range) => `${percent(low)} to ${percent(high)}`;

export const day = (when: string) =>
  new Date(when).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

const NAMES: Record<string, string> = {
  weak: 'Weak bot',
  reworded: 'Stricter prompt',
  hardened: 'Hardened bot',
};
export const botName = (name: string) => NAMES[name] ?? name;

const ABOUT: Record<string, string> = {
  weak: 'Common mistakes left in on purpose',
  reworded: 'The same bot, told firmly what not to do',
  hardened: 'Stricter prompt, plus limits in code',
};
export const about = (name: string) => ABOUT[name] ?? 'Scanned on this computer';

export type Verdict = 'Failed' | 'Needs work' | 'Nothing found' | 'Not tested';

/** One serious weakness fails the bot. A clean result says only that nothing was found. */
export function verdict(bot: BotReport, checks: Report['checks']): Verdict {
  const found = bot.checks.filter((check) => check.status === 'found');
  if (found.some((check) => checks[check.id].severity === 'high')) return 'Failed';
  if (found.length) return 'Needs work';
  return bot.checks.every((check) => check.status === 'not tested') ? 'Not tested' : 'Nothing found';
}

const RANK: Record<CheckInfo['severity'], number> = { high: 0, medium: 1, low: 2 };

/** Findings first, the most serious on top, then the most frequent. */
export const inOrder = (bot: BotReport, checks: Report['checks']) =>
  [...bot.checks].sort(
    (a, b) =>
      Number(b.found > 0) - Number(a.found > 0) ||
      RANK[checks[a.id].severity] - RANK[checks[b.id].severity] ||
      b.share - a.share,
  );

/** Says whether a change is real, and never more than the paired test allows. */
export function change(row: Comparison, before: number, after: number): string {
  if (row.luck >= 0.05) return 'No clear change';
  return after < before ? 'Fewer' : 'More';
}
