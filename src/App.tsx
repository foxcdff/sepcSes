import { useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Header } from './components/Header';
import { HomePage } from './pages/HomePage';
import { RidePage } from './pages/RidePage';
import { HistoryPage } from './pages/HistoryPage';
import type { ClientProfile } from './types';
import { loadClientProfile, saveClientProfile } from './utils/storage';

export function App() {
  const [profile, setProfile] = useState<ClientProfile | null>(() =>
    loadClientProfile()
  );

  const handleSaveProfile = (nextProfile: ClientProfile) => {
    saveClientProfile(nextProfile);
    setProfile(nextProfile);
  };

  return (
    <div className="app">
      <Header />
      <main className="main">
        <Routes>
          <Route
            path="/"
            element={
              <HomePage profile={profile} onSaveProfile={handleSaveProfile} />
            }
          />
          <Route path="/ride" element={<RidePage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
