import { useState, type FormEvent } from 'react';
import type { ClientProfile } from '../types';

interface ClientProfileCardProps {
  profile: ClientProfile | null;
  onSave: (profile: ClientProfile) => void;
}

export function ClientProfileCard({ profile, onSave }: ClientProfileCardProps) {
  const [isEditing, setIsEditing] = useState(profile === null);
  const [name, setName] = useState(profile?.name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [error, setError] = useState('');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();

    if (!trimmedName || !trimmedPhone) {
      setError('Пожалуйста, укажите имя и номер телефона.');
      return;
    }

    onSave({ name: trimmedName, phone: trimmedPhone });
    setName(trimmedName);
    setPhone(trimmedPhone);
    setError('');
    setIsEditing(false);
  };

  const handleEditClick = () => {
    setName(profile?.name ?? '');
    setPhone(profile?.phone ?? '');
    setError('');
    setIsEditing(true);
  };

  const handleCancelClick = () => {
    setName(profile?.name ?? '');
    setPhone(profile?.phone ?? '');
    setError('');
    setIsEditing(false);
  };

  if (profile && !isEditing) {
    return (
      <section className="page-card profile-card" aria-label="Профиль клиента">
        <div className="profile-summary">
          <div>
            <h2 className="section-title">Профиль клиента</h2>
            <p className="profile-info">
              <strong>{profile.name}</strong> · {profile.phone}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleEditClick}
          >
            Изменить
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="page-card profile-card" aria-label="Профиль клиента">
      <h2 className="section-title">
        {profile ? 'Редактирование профиля' : 'Данные клиента'}
      </h2>
      <p className="section-subtitle">
        {profile
          ? 'Вы можете обновить имя и номер телефона.'
          : 'Укажите имя и номер телефона для дальнейшей работы с прокатом.'}
      </p>

      <form className="profile-form" onSubmit={handleSubmit} noValidate>
        <div className="form-field">
          <label htmlFor="client-name" className="form-label">
            Имя
          </label>
          <input
            id="client-name"
            type="text"
            className="form-input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Например, Айдана"
            autoComplete="name"
          />
        </div>

        <div className="form-field">
          <label htmlFor="client-phone" className="form-label">
            Телефон
          </label>
          <input
            id="client-phone"
            type="tel"
            className="form-input"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="Например, +7 700 123 45 67"
            autoComplete="tel"
          />
        </div>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <div className="form-actions">
          <button type="submit" className="btn btn-primary">
            Сохранить
          </button>
          {profile && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleCancelClick}
            >
              Отмена
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
