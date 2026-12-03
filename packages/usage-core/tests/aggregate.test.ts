import { expect, it } from 'vitest';
import { summarizeRecords, totalTokens } from '../src/aggregate/index.js';
import { record } from './records.js';

it('returns zero for an empty collection', () => {
  expect(totalTokens([])).toBe(0);
});
it('adds input and output once, including cached and reasoning subsets', () => {
  expect(
    totalTokens([
      record,
      {
        ...record,
        inputTokens: 300,
        cachedInputTokens: 100,
        outputTokens: 100,
      },
    ]),
  ).toBe(1600);
});

it('aggregates known and unknown sessions and costs without counting token subsets twice', () => {
  expect(summarizeRecords([
    { ...record, costUsd: 0, costSource: 'skutočné' },
    { ...record, provider: 'opencode', costUsd: 0.125 },
    { ...record, sessionKnown: false, costUsd: undefined },
    { ...record, costUsd: 0.25, costSource: 'skutočné' },
  ])).toEqual({
    recordCount: 4, sessions: 2, sessionsIncomplete: true,
    totalTokens: 4800, inputTokens: 4000, cachedInputTokens: 1600,
    outputTokens: 800, reasoningTokens: 200, costUsd: 0.375,
    costIncomplete: true, costSource: 'odhad',
  });
});

it('preserves empty totals, free usage, and unknown cost semantics', () => {
  expect(summarizeRecords([])).toMatchObject({
    recordCount: 0, sessions: 0, totalTokens: 0, costUsd: null,
    costIncomplete: false, costSource: 'neznáme',
  });
  expect(summarizeRecords([{ ...record, costUsd: 0, costSource: 'skutočné' }])).toMatchObject({
    costUsd: 0, costIncomplete: false, costSource: 'skutočné',
  });
  expect(summarizeRecords([record])).toMatchObject({
    costUsd: null, costIncomplete: true, costSource: 'neznáme',
  });
});
