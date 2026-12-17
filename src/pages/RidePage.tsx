import { Link } from 'react-router-dom';
import type { Booking, HistoryItem, Ride, Scooter } from '../types';
import {
  calculateRideCost,
  getCurrentMinuteTariff,
  getTariffRate,
} from '../utils/pricing';
import {
  calculateRemainingBattery,
  getBatteryLevel,
  isLongRideWarning,
} from '../utils/scooter';
import {
  formatDuration,
  getModelElapsedSeconds,
  getRemainingBookingSeconds,
} from '../utils/time';

interface RidePageProps {
  now: number;
  booking: Booking | null;
  ride: Ride | null;
  scooters: Scooter[];
  lastFinishedRide: HistoryItem | null;
  errorMessage: string;
  noticeMessage: string;
  onCancelBooking: () => void;
  onStartRide: () => void;
  onFinishRide: () => void;
}

export function RidePage({
  now,
  booking,
  ride,
  scooters,
  lastFinishedRide,
  errorMessage,
  noticeMessage,
  onCancelBooking,
  onStartRide,
  onFinishRide,
}: RidePageProps) {
  if (booking) {
    const remainingSeconds = getRemainingBookingSeconds(booking.expiresAt, now);
    const bookedScooter = scooters.find((s) => s.id === booking.scooterId);

    return (
      <section className="page-card ride-card">
        <h1 className="page-title">Активная бронь</h1>
        <p className="demo-note">
          Срок брони - 10 минут реального времени.
        </p>

        {errorMessage && (
          <p className="error-banner" role="alert">
            {errorMessage}
          </p>
        )}

        <div className="ride-details">
          <div className="ride-stat">
            <span className="ride-stat-label">Самокат</span>
            <strong className="ride-stat-value">{booking.scooterNumber}</strong>
          </div>
          <div className="ride-stat">
            <span className="ride-stat-label">Статус</span>
            <strong className="ride-stat-value">Забронирован</strong>
          </div>
          <div className="ride-stat">
            <span className="ride-stat-label">Осталось времени брони</span>
            <strong className="ride-stat-value">
              {formatDuration(remainingSeconds)}
            </strong>
          </div>
          {bookedScooter && (
            <div className="ride-stat">
              <span className="ride-stat-label">Заряд самоката</span>
              <strong className="ride-stat-value">
                {bookedScooter.battery}%
              </strong>
            </div>
          )}
        </div>

        <p className="page-description">
          Начните поездку до истечения срока брони. Отмена брони бесплатна (0 ₸).
        </p>

        <div className="ride-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={onStartRide}
          >
            Начать поездку
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancelBooking}
          >
            Отменить бронь
          </button>
        </div>
      </section>
    );
  }

  if (ride) {
    const elapsedSeconds = getModelElapsedSeconds(ride.startedAt, now);
    const cost = calculateRideCost(ride.startedAt, elapsedSeconds);
    const currentTariff = getCurrentMinuteTariff(
      ride.startedAt,
      elapsedSeconds
    );
    const currentRate = getTariffRate(currentTariff);
    const battery = calculateRemainingBattery(
      ride.initialBattery,
      elapsedSeconds
    );
    const batteryLevel = getBatteryLevel(battery);
    const showLongRideWarning = isLongRideWarning(elapsedSeconds);

    return (
      <section className="page-card ride-card">
        <h1 className="page-title">Активная поездка</h1>
        <p className="demo-note">
          Время поездки отображается в реальном времени.
        </p>

        {errorMessage && (
          <p className="error-banner" role="alert">
            {errorMessage}
          </p>
        )}

        {showLongRideWarning && (
          <div className="warning-banner" role="alert">
            Длительность поездки достигла 120 минут. Поездка остаётся активной
            — не забудьте завершить её по окончании.
          </div>
        )}

        {battery === 0 && (
          <div className="info-banner" role="status">
            Заряд самоката снизился до 0%. Поездка не завершается автоматически
            — вы можете завершить её вручную.
          </div>
        )}

        <div className="ride-details">
          <div className="ride-stat">
            <span className="ride-stat-label">Самокат</span>
            <strong className="ride-stat-value">{ride.scooterNumber}</strong>
          </div>
          <div className="ride-stat">
            <span className="ride-stat-label">Длительность поездки</span>
            <strong className="ride-stat-value">
              {formatDuration(elapsedSeconds)}
            </strong>
          </div>
          <div className="ride-stat">
            <span className="ride-stat-label">Текущая стоимость</span>
            <strong className="ride-stat-value">{cost.totalCost} ₸</strong>
          </div>
          <div className="ride-stat">
            <span className="ride-stat-label">Текущий тариф</span>
            <strong className="ride-stat-value">
              {currentTariff} ({currentRate} ₸/мин)
            </strong>
          </div>
        </div>

        <div className="battery-block">
          <div className="battery-header">
            <span className="battery-label">Текущий заряд самоката</span>
            <span className="battery-value">{battery}%</span>
          </div>
          <div
            className="battery-track"
            role="progressbar"
            aria-label={`Текущий заряд самоката ${ride.scooterNumber}`}
            aria-valuenow={battery}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className={`battery-fill battery-fill--${batteryLevel}`}
              style={{ width: `${battery}%` }}
            />
          </div>
        </div>

        <p className="page-description">
          Старт: 200 ₸ · Учтено начатых минут: {cost.startedMinutes} (дневных:{' '}
          {cost.dayMinutes}, ночных: {cost.nightMinutes}).
        </p>

        <div className="ride-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={onFinishRide}
          >
            Завершить поездку
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="page-card ride-card">
      <h1 className="page-title">Текущая бронь и поездка</h1>

      {noticeMessage && (
        <p className="info-banner" role="status">
          {noticeMessage}
        </p>
      )}

      {errorMessage && (
        <p className="error-banner" role="alert">
          {errorMessage}
        </p>
      )}

      {lastFinishedRide ? (
        <div className="finished-summary">
          <h2 className="section-title">Поездка завершена</h2>
          <div className="ride-details">
            <div className="ride-stat">
              <span className="ride-stat-label">Самокат</span>
              <strong className="ride-stat-value">
                {lastFinishedRide.scooterNumber}
              </strong>
            </div>
            <div className="ride-stat">
              <span className="ride-stat-label">Длительность</span>
              <strong className="ride-stat-value">
                {formatDuration(
                  lastFinishedRide.durationSeconds ??
                    lastFinishedRide.durationMinutes * 60
                )}
              </strong>
            </div>
            <div className="ride-stat">
              <span className="ride-stat-label">Итоговая стоимость</span>
              <strong className="ride-stat-value">
                {lastFinishedRide.totalCost} ₸
              </strong>
            </div>
          </div>
          <div className="ride-actions">
            <Link to="/history" className="btn btn-primary nav-btn">
              Перейти в историю
            </Link>
            <Link to="/" className="btn btn-secondary nav-btn">
              К списку самокатов
            </Link>
          </div>
        </div>
      ) : (
        <>
          <p className="page-description">
            Сейчас у вас нет активной брони или поездки.
          </p>
          <div className="ride-actions">
            <Link to="/" className="btn btn-primary nav-btn">
              Выбрать самокат
            </Link>
          </div>
        </>
      )}
    </section>
  );
}
