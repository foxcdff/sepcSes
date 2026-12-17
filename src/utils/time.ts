export const TIME_SCALE = 1; // 1 реальная секунда = 1 секунда модельного времени (D6)
export const BOOKING_DURATION_MINUTES = 10;
export const BOOKING_DURATION_MODEL_MS = BOOKING_DURATION_MINUTES * 60 * 1000;
export const BOOKING_DURATION_REAL_MS = BOOKING_DURATION_MODEL_MS / TIME_SCALE;
export const LONG_RIDE_WARNING_MINUTES = 120;

export function getModelElapsedMs(
  startedAt: number,
  now: number,
  timeScale = TIME_SCALE
): number {
  return Math.max(0, (now - startedAt) * timeScale);
}

export function getModelElapsedSeconds(
  startedAt: number,
  now: number,
  timeScale = TIME_SCALE
): number {
  return Math.floor(getModelElapsedMs(startedAt, now, timeScale) / 1000);
}

export function getRemainingBookingSeconds(
  expiresAt: number,
  now: number,
  timeScale = TIME_SCALE
): number {
  const remainingRealMs = Math.max(0, expiresAt - now);
  return Math.ceil((remainingRealMs * timeScale) / 1000);
}

export function formatDuration(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${minutes} мин ${String(seconds).padStart(2, '0')} сек`;
}

export function formatDateTime(timestamp: number): string {
  return new Date(timestamp).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
