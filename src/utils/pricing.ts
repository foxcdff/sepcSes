import type { TariffType } from '../types';

export const START_FEE = 200;
export const DAY_RATE_PER_MINUTE = 50;
export const NIGHT_RATE_PER_MINUTE = 70;

export interface RideCostResult {
  totalCost: number;
  startedMinutes: number;
  dayMinutes: number;
  nightMinutes: number;
}

export function getTariffAtTime(timestampMs: number): TariffType {
  const hour = new Date(timestampMs).getHours();
  if (hour >= 6 && hour < 22) {
    return 'дневной';
  }
  return 'ночной';
}

export function getTariffRate(tariff: TariffType): number {
  return tariff === 'дневной' ? DAY_RATE_PER_MINUTE : NIGHT_RATE_PER_MINUTE;
}

export function getStartedMinutes(elapsedModelSeconds: number): number {
  if (elapsedModelSeconds <= 0) {
    return 0;
  }
  return Math.ceil(elapsedModelSeconds / 60);
}

export function calculateRideCost(
  startedAtMs: number,
  elapsedModelSeconds: number
): RideCostResult {
  const startedMinutes = getStartedMinutes(elapsedModelSeconds);
  let dayMinutes = 0;
  let nightMinutes = 0;

  for (let i = 0; i < startedMinutes; i += 1) {
    const minuteStartMs = startedAtMs + i * 60 * 1000;
    const tariff = getTariffAtTime(minuteStartMs);
    if (tariff === 'дневной') {
      dayMinutes += 1;
    } else {
      nightMinutes += 1;
    }
  }

  const totalCost =
    START_FEE +
    dayMinutes * DAY_RATE_PER_MINUTE +
    nightMinutes * NIGHT_RATE_PER_MINUTE;

  return {
    totalCost,
    startedMinutes,
    dayMinutes,
    nightMinutes,
  };
}

export function getCurrentMinuteTariff(
  startedAtMs: number,
  elapsedModelSeconds: number
): TariffType {
  const currentMinuteIndex = Math.floor(Math.max(0, elapsedModelSeconds) / 60);
  const currentMinuteStartMs = startedAtMs + currentMinuteIndex * 60 * 1000;
  return getTariffAtTime(currentMinuteStartMs);
}
