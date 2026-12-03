import type { Provider, UsageRecord } from '../core/types.js';

/** Future aggregation contracts only; no dashboard aggregation implemented. */
export interface Aggregations {
  byProvider(
    records: readonly UsageRecord[],
  ): Partial<Record<Provider, number>>;
  byModel(records: readonly UsageRecord[]): Record<string, number>;
  byDay(
    records: readonly UsageRecord[],
    timeZone: string,
  ): Record<string, number>;
}

/** Cached input and reasoning are subsets, so they must not be added again. */
export function totalTokens(records: readonly UsageRecord[]): number {
  return records.reduce(
    (sum, record) => sum + record.inputTokens + record.outputTokens,
    0,
  );
}

/** Aggregate normalized records in one pass, without allocating per-record session keys. */
export function summarizeRecords(records: readonly UsageRecord[]) {
  const sessions = new Map<Provider, Set<string>>();
  let recordCount = 0;
  let sessionCount = 0;
  let sessionsIncomplete = false;
  let totalTokens = 0;
  let inputTokens = 0;
  let cachedInputTokens = 0;
  let outputTokens = 0;
  let reasoningTokens = 0;
  let knownCostCount = 0;
  let cost = 0;
  let estimated = false;
  for (const record of records) {
    recordCount += 1;
    if (record.sessionKnown === false) {
      sessionsIncomplete = true;
    } else {
      let providerSessions = sessions.get(record.provider);
      if (!providerSessions) {
        providerSessions = new Set();
        sessions.set(record.provider, providerSessions);
      }
      if (!providerSessions.has(record.sessionId)) {
        providerSessions.add(record.sessionId);
        sessionCount += 1;
      }
    }
    totalTokens = totalTokens + record.inputTokens + record.outputTokens;
    inputTokens += record.inputTokens;
    cachedInputTokens += record.cachedInputTokens;
    outputTokens += record.outputTokens;
    reasoningTokens += record.reasoningTokens;
    if (record.costUsd !== undefined) {
      knownCostCount += 1;
      cost += record.costUsd ?? 0;
      estimated ||= record.costSource === 'odhad';
    }
  }
  return {
    recordCount,
    sessions: sessionCount,
    sessionsIncomplete,
    totalTokens,
    inputTokens,
    cachedInputTokens,
    outputTokens,
    reasoningTokens,
    costUsd: knownCostCount ? cost : null,
    costIncomplete: knownCostCount !== recordCount,
    costSource: knownCostCount ? (estimated ? 'odhad' as const : 'skutočné' as const) : 'neznáme' as const,
  };
}
