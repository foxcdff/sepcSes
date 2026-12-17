import initialScootersData from '../data/scooters.json';
import type {
  Booking,
  ClientProfile,
  HistoryItem,
  Ride,
  Scooter,
} from '../types';
import type { RentalState } from './rentalState';

const CLIENT_PROFILE_KEY = 'scooter_rental_client_profile';
const SCOOTERS_KEY = 'scooter_rental_scooters';
const BOOKING_KEY = 'scooter_rental_booking';
const RIDE_KEY = 'scooter_rental_ride';
const HISTORY_KEY = 'scooter_rental_history';

export function getDefaultScooters(): Scooter[] {
  return (initialScootersData as Scooter[]).map((scooter) => ({ ...scooter }));
}

export function loadClientProfile(): ClientProfile | null {
  try {
    const raw = localStorage.getItem(CLIENT_PROFILE_KEY);
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as Partial<ClientProfile>;
    if (
      typeof parsed.name === 'string' &&
      parsed.name.trim() !== '' &&
      typeof parsed.phone === 'string' &&
      parsed.phone.trim() !== ''
    ) {
      return {
        name: parsed.name.trim(),
        phone: parsed.phone.trim(),
      };
    }

    return null;
  } catch {
    return null;
  }
}

export function saveClientProfile(profile: ClientProfile): void {
  const normalized: ClientProfile = {
    name: profile.name.trim(),
    phone: profile.phone.trim(),
  };
  localStorage.setItem(CLIENT_PROFILE_KEY, JSON.stringify(normalized));
}

export function loadScooters(): Scooter[] {
  try {
    const raw = localStorage.getItem(SCOOTERS_KEY);
    if (!raw) {
      return getDefaultScooters();
    }
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed) && parsed.length === 20) {
      return parsed as Scooter[];
    }
    return getDefaultScooters();
  } catch {
    return getDefaultScooters();
  }
}

export function saveScooters(scooters: Scooter[]): void {
  localStorage.setItem(SCOOTERS_KEY, JSON.stringify(scooters));
}

export function loadBooking(): Booking | null {
  try {
    const raw = localStorage.getItem(BOOKING_KEY);
    if (!raw) {
      return null;
    }
    return JSON.parse(raw) as Booking;
  } catch {
    return null;
  }
}

export function saveBooking(booking: Booking | null): void {
  if (!booking) {
    localStorage.removeItem(BOOKING_KEY);
    return;
  }
  localStorage.setItem(BOOKING_KEY, JSON.stringify(booking));
}

export function loadRide(): Ride | null {
  try {
    const raw = localStorage.getItem(RIDE_KEY);
    if (!raw) {
      return null;
    }
    return JSON.parse(raw) as Ride;
  } catch {
    return null;
  }
}

export function saveRide(ride: Ride | null): void {
  if (!ride) {
    localStorage.removeItem(RIDE_KEY);
    return;
  }
  localStorage.setItem(RIDE_KEY, JSON.stringify(ride));
}

export function loadHistory(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as HistoryItem[]) : [];
  } catch {
    return [];
  }
}

export function saveHistory(history: HistoryItem[]): void {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

export function loadRentalState(): RentalState {
  return {
    profile: loadClientProfile(),
    scooters: loadScooters(),
    booking: loadBooking(),
    ride: loadRide(),
    history: loadHistory(),
  };
}

export function saveRentalState(state: RentalState): void {
  if (state.profile) {
    saveClientProfile(state.profile);
  }
  saveScooters(state.scooters);
  saveBooking(state.booking);
  saveRide(state.ride);
  saveHistory(state.history);
}
