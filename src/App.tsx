import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Header } from './components/Header';
import { HomePage } from './pages/HomePage';
import { RidePage } from './pages/RidePage';
import { HistoryPage } from './pages/HistoryPage';
import type { ClientProfile, HistoryItem } from './types';
import {
  bookScooter,
  cancelBooking,
  finishRide,
  startRide,
  syncExpiredBooking,
  type RentalState,
} from './utils/rentalState';
import {
  loadRentalState,
  saveClientProfile,
  saveRentalState,
} from './utils/storage';

export function App() {
  const [rentalState, setRentalState] = useState<RentalState>(() => {
    const loaded = loadRentalState();
    const { state, expired } = syncExpiredBooking(loaded, Date.now());
    if (expired) {
      saveRentalState(state);
    }
    return state;
  });
  const [now, setNow] = useState<number>(() => Date.now());
  const [errorMessage, setErrorMessage] = useState('');
  const [noticeMessage, setNoticeMessage] = useState('');
  const [lastFinishedRide, setLastFinishedRide] = useState<HistoryItem | null>(
    null
  );

  useEffect(() => {
    if (!rentalState.booking && !rentalState.ride) {
      return;
    }

    const timerId = window.setInterval(() => {
      const currentTime = Date.now();
      setNow(currentTime);

      setRentalState((prev) => {
        if (!prev.booking) {
          return prev;
        }
        const { state, expired } = syncExpiredBooking(prev, currentTime);
        if (expired) {
          saveRentalState(state);
          setNoticeMessage(
            'Срок брони истёк (10 минут). Самокат снова свободен.'
          );
          setErrorMessage('');
        }
        return state;
      });
    }, 250);

    return () => window.clearInterval(timerId);
  }, [rentalState.booking, rentalState.ride]);

  const handleSaveProfile = (nextProfile: ClientProfile) => {
    saveClientProfile(nextProfile);
    setRentalState((prev) => ({
      ...prev,
      profile: nextProfile,
    }));
    setErrorMessage('');
  };

  const handleBookScooter = (scooterId: string): boolean => {
    const currentTime = Date.now();
    setNow(currentTime);
    const result = bookScooter(rentalState, scooterId, currentTime);
    setRentalState(result.state);
    saveRentalState(result.state);

    if (!result.ok) {
      setErrorMessage(result.error ?? 'Не удалось забронировать самокат.');
      if (result.expiredBooking) {
        setNoticeMessage('Предыдущая бронь истекла.');
      }
      return false;
    }

    setLastFinishedRide(null);
    setErrorMessage('');
    setNoticeMessage('');
    return true;
  };

  const handleCancelBooking = () => {
    const currentTime = Date.now();
    setNow(currentTime);
    const result = cancelBooking(rentalState, currentTime);
    setRentalState(result.state);
    saveRentalState(result.state);

    if (!result.ok) {
      setErrorMessage(result.error ?? 'Не удалось отменить бронь.');
      return;
    }

    setErrorMessage('');
    setNoticeMessage('Бронь отменена бесплатно (0 ₸). Самокат снова свободен.');
  };

  const handleStartRide = () => {
    const currentTime = Date.now();
    setNow(currentTime);
    const result = startRide(rentalState, currentTime);
    setRentalState(result.state);
    saveRentalState(result.state);

    if (!result.ok) {
      setErrorMessage(result.error ?? 'Не удалось начать поездку.');
      return;
    }

    setLastFinishedRide(null);
    setErrorMessage('');
    setNoticeMessage('');
  };

  const handleFinishRide = () => {
    const currentTime = Date.now();
    setNow(currentTime);
    const result = finishRide(rentalState, currentTime);
    setRentalState(result.state);
    saveRentalState(result.state);

    if (!result.ok) {
      setErrorMessage(result.error ?? 'Не удалось завершить поездку.');
      return;
    }

    setLastFinishedRide(result.finishedItem ?? null);
    setErrorMessage('');
    setNoticeMessage('');
  };

  return (
    <div className="app">
      <Header
        hasActiveBooking={rentalState.booking !== null}
        hasActiveRide={rentalState.ride !== null}
      />
      <main className="main">
        <Routes>
          <Route
            path="/"
            element={
              <HomePage
                profile={rentalState.profile}
                scooters={rentalState.scooters}
                booking={rentalState.booking}
                ride={rentalState.ride}
                errorMessage={errorMessage}
                noticeMessage={noticeMessage}
                onSaveProfile={handleSaveProfile}
                onBookScooter={handleBookScooter}
              />
            }
          />
          <Route
            path="/ride"
            element={
              <RidePage
                now={now}
                booking={rentalState.booking}
                ride={rentalState.ride}
                scooters={rentalState.scooters}
                lastFinishedRide={lastFinishedRide}
                errorMessage={errorMessage}
                noticeMessage={noticeMessage}
                onCancelBooking={handleCancelBooking}
                onStartRide={handleStartRide}
                onFinishRide={handleFinishRide}
              />
            }
          />
          <Route
            path="/history"
            element={<HistoryPage history={rentalState.history} now={now} />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
