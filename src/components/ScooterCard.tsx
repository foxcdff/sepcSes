import type { Scooter, ScooterStatus } from '../types';
import {
  getBatteryLevel,
  getScooterBlockReason,
  isScooterAvailable,
} from '../utils/scooter';

interface ScooterCardProps {
  scooter: Scooter;
  onSelectUnavailableNotice?: (scooter: Scooter) => void;
}

function getStatusClassName(status: ScooterStatus): string {
  switch (status) {
    case 'свободен':
      return 'status-badge status-free';
    case 'забронирован':
      return 'status-badge status-booked';
    case 'в поездке':
      return 'status-badge status-riding';
    case 'на обслуживании':
      return 'status-badge status-maintenance';
  }
}

export function ScooterCard({
  scooter,
  onSelectUnavailableNotice,
}: ScooterCardProps) {
  const available = isScooterAvailable(scooter);
  const blockReason = getScooterBlockReason(scooter);
  const batteryLevel = getBatteryLevel(scooter.battery);

  return (
    <article
      className={`scooter-card${available ? '' : ' scooter-card--unavailable'}`}
    >
      <div className="scooter-card-header">
        <h3 className="scooter-number">Самокат {scooter.number}</h3>
        <span className={getStatusClassName(scooter.status)}>
          {scooter.status}
        </span>
      </div>

      <div className="battery-block">
        <div className="battery-header">
          <span className="battery-label">Заряд</span>
          <span className="battery-value">{scooter.battery}%</span>
        </div>
        <div
          className="battery-track"
          role="progressbar"
          aria-label={`Заряд самоката ${scooter.number}`}
          aria-valuenow={scooter.battery}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className={`battery-fill battery-fill--${batteryLevel}`}
            style={{ width: `${scooter.battery}%` }}
          />
        </div>
      </div>

      <p
        className={`availability-text${
          available ? ' availability-text--ok' : ' availability-text--blocked'
        }`}
      >
        {available ? 'Доступен к аренде' : `Недоступен: ${blockReason}`}
      </p>

      <button
        type="button"
        className={`btn ${available ? 'btn-primary' : 'btn-disabled'} scooter-btn`}
        disabled={!available}
        onClick={() => {
          if (available && onSelectUnavailableNotice) {
            onSelectUnavailableNotice(scooter);
          }
        }}
      >
        {available ? 'Забронировать' : 'Недоступен'}
      </button>
    </article>
  );
}
