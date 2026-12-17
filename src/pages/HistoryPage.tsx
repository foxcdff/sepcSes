import { Link } from 'react-router-dom';
import type { HistoryItem } from '../types';
import { filterRecentHistory } from '../utils/history';
import { formatDateTime, formatDuration } from '../utils/time';

interface HistoryPageProps {
  history: HistoryItem[];
  now: number;
}

export function HistoryPage({ history, now }: HistoryPageProps) {
  const recentHistory = filterRecentHistory(history, now);

  return (
    <section className="page-card">
      <div className="catalog-header">
        <h1 className="page-title">История поездок</h1>
        <p className="page-description">
          Отображаются завершённые поездки за последние 30 календарных дней.
        </p>
      </div>

      {recentHistory.length === 0 ? (
        <div className="empty-state">
          <p className="page-description">
            За последние 30 календарных дней завершённых поездок нет.
          </p>
          <div className="ride-actions">
            <Link to="/" className="btn btn-primary nav-btn">
              Выбрать самокат
            </Link>
          </div>
        </div>
      ) : (
        <ul className="history-list">
          {recentHistory.map((item) => (
            <li key={item.id} className="history-item">
              <div className="history-item-main">
                <strong className="history-scooter">
                  Самокат {item.scooterNumber}
                </strong>
                <span className="history-date">
                  {formatDateTime(item.endedAt)}
                </span>
              </div>
              <div className="history-item-meta">
                <span className="history-duration">
                  {formatDuration(
                    item.durationSeconds ?? item.durationMinutes * 60
                  )}
                </span>
                <strong className="history-cost">{item.totalCost} ₸</strong>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
