import type { Scooter } from '../types';
import { LONG_RIDE_WARNING_MINUTES } from './time';

export const MIN_BATTERY_FOR_RENTAL = 20;

export function isScooterAvailable(scooter: Scooter): boolean {
  return (
    scooter.status === 'свободен' && scooter.battery >= MIN_BATTERY_FOR_RENTAL
  );
}

export function getScooterBlockReason(scooter: Scooter): string | null {
  if (scooter.status === 'на обслуживании') {
    return 'На обслуживании';
  }
  if (scooter.status === 'забронирован') {
    return 'Уже забронирован';
  }
  if (scooter.status === 'в поездке') {
    return 'Сейчас в поездке';
  }
  if (scooter.battery < MIN_BATTERY_FOR_RENTAL) {
    return 'Заряд ниже 20%';
  }
  return null;
}

export function getBatteryLevel(battery: number): 'high' | 'medium' | 'low' {
  if (battery >= 50) {
    return 'high';
  }
  if (battery >= MIN_BATTERY_FOR_RENTAL) {
    return 'medium';
  }
  return 'low';
}

export function calculateRemainingBattery(
  initialBattery: number,
  elapsedModelSeconds: number
): number {
  const fullMinutes = Math.floor(Math.max(0, elapsedModelSeconds) / 60);
  return Math.max(0, initialBattery - fullMinutes);
}

export function isLongRideWarning(elapsedModelSeconds: number): boolean {
  return elapsedModelSeconds >= LONG_RIDE_WARNING_MINUTES * 60;
}
