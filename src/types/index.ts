export type ScooterStatus =
  | 'свободен'
  | 'забронирован'
  | 'в поездке'
  | 'на обслуживании';

export interface Scooter {
  id: string;
  number: string;
  battery: number;
  status: ScooterStatus;
}

export interface ClientProfile {
  name: string;
  phone: string;
}

export type TariffType = 'дневной' | 'ночной';

export type BookingStatus = 'Забронирована' | 'Отменена' | 'Истекла';

export interface Booking {
  id: string;
  scooterId: string;
  scooterNumber: string;
  createdAt: number;
  expiresAt: number;
  status: BookingStatus;
}

export type RideStatus = 'В поездке' | 'Завершена';

export interface Ride {
  id: string;
  scooterId: string;
  scooterNumber: string;
  initialBattery: number;
  startedAt: number;
  endedAt?: number;
  status: RideStatus;
}

export interface HistoryItem {
  id: string;
  scooterId: string;
  scooterNumber: string;
  startedAt: number;
  endedAt: number;
  durationMinutes: number;
  durationSeconds?: number;
  totalCost: number;
}
