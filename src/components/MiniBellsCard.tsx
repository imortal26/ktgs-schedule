import { ArrowRight, Clock } from 'lucide-react';
import type { Group, ResolvedBellSchedule } from '../types/schedule';
import { formatLunchSummary } from '../utils/bellUtils';
import { parseTimeToMinutes } from '../utils/timeUtils';

interface MiniBellsCardProps {
  nowMinutes: number;
  weekday: number;
  selectedGroup: Group | null;
  bellSchedule: ResolvedBellSchedule;
  onOpenBells: () => void;
}

export function MiniBellsCard({
  nowMinutes,
  weekday,
  selectedGroup,
  bellSchedule,
  onOpenBells,
}: MiniBellsCardProps) {
  const isStudyDay = weekday >= 1 && weekday <= 6;
  const displaySlots = bellSchedule.hasTodayVariant
    ? bellSchedule.todaySlots
    : bellSchedule.slots;

  const lunchSummary = formatLunchSummary(displaySlots);
  const footerNote = lunchSummary
    ? `${bellSchedule.hasTodayVariant ? 'Сегодня особый график • ' : ''}${lunchSummary}`
    : bellSchedule.source !== 'default' && selectedGroup
      ? `${bellSchedule.hasTodayVariant ? 'Сегодня особый график • ' : ''}По расписанию гр. ${selectedGroup.name} из ЭИОС`
      : 'Базовый шаблон звонков КТиПТ';

  return (
    <section
      className="glass-card mini-bells-card desktop-only"
      aria-label="Краткое расписание звонков"
    >
      <div className="mini-bells-header">
        <span className="mini-bells-title">
          <Clock size={14} />
          {selectedGroup ? `Звонки • гр. ${selectedGroup.name}` : 'Звонки сегодня'}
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
        {displaySlots.map((slot) => {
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

      <p className="mini-bells-note">{footerNote}</p>
    </section>
  );
}
