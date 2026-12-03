import { CalendarCheck2 } from 'lucide-react';
import type { Lesson, LiveStatus } from '../types/schedule';
import {
  formatRussianDateWithWeekday,
  parseTimeToMinutes,
  sortLessonsByTime,
} from '../utils/timeUtils';
import { LessonCard } from './LessonCard';

interface DayScheduleProps {
  selectedDateStr: string;
  todayStr: string;
  nowMinutes: number;
  lessons: Lesson[];
  liveStatus: LiveStatus;
  loading: boolean;
}

function pluralizePairs(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} пара`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) {
    return `${count} пары`;
  }
  return `${count} пар`;
}

export function DaySchedule({
  selectedDateStr,
  todayStr,
  nowMinutes,
  lessons,
  liveStatus,
  loading,
}: DayScheduleProps) {
  const sorted = sortLessonsByTime(lessons);
  const distinctCount = new Set(sorted.map((l) => l.pairNumber)).size;
  const isToday = selectedDateStr === todayStr;

  return (
    <section aria-label="Расписание на выбранный день">
      <div className="day-section-header">
        <h2 className="day-section-title">
          {formatRussianDateWithWeekday(selectedDateStr)}
          {isToday ? ' • Сегодня' : ''}
        </h2>
        {!loading && sorted.length > 0 && (
          <span className="day-section-count">
            {pluralizePairs(distinctCount)}
          </span>
        )}
      </div>

      {loading ? (
        <div className="lessons-list" style={{ marginTop: 10 }}>
          <div className="skeleton-card" />
          <div className="skeleton-card" />
          <div className="skeleton-card" />
        </div>
      ) : sorted.length === 0 ? (
        <div className="empty-state-card" style={{ marginTop: 10 }}>
          <div className="empty-state-icon" aria-hidden="true">
            <CalendarCheck2 size={22} />
          </div>
          <p className="empty-state-title">Занятий нет</p>
          <p className="empty-state-desc">
            На этот день пары не поставлены. Можно посмотреть другие дни недели
            или заглянуть во вкладку «Замены».
          </p>
        </div>
      ) : (
        <div className="lessons-list" style={{ marginTop: 10 }}>
          {sorted.map((lesson, idx) => {
            const prev = idx > 0 ? sorted[idx - 1] : null;
            const hasGap = prev && lesson.pairNumber - prev.pairNumber > 1;
            const skippedCount = prev ? lesson.pairNumber - prev.pairNumber - 1 : 0;

            const isActive =
              isToday &&
              liveStatus.kind === 'in_lesson' &&
              liveStatus.lesson.id === lesson.id;

            const isPast =
              selectedDateStr < todayStr ||
              (isToday && parseTimeToMinutes(lesson.endTime) <= nowMinutes);

            return (
              <div key={lesson.id} style={{ display: 'contents' }}>
                {hasGap && (
                  <div className="window-gap-divider">
                    Окно • свободно {pluralizePairs(skippedCount)}
                  </div>
                )}
                <LessonCard
                  lesson={lesson}
                  isActive={isActive}
                  isPast={isPast}
                  progressPercent={
                    isActive && liveStatus.kind === 'in_lesson'
                      ? liveStatus.progressPercent
                      : 0
                  }
                  remainingMinutes={
                    isActive && liveStatus.kind === 'in_lesson'
                      ? liveStatus.remainingMinutes
                      : 0
                  }
                />
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
