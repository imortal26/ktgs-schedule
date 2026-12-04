import { ArrowRight, Clock } from 'lucide-react';
import { KTGS_BELLS } from '../config/bells';
import { parseTimeToMinutes } from '../utils/timeUtils';

interface MiniBellsCardProps {
  nowMinutes: number;
  weekday: number;
  onOpenBells: () => void;
}

export function MiniBellsCard({
  nowMinutes,
  weekday,
  onOpenBells,
}: MiniBellsCardProps) {
  const isStudyDay = weekday >= 1 && weekday <= 6;

  return (
    <section
      className="glass-card mini-bells-card desktop-only"
      aria-label="Краткое расписание звонков"
    >
      <div className="mini-bells-header">
        <span className="mini-bells-title">
          <Clock size={14} />
          Звонки сегодня
        </span>
        <button
          id="btn-mini-bells-more"
          type="button"
          className="mini-bells-link"
          onClick={onOpenBells}
        >
          Подробнее
          <ArrowRight size={13} />
        </button>
      </div>

      <div className="mini-bells-grid">
        {KTGS_BELLS.map((slot) => {
          const startMin = parseTimeToMinutes(slot.startTime);
          const endMin = parseTimeToMinutes(slot.endTime);
          const isActive =
            isStudyDay && nowMinutes >= startMin && nowMinutes < endMin;

          return (
            <div
              key={slot.pairNumber}
              className={`mini-bell-cell ${
                isActive ? 'mini-bell-cell--active' : ''
              }`}
            >
              <span className="mini-bell-num mono-num">{slot.pairNumber}</span>
              <span className="mini-bell-time mono-num">
                {slot.startTime}–{slot.endTime}
              </span>
            </div>
          );
        })}
      </div>

      <p className="mini-bells-note">
        Большая перемена (обед) 40 мин после 2-й пары: 12:10–12:50
      </p>
    </section>
  );
}
