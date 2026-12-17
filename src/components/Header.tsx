import { NavLink, Link } from 'react-router-dom';

interface HeaderProps {
  hasActiveBooking: boolean;
  hasActiveRide: boolean;
}

export function Header({ hasActiveBooking, hasActiveRide }: HeaderProps) {
  let rideLabel = 'Поездка';
  if (hasActiveRide) {
    rideLabel = 'Поездка (в пути)';
  } else if (hasActiveBooking) {
    rideLabel = 'Поездка (бронь)';
  }

  return (
    <header className="header">
      <div className="header-inner">
        <Link to="/" className="brand">
          Прокат самокатов
        </Link>

        <nav className="nav" aria-label="Основная навигация">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              isActive ? 'nav-link active' : 'nav-link'
            }
          >
            Самокаты
          </NavLink>
          <NavLink
            to="/ride"
            className={({ isActive }) =>
              isActive ? 'nav-link active' : 'nav-link'
            }
          >
            {rideLabel}
          </NavLink>
          <NavLink
            to="/history"
            className={({ isActive }) =>
              isActive ? 'nav-link active' : 'nav-link'
            }
          >
            История
          </NavLink>
        </nav>
      </div>
    </header>
  );
}
