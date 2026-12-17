import type { Scooter } from '../types';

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
