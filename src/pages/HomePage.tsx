import { useState } from 'react';
import scootersData from '../data/scooters.json';
import { ClientProfileCard } from '../components/ClientProfileCard';
import { ScooterCard } from '../components/ScooterCard';
import type { ClientProfile, Scooter } from '../types';
import { isScooterAvailable } from '../utils/scooter';

interface HomePageProps {
  profile: ClientProfile | null;
  onSaveProfile: (profile: ClientProfile) => void;
}

const initialScooters = scootersData as Scooter[];

export function HomePage({ profile, onSaveProfile }: HomePageProps) {
  const [notice, setNotice] = useState('');
  const availableCount = initialScooters.filter(isScooterAvailable).length;

  const handleSelectScooter = (scooter: Scooter) => {
    setNotice(
      `Самокат ${scooter.number} доступен. Функция бронирования будет добавлена на следующем этапе.`
    );
  };

  return (
    <div className="home-layout">
      <ClientProfileCard profile={profile} onSave={onSaveProfile} />

      <section className="page-card" aria-label="Список самокатов">
        <div className="catalog-header">
          <div>
            <h1 className="page-title">Самокаты</h1>
            <p className="page-description">
              Всего: {initialScooters.length} · Доступно для аренды:{' '}
              {availableCount}
            </p>
          </div>
        </div>

        {notice && (
          <p className="info-banner" role="status">
            {notice}
          </p>
        )}

        <div className="scooter-grid">
          {initialScooters.map((scooter) => (
            <ScooterCard
              key={scooter.id}
              scooter={scooter}
              onSelectUnavailableNotice={handleSelectScooter}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
