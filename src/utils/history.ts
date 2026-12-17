import type { HistoryItem } from '../types';

export const HISTORY_DAYS_LIMIT = 30;

export function getHistoryPeriodStart(nowMs: number): number {
  const date = new Date(nowMs);
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() - (HISTORY_DAYS_LIMIT - 1),
    0,
    0,
    0,
    0
  ).getTime();
}

export function filterRecentHistory(
  history: HistoryItem[],
  nowMs: number
): HistoryItem[] {
  const periodStart = getHistoryPeriodStart(nowMs);
  return history
    .filter((item) => item.endedAt >= periodStart)
    .sort((a, b) => b.endedAt - a.endedAt);
}
