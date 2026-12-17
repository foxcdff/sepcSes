import { Link, useNavigate } from 'react-router-dom';
import { ClientProfileCard } from '../components/ClientProfileCard';
import { ScooterCard } from '../components/ScooterCard';
import type { Booking, ClientProfile, Ride, Scooter } from '../types';
import { isScooterAvailable } from '../utils/scooter';

interface HomePageProps {
  profile: ClientProfile | null;
  scooters: Scooter[];
  booking: Booking | null;
  ride: Ride | null;
  errorMessage: string;
  noticeMessage: string;
  onSaveProfile: (profile: ClientProfile) => void;
  onBookScooter: (scooterId: string) => boolean;
}

export function HomePage({
  profile,
  scooters,
  booking,
  ride,
  errorMessage,
  noticeMessage,
  onSaveProfile,
  onBookScooter,
}: HomePageProps) {
  const navigate = useNavigate();
  const availableCount = scooters.filter(isScooterAvailable).length;

  const handleBook = (scooter: Scooter) => {
    const ok = onBookScooter(scooter.id);
    if (ok) {
      navigate('/ride');
    }
  };

  return (
    <div className="home-layout">
      <ClientProfileCard profile={profile} onSave={onSaveProfile} />

      <section className="page-card" aria-label="Список самокатов">
        <div className="catalog-header">
          <div>
            <h1 className="page-title">Самокаты</h1>
            <p className="page-description">
              Всего: {scooters.length} · Доступно для аренды: {availableCount}
            </p>
            <p className="demo-note">
              Время поездки и бронирования отображается в реальном времени.
            </p>
          </div>
        </div>

        {(booking || ride) && (
          <div className="info-banner" role="status">
            {ride ? (
              <span>
                У вас идёт поездка на самокате{' '}
                <strong>{ride.scooterNumber}</strong>.{' '}
              </span>
            ) : (
              <span>
                У вас активна бронь на самокат{' '}
                <strong>{booking?.scooterNumber}</strong>.{' '}
              </span>
            )}
            <Link to="/ride" className="inline-link">
              Перейти к поездке
            </Link>
          </div>
        )}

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

        <div className="scooter-grid">
          {scooters.map((scooter) => (
            <ScooterCard
              key={scooter.id}
              scooter={scooter}
              onBook={handleBook}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
