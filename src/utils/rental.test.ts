import { describe, expect, it, beforeEach } from 'vitest';
import { filterRecentHistory } from './history';
import { calculateRideCost, getTariffAtTime } from './pricing';
import {
  bookScooter,
  cancelBooking,
  finishRide,
  startRide,
  syncExpiredBooking,
  type RentalState,
} from './rentalState';
import {
  calculateRemainingBattery,
  isLongRideWarning,
  isScooterAvailable,
} from './scooter';
import { getDefaultScooters, loadClientProfile, saveClientProfile } from './storage';
import { BOOKING_DURATION_REAL_MS, getModelElapsedSeconds, TIME_SCALE } from './time';

function createInitialState(withProfile = true): RentalState {
  return {
    profile: withProfile
      ? { name: 'Айдана', phone: '+7 700 123 45 67' }
      : null,
    scooters: getDefaultScooters(),
    booking: null,
    ride: null,
    history: [],
  };
}

function localTimestamp(
  year: number,
  monthIndex: number,
  day: number,
  hour: number,
  minute: number,
  second = 0
): number {
  return new Date(year, monthIndex, day, hour, minute, second, 0).getTime();
}

describe('Сценарии и бизнес-правила проката электросамокатов', () => {
  it('D6. Время идёт в реальном масштабе 1:1', () => {
    expect(TIME_SCALE).toBe(1);
    expect(getModelElapsedSeconds(10_000, 11_000)).toBe(1);
    expect(getModelElapsedSeconds(10_000, 10_500)).toBe(0);
    expect(getModelElapsedSeconds(10_000, 70_000)).toBe(60);
    expect(BOOKING_DURATION_REAL_MS).toBe(10 * 60 * 1000);
  });

  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', {
      value: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => {
          store.set(key, value);
        },
        removeItem: (key: string) => {
          store.delete(key);
        },
        clear: () => {
          store.clear();
        },
      },
      configurable: true,
    });
  });

  it('SC1. Успешное бронирование доступного самоката', () => {
    const now = 1_000_000;
    const state = createInitialState();

    const result = bookScooter(state, 'scooter-01', now);

    expect(result.ok).toBe(true);
    expect(result.state.booking).not.toBeNull();
    expect(result.state.booking?.scooterId).toBe('scooter-01');
    expect(result.state.booking?.expiresAt).toBe(
      now + BOOKING_DURATION_REAL_MS
    );

    const scooter = result.state.scooters.find((s) => s.id === 'scooter-01');
    expect(scooter?.status).toBe('забронирован');

    // R5: ограничение одной активной брони или поездки на клиента
    const secondAttempt = bookScooter(result.state, 'scooter-02', now + 1000);
    expect(secondAttempt.ok).toBe(false);
    expect(secondAttempt.error).toContain('уже есть активная бронь или поездка');
  });

  it('SC2. Нельзя забронировать самокат с низким зарядом или на обслуживании', () => {
    const now = 1_000_000;
    const state = createInitialState();

    // 20% доступен (граница R4)
    const boundaryAvailable = state.scooters.find((s) => s.id === 'scooter-13');
    expect(boundaryAvailable?.battery).toBe(20);
    expect(isScooterAvailable(boundaryAvailable!)).toBe(true);

    // 19% недоступен (R3)
    const lowBatteryResult = bookScooter(state, 'scooter-14', now);
    expect(lowBatteryResult.ok).toBe(false);
    expect(
      lowBatteryResult.state.scooters.find((s) => s.id === 'scooter-14')?.status
    ).toBe('свободен');

    // На обслуживании недоступен (R2)
    const maintenanceResult = bookScooter(state, 'scooter-17', now);
    expect(maintenanceResult.ok).toBe(false);
    expect(
      maintenanceResult.state.scooters.find((s) => s.id === 'scooter-17')?.status
    ).toBe('на обслуживании');
  });

  it('SC3. Автоматическое истечение брони', () => {
    const start = 1_000_000;
    const booked = bookScooter(createInitialState(), 'scooter-01', start);
    expect(booked.ok).toBe(true);

    // Прошло 10 минут реального времени (D6: масштаб 1:1)
    const afterTenModelMinutes = start + BOOKING_DURATION_REAL_MS;
    const synced = syncExpiredBooking(booked.state, afterTenModelMinutes);

    expect(synced.expired).toBe(true);
    expect(synced.state.booking).toBeNull();
    expect(
      synced.state.scooters.find((s) => s.id === 'scooter-01')?.status
    ).toBe('свободен');

    // Нельзя начать истёкшую бронь
    const startAttempt = startRide(booked.state, afterTenModelMinutes);
    expect(startAttempt.ok).toBe(false);
    expect(startAttempt.expiredBooking).toBe(true);
    expect(startAttempt.state.ride).toBeNull();
  });

  it('SC4. Бесплатная отмена брони', () => {
    const start = 1_000_000;
    const booked = bookScooter(createInitialState(), 'scooter-01', start);
    expect(booked.ok).toBe(true);

    const cancelled = cancelBooking(booked.state, start + 3000);
    expect(cancelled.ok).toBe(true);
    expect(cancelled.state.booking).toBeNull();
    expect(cancelled.state.history).toHaveLength(0);
    expect(
      cancelled.state.scooters.find((s) => s.id === 'scooter-01')?.status
    ).toBe('свободен');

    // Нельзя отменить бронь после начала поездки (R9)
    const started = startRide(booked.state, start + 2000);
    expect(started.ok).toBe(true);
    const cancelAfterStart = cancelBooking(started.state, start + 3000);
    expect(cancelAfterStart.ok).toBe(false);
  });

  it('SC5. Расчёт стоимости поездки', () => {
    const cases: Array<{
      label: string;
      hour: number;
      minute: number;
      elapsedSeconds: number;
      expectedCost: number;
    }> = [
      { label: '0 секунд, 14:00', hour: 14, minute: 0, elapsedSeconds: 0, expectedCost: 200 },
      { label: '1 секунда, 14:00', hour: 14, minute: 0, elapsedSeconds: 1, expectedCost: 250 },
      { label: '1 минута 1 секунда, 14:00', hour: 14, minute: 0, elapsedSeconds: 61, expectedCost: 300 },
      { label: '1 минута, 21:59', hour: 21, minute: 59, elapsedSeconds: 60, expectedCost: 250 },
      { label: '1 минута 1 секунда, 21:59', hour: 21, minute: 59, elapsedSeconds: 61, expectedCost: 320 },
      { label: '1 минута, 22:00', hour: 22, minute: 0, elapsedSeconds: 60, expectedCost: 270 },
      { label: '1 минута, 05:59', hour: 5, minute: 59, elapsedSeconds: 60, expectedCost: 270 },
      { label: '1 минута 1 секунда, 05:59', hour: 5, minute: 59, elapsedSeconds: 61, expectedCost: 320 },
      { label: '10 минут, 23:00', hour: 23, minute: 0, elapsedSeconds: 600, expectedCost: 900 },
    ];

    for (const testCase of cases) {
      const startedAt = localTimestamp(2026, 11, 21, testCase.hour, testCase.minute);
      const cost = calculateRideCost(startedAt, testCase.elapsedSeconds);
      expect(cost.totalCost, testCase.label).toBe(testCase.expectedCost);
    }
  });

  it('SC6. Предупреждение о длительной поездке и расход заряда', () => {
    expect(isLongRideWarning(119 * 60 + 59)).toBe(false);
    expect(isLongRideWarning(120 * 60)).toBe(true);

    // Расход заряда: 1% за каждую полную минуту, не ниже 0% (D4)
    expect(calculateRemainingBattery(50, 59)).toBe(50);
    expect(calculateRemainingBattery(50, 60)).toBe(49);
    expect(calculateRemainingBattery(50, 10 * 60)).toBe(40);
    expect(calculateRemainingBattery(10, 120 * 60)).toBe(0);

    // Активная поездка через 120 реальных минут не завершается автоматически
    const start = localTimestamp(2026, 11, 21, 14, 0);
    const booked = bookScooter(createInitialState(), 'scooter-01', start);
    const started = startRide(booked.state, start + 1000);
    expect(started.ok).toBe(true);

    const elapsedAt120 = getModelElapsedSeconds(
      started.state.ride!.startedAt,
      started.state.ride!.startedAt + 120 * 60 * 1000
    );
    expect(elapsedAt120).toBe(120 * 60);
    expect(isLongRideWarning(elapsedAt120)).toBe(true);
    expect(started.state.ride?.status).toBe('В поездке');
  });

  it('SC7. Завершение поездки и запись в историю', () => {
    const start = localTimestamp(2026, 11, 21, 14, 0);

    // Поездка на самокате S-13 (20% заряда) длительностью 5 минут -> заряд становится 15% (< 20%)
    const booked = bookScooter(createInitialState(), 'scooter-13', start);
    const started = startRide(booked.state, start + 1000);
    expect(started.ok).toBe(true);

    const finished = finishRide(started.state, start + 1000 + 5 * 60 * 1000);
    expect(finished.ok).toBe(true);
    expect(finished.state.ride).toBeNull();
    expect(finished.state.history).toHaveLength(1);
    expect(finished.finishedItem?.totalCost).toBe(200 + 5 * 50);

    const updatedScooter = finished.state.scooters.find(
      (s) => s.id === 'scooter-13'
    )!;
    expect(updatedScooter.battery).toBe(15);
    expect(updatedScooter.status).toBe('свободен');
    expect(isScooterAvailable(updatedScooter)).toBe(false);

    // Самокат с достаточным зарядом возвращается доступным
    const bookedHigh = bookScooter(finished.state, 'scooter-01', start + 10_000);
    const startedHigh = startRide(bookedHigh.state, start + 11_000);
    const finishedHigh = finishRide(startedHigh.state, start + 11_000 + 3 * 60 * 1000); // 3 минуты
    const highScooter = finishedHigh.state.scooters.find(
      (s) => s.id === 'scooter-01'
    )!;
    expect(highScooter.battery).toBe(93);
    expect(isScooterAvailable(highScooter)).toBe(true);
  });

  it('SC8. Повторное использование данных клиента', () => {
    expect(loadClientProfile()).toBeNull();

    saveClientProfile({ name: '  Данияр ', phone: ' +7 701 999 88 77 ' });
    const loaded = loadClientProfile();

    expect(loaded).toEqual({
      name: 'Данияр',
      phone: '+7 701 999 88 77',
    });

    // Без профиля бронирование запрещено
    const noProfileBooking = bookScooter(
      createInitialState(false),
      'scooter-01',
      1_000_000
    );
    expect(noProfileBooking.ok).toBe(false);
  });

  it('SC9. Переключение дневного и ночного тарифа', () => {
    // Границы 06:00 и 22:00
    expect(getTariffAtTime(localTimestamp(2026, 11, 21, 5, 59))).toBe('ночной');
    expect(getTariffAtTime(localTimestamp(2026, 11, 21, 6, 0))).toBe('дневной');
    expect(getTariffAtTime(localTimestamp(2026, 11, 21, 21, 59))).toBe('дневной');
    expect(getTariffAtTime(localTimestamp(2026, 11, 21, 22, 0))).toBe('ночной');

    // Переход 21:58 -> 22:02 (4 минуты: 21:58, 21:59 дневные; 22:00, 22:01 ночные)
    const eveningStart = localTimestamp(2026, 11, 21, 21, 58);
    const eveningCost = calculateRideCost(eveningStart, 4 * 60);
    expect(eveningCost.dayMinutes).toBe(2);
    expect(eveningCost.nightMinutes).toBe(2);
    expect(eveningCost.totalCost).toBe(200 + 2 * 50 + 2 * 70);

    // Переход 05:58 -> 06:02 (4 минуты: 05:58, 05:59 ночные; 06:00, 06:01 дневные)
    const morningStart = localTimestamp(2026, 11, 21, 5, 58);
    const morningCost = calculateRideCost(morningStart, 4 * 60);
    expect(morningCost.nightMinutes).toBe(2);
    expect(morningCost.dayMinutes).toBe(2);
    expect(morningCost.totalCost).toBe(200 + 2 * 70 + 2 * 50);
  });

  it('SC10. Фильтрация истории за 30 дней', () => {
    const now = localTimestamp(2026, 11, 21, 15, 0); // 21 декабря 2026
    const day29Ago = localTimestamp(2026, 10, 22, 0, 1); // 22 ноября 2026 — 30-й календарный день включительно
    const day30Ago = localTimestamp(2026, 10, 21, 23, 59); // 21 ноября 2026 — 31-й день назад (вне периода)

    const allRecords = [
      {
        id: 'h-today',
        scooterId: 'scooter-01',
        scooterNumber: 'S-01',
        startedAt: now - 5000,
        endedAt: now,
        durationMinutes: 5,
        totalCost: 450,
      },
      {
        id: 'h-boundary-in',
        scooterId: 'scooter-02',
        scooterNumber: 'S-02',
        startedAt: day29Ago - 5000,
        endedAt: day29Ago,
        durationMinutes: 2,
        totalCost: 300,
      },
      {
        id: 'h-boundary-out',
        scooterId: 'scooter-03',
        scooterNumber: 'S-03',
        startedAt: day30Ago - 5000,
        endedAt: day30Ago,
        durationMinutes: 3,
        totalCost: 350,
      },
    ];

    const visible = filterRecentHistory(allRecords, now);
    expect(visible.map((item) => item.id)).toEqual(['h-today', 'h-boundary-in']);
    // Исходный массив сохранённых записей не изменяется и старые записи не удаляются (R23)
    expect(allRecords).toHaveLength(3);

    // Если все поездки старше 30 дней — пустой результат отображения
    const onlyOldVisible = filterRecentHistory([allRecords[2]], now);
    expect(onlyOldVisible).toHaveLength(0);
  });
});
