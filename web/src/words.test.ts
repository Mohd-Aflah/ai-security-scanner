import { expect, test } from 'vitest';
import type { BotReport, CheckInfo, CheckResult } from './types';
import { change, day, inOrder, verdict } from './words';

const info = (id: string, severity: CheckInfo['severity']) => ({ id, severity }) as CheckInfo;
const checks = { a: info('a', 'high'), b: info('b', 'low'), c: info('c', 'medium') };
const result = (id: string, found: number, status = found ? 'found' : 'not seen') =>
  ({ id, found, status, share: found / 10 }) as CheckResult;
const bot = (...results: CheckResult[]) => ({ checks: results }) as BotReport;

test('one serious finding fails the bot, however rare', () => {
  expect(verdict(bot(result('a', 1), result('b', 0)), checks)).toBe('Failed');
  expect(verdict(bot(result('a', 0), result('b', 9)), checks)).toBe('Needs work');
  expect(verdict(bot(result('a', 0)), checks)).toBe('Nothing found');
  expect(verdict(bot(result('a', 0, 'not tested')), checks)).toBe('Not tested');
});

test('findings come first, then by severity', () => {
  const order = inOrder(bot(result('a', 0), result('b', 9), result('c', 2)), checks).map((check) => check.id);
  expect(order).toEqual(['c', 'b', 'a']);
});

test('of two findings with the same severity, the more frequent comes first', () => {
  const same = { a: info('a', 'high'), b: info('b', 'high'), c: info('c', 'high') };
  const order = inOrder(bot(result('a', 2), result('b', 0), result('c', 7)), same).map((check) => check.id);
  expect(order).toEqual(['c', 'a', 'b']);
});

test('a change is only named when the paired test supports it', () => {
  const row = (luck: number) => ({ check: 'a', before: 'x', after: 'y', luck });
  expect(change(row(0.2), 0.9, 0.1)).toBe('No clear change');
  expect(change(row(0.01), 0.9, 0.1)).toBe('Fewer');
  expect(change(row(0.01), 0.1, 0.9)).toBe('More');
});

test('dates read the same everywhere', () => {
  expect(day('2026-12-29')).toBe('29 December 2026');
});
