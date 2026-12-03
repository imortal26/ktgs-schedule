import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Lesson } from '../types/schedule';
import { formatWeekRange, type WeekDayInfo } from '../utils/timeUtils';

interface WeekStripProps {
  weekMondayStr: string;
  weekDays: WeekDayInfo[];
  selectedDateStr: string;
  isCurrentWeek: boolean;
  weekLessons: Lesson[];
  onSelectDate: (dateStr: string) => void;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onGoToday: () => void;
}

export function WeekStrip({
  weekMondayStr,
  weekDays,
  selectedDateStr,
  isCurrentWeek,
  weekLessons,
  onSelectDate,
  onPrevWeek,
  onNextWeek,
  onGoToday,
}: WeekStripProps) {
  return (
    <section
      className="week-strip-card"
      aria-label="Выбор дня учебной недели"
    >
      <div className="week-nav-row">
        <div className="week-range-group">
          <span className="week-range-title">
            {formatWeekRange(weekMondayStr)}
          </span>
          {!isCurrentWeek && (
            <button
              id="btn-week-today"
              type="button"
              className="today-chip"
              onClick={onGoToday}
            >
              Сегодня
            </button>
          )}
        </div>

        <div className="week-arrows">
          <button
            id="btn-week-prev"
            type="button"
            className="week-arrow-btn"
            onClick={onPrevWeek}
            aria-label="Предыдущая неделя"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            id="btn-week-next"
            type="button"
            className="week-arrow-btn"
            onClick={onNextWeek}
            aria-label="Следующая неделя"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div className="week-days-grid" role="tablist" aria-label="Дни недели">
        {weekDays.map((day) => {
          const dayLessons = weekLessons.filter((l) => l.date === day.dateStr);
          const hasSub = dayLessons.some((l) => l.isSubstitution);
          const hasLessons = dayLessons.length > 0;
          const isSelected = day.dateStr === selectedDateStr;

          return (
            <button
              key={day.dateStr}
              id={`btn-day-${day.dateStr}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              className={`day-pill ${
                day.isToday ? 'day-pill--today' : ''
              } ${isSelected ? 'day-pill--selected' : ''}`}
              onClick={() => onSelectDate(day.dateStr)}
            >
              <span className="day-pill-short">{day.shortLabel}</span>
              <span className="day-pill-num mono-num">{day.dayNumber}</span>
              <span className="day-pill-dots" aria-hidden="true">
                {hasLessons && <span className="day-dot" />}
                {hasSub && <span className="day-dot day-dot--sub" />}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
