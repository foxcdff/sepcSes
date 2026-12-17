import type { ClientProfile } from '../types';

const CLIENT_PROFILE_KEY = 'scooter_rental_client_profile';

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
