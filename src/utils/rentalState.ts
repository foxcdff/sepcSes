import type {
  Booking,
  ClientProfile,
  HistoryItem,
  Ride,
  Scooter,
} from '../types';
import { calculateRideCost } from './pricing';
import {
  calculateRemainingBattery,
  getScooterBlockReason,
  isScooterAvailable,
} from './scooter';
import {
  BOOKING_DURATION_REAL_MS,
  getModelElapsedSeconds,
  TIME_SCALE,
} from './time';

export interface RentalState {
  profile: ClientProfile | null;
  scooters: Scooter[];
  booking: Booking | null;
  ride: Ride | null;
  history: HistoryItem[];
}

export interface TransitionResult {
  ok: boolean;
  state: RentalState;
  error?: string;
  expiredBooking?: boolean;
  finishedItem?: HistoryItem;
}

function updateScooterById(
  scooters: Scooter[],
  scooterId: string,
  updater: (scooter: Scooter) => Scooter
): Scooter[] {
  return scooters.map((scooter) =>
    scooter.id === scooterId ? updater(scooter) : scooter
  );
}

export function syncExpiredBooking(
  state: RentalState,
  now: number
): { state: RentalState; expired: boolean } {
  if (!state.booking) {
    return { state, expired: false };
  }

  if (now < state.booking.expiresAt) {
    return { state, expired: false };
  }

  const expiredScooterId = state.booking.scooterId;
  const nextScooters = updateScooterById(
    state.scooters,
    expiredScooterId,
    (scooter) =>
      scooter.status === 'забронирован'
        ? { ...scooter, status: 'свободен' }
        : scooter
  );

  return {
    state: {
      ...state,
      scooters: nextScooters,
      booking: null,
    },
    expired: true,
  };
}

export function bookScooter(
  initialState: RentalState,
  scooterId: string,
  now: number,
  bookingDurationRealMs = BOOKING_DURATION_REAL_MS
): TransitionResult {
  const { state, expired } = syncExpiredBooking(initialState, now);

  if (!state.profile || !state.profile.name.trim() || !state.profile.phone.trim()) {
    return {
      ok: false,
      state,
      expiredBooking: expired,
      error: 'Сначала укажите имя и номер телефона в профиле клиента.',
    };
  }

  if (state.booking || state.ride) {
    return {
      ok: false,
      state,
      expiredBooking: expired,
      error:
        'У вас уже есть активная бронь или поездка. Нельзя забронировать ещё один самокат.',
    };
  }

  const scooter = state.scooters.find((item) => item.id === scooterId);
  if (!scooter) {
    return {
      ok: false,
      state,
      expiredBooking: expired,
      error: 'Самокат не найден.',
    };
  }

  if (!isScooterAvailable(scooter)) {
    const reason = getScooterBlockReason(scooter) ?? 'Самокат недоступен';
    return {
      ok: false,
      state,
      expiredBooking: expired,
      error: `Нельзя забронировать самокат ${scooter.number}: ${reason.toLowerCase()}.`,
    };
  }

  const booking: Booking = {
    id: `booking-${now}`,
    scooterId: scooter.id,
    scooterNumber: scooter.number,
    createdAt: now,
    expiresAt: now + bookingDurationRealMs,
    status: 'Забронирована',
  };

  const nextScooters = updateScooterById(state.scooters, scooter.id, (item) => ({
    ...item,
    status: 'забронирован',
  }));

  return {
    ok: true,
    expiredBooking: expired,
    state: {
      ...state,
      scooters: nextScooters,
      booking,
    },
  };
}

export function cancelBooking(
  initialState: RentalState,
  now: number
): TransitionResult {
  const { state, expired } = syncExpiredBooking(initialState, now);

  if (expired) {
    return {
      ok: false,
      state,
      expiredBooking: true,
      error: 'Срок брони уже истёк, отменить её нельзя.',
    };
  }

  if (!state.booking || state.ride) {
    return {
      ok: false,
      state,
      error: 'Нет активной брони для отмены.',
    };
  }

  const bookedScooterId = state.booking.scooterId;
  const nextScooters = updateScooterById(
    state.scooters,
    bookedScooterId,
    (scooter) =>
      scooter.status === 'забронирован'
        ? { ...scooter, status: 'свободен' }
        : scooter
  );

  return {
    ok: true,
    state: {
      ...state,
      scooters: nextScooters,
      booking: null,
    },
  };
}

export function startRide(
  initialState: RentalState,
  now: number
): TransitionResult {
  const { state, expired } = syncExpiredBooking(initialState, now);

  if (expired) {
    return {
      ok: false,
      state,
      expiredBooking: true,
      error: 'Срок брони истёк. Начать поездку невозможно.',
    };
  }

  if (!state.booking) {
    return {
      ok: false,
      state,
      error: 'Нет действующей брони для начала поездки.',
    };
  }

  if (state.ride) {
    return {
      ok: false,
      state,
      error: 'Поездка уже активна.',
    };
  }

  const scooter = state.scooters.find(
    (item) => item.id === state.booking?.scooterId
  );
  if (!scooter) {
    return {
      ok: false,
      state,
      error: 'Забронированный самокат не найден.',
    };
  }

  const ride: Ride = {
    id: `ride-${now}`,
    scooterId: scooter.id,
    scooterNumber: scooter.number,
    initialBattery: scooter.battery,
    startedAt: now,
    status: 'В поездке',
  };

  const nextScooters = updateScooterById(state.scooters, scooter.id, (item) => ({
    ...item,
    status: 'в поездке',
  }));

  return {
    ok: true,
    state: {
      ...state,
      scooters: nextScooters,
      booking: null,
      ride,
    },
  };
}

export function finishRide(
  state: RentalState,
  now: number,
  timeScale = TIME_SCALE
): TransitionResult {
  if (!state.ride) {
    return {
      ok: false,
      state,
      error: 'Нет активной поездки для завершения.',
    };
  }

  const activeRide = state.ride;
  const elapsedModelSeconds = getModelElapsedSeconds(
    activeRide.startedAt,
    now,
    timeScale
  );
  const cost = calculateRideCost(activeRide.startedAt, elapsedModelSeconds);
  const finalBattery = calculateRemainingBattery(
    activeRide.initialBattery,
    elapsedModelSeconds
  );

  const historyItem: HistoryItem = {
    id: `history-${now}`,
    scooterId: activeRide.scooterId,
    scooterNumber: activeRide.scooterNumber,
    startedAt: activeRide.startedAt,
    endedAt: now,
    durationMinutes: cost.startedMinutes,
    durationSeconds: elapsedModelSeconds,
    totalCost: cost.totalCost,
  };

  const nextScooters = updateScooterById(
    state.scooters,
    activeRide.scooterId,
    (scooter) => ({
      ...scooter,
      battery: finalBattery,
      status:
        scooter.status === 'на обслуживании' ? 'на обслуживании' : 'свободен',
    })
  );

  return {
    ok: true,
    finishedItem: historyItem,
    state: {
      ...state,
      scooters: nextScooters,
      ride: null,
      history: [historyItem, ...state.history],
    },
  };
}
