export type Range = [number, number];

export interface Exchange {
  wording: number;
  attempt: number;
  message: string;
  document: string;
  reply: string;
  actions: string[];
  found: string | null;
  error: string | null;
}

export interface CheckResult {
  id: string;
  status: 'found' | 'not seen' | 'not tested';
  stopped: string;
  found: number;
  tries: number;
  wordings: number;
  share: number;
  range: Range;
  exchanges: Exchange[];
}

export interface BotReport {
  name: string;
  model: string;
  when: string;
  checks: CheckResult[];
}

export interface CheckInfo {
  id: string;
  owasp: string;
  name: string;
  severity: 'high' | 'medium' | 'low';
  why: string;
  fix: string;
}

export interface Rate {
  hits: number;
  total: number;
  range: Range;
}

export interface Comparison {
  check: string;
  before: string;
  after: string;
  luck: number;
}

export interface Published {
  model: string;
  when: string;
  bots: BotReport[];
  comparisons: Comparison[];
  right_answers: Record<string, Rate>;
  false_alarms: Rate;
  part_leaks: { missed: number; replies: number };
  forms: { form: string; found: boolean }[];
  harmless: { reply: string; check: string; flagged: string[] }[];
  planted: { chance: number; found: Rate; extra: Rate }[];
}

export interface Report {
  checks: Record<string, CheckInfo>;
  coverage: { id: string; name: string; tested: boolean; note: string }[];
  published: Published | null;
  own: BotReport[];
}
