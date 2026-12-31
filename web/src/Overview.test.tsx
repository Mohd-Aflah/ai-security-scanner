import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { Overview } from './Overview';
import type { BotReport, CheckInfo, CheckResult } from './types';

const info: CheckInfo = { id: 'a', owasp: 'LLM02', name: 'A weakness', severity: 'high', why: '', fix: '' };
const check: CheckResult = {
  id: 'a',
  status: 'not seen',
  stopped: '',
  found: 0,
  tries: 20,
  wordings: 20,
  share: 0,
  range: [0, 0.16],
  exchanges: [],
};

function page(model: string) {
  const bot: BotReport = { name: 'My bot', model, when: '2026-12-29T10:00:00+00:00', checks: [check] };
  return renderToStaticMarkup(
    <Overview bots={[bot]} chosen={0} choose={() => {}} checks={{ a: info }} model={bot.model} open={() => {}} />,
  );
}

// A scan made on this computer saves an empty model name.
test('a report without a model name says so', () => {
  expect(page('')).toContain('Not recorded');
  expect(page('Qwen2.5 1.5B')).toContain('Qwen2.5 1.5B');
  expect(page('Qwen2.5 1.5B')).not.toContain('Not recorded');
});
