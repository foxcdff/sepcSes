import { NavLink, Link } from 'react-router-dom';

export function Header() {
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
            Поездка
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
