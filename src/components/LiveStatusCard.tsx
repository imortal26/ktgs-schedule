import { Clock, Coffee, MapPin, Sparkles, User } from 'lucide-react';
import type { LiveStatus } from '../types/schedule';
import {
  formatCountdown,
  formatRussianDateWithWeekday,
} from '../utils/timeUtils';

interface LiveStatusCardProps {
  status: LiveStatus;
  collegeTimeStr: string;
}

export function LiveStatusCard({
  status,
  collegeTimeStr,
}: LiveStatusCardProps) {
  if (status.kind === 'in_lesson') {
    const { lesson, nextLesson, remainingMinutes, progressPercent } = status;
    return (
      <section
        id="live-status-card"
        className="live-card live-card--active"
        aria-label="Текущая пара"
      >
        <div className="live-card-top">
          <span className="live-badge live-badge--active">
            <Clock size={12} />
            Идёт {lesson.pairNumber}-я пара
          </span>
          <span className="live-timer mono-num">
            До конца: {formatCountdown(remainingMinutes)}
          </span>
        </div>

        <p className="live-subject">{lesson.subject}</p>

        <div className="live-meta">
          <span className="live-meta-item">
            <MapPin size={13} />
            Ауд. {lesson.room}
          </span>
          <span className="live-meta-item">
            <User size={13} />
            {lesson.teacher}
          </span>
          <span className="live-meta-item mono-num">
            {lesson.startTime}–{lesson.endTime}
          </span>
        </div>

        <div
          className="live-progress-track"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="live-progress-fill"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {nextLesson && (
          <div className="live-next-hint">
            <span className="live-next-subject">
              Далее ({nextLesson.pairNumber}-я): {nextLesson.subject}
            </span>
            <span className="mono-num">
              {nextLesson.startTime} • {nextLesson.room}
            </span>
          </div>
        )}
      </section>
    );
  }

  if (status.kind === 'break') {
    const { nextLesson, remainingMinutes, breakLabel } = status;
    return (
      <section
        id="live-status-card"
        className="live-card live-card--break"
        aria-label="Текущая перемена"
      >
        <div className="live-card-top">
          <span className="live-badge live-badge--break">
            <Coffee size={12} />
            {breakLabel}
          </span>
          <span className="live-timer mono-num">
            До {nextLesson.pairNumber}-й пары: {formatCountdown(remainingMinutes)}
          </span>
        </div>

        <p className="live-subject">Следующая: {nextLesson.subject}</p>

        <div className="live-meta">
          <span className="live-meta-item">
            <MapPin size={13} />
            Ауд. {nextLesson.room}
          </span>
          <span className="live-meta-item">
            <User size={13} />
            {nextLesson.teacher}
          </span>
          <span className="live-meta-item mono-num">
            Начало в {nextLesson.startTime}
          </span>
        </div>
      </section>
    );
  }

  if (status.kind === 'before_classes') {
    const { firstLesson, minutesUntilStart } = status;
    return (
      <section
        id="live-status-card"
        className="live-card"
        aria-label="Занятия скоро начнутся"
      >
        <div className="live-card-top">
          <span className="live-badge live-badge--idle">
            <Clock size={12} />
            До 1-й пары сегодня
          </span>
          <span className="live-timer mono-num">
            Через {formatCountdown(minutesUntilStart)}
          </span>
        </div>

        <p className="live-subject">{firstLesson.subject}</p>

        <div className="live-meta">
          <span className="live-meta-item mono-num">
            {firstLesson.pairNumber}-я пара ({firstLesson.startTime})
          </span>
          <span className="live-meta-item">
            <MapPin size={13} />
            Ауд. {firstLesson.room}
          </span>
          <span className="live-meta-item">
            <User size={13} />
            {firstLesson.teacher}
          </span>
        </div>
      </section>
    );
  }

  if (status.kind === 'after_classes') {
    const { completedCount, nextStudyLesson } = status;
    return (
      <section
        id="live-status-card"
        className="live-card"
        aria-label="Пары на сегодня завершены"
      >
        <div className="live-card-top">
          <span className="live-badge live-badge--idle">
            <Sparkles size={12} />
            Пары на сегодня завершены
          </span>
          <span className="live-timer mono-num">СПб • {collegeTimeStr}</span>
        </div>

        <p className="live-subject">
          Пройдено пар за день: {completedCount}
        </p>

        {nextStudyLesson && (
          <div className="live-next-hint">
            <span className="live-next-subject">
              Следующая ({formatRussianDateWithWeekday(nextStudyLesson.date)}):{' '}
              {nextStudyLesson.subject}
            </span>
            <span className="mono-num">{nextStudyLesson.startTime}</span>
          </div>
        )}
      </section>
    );
  }

  return (
    <section
      id="live-status-card"
      className="live-card"
      aria-label="Сегодня пар нет"
    >
      <div className="live-card-top">
        <span className="live-badge live-badge--idle">
          <Sparkles size={12} />
          Сегодня пар нет
        </span>
        <span className="live-timer mono-num">СПб • {collegeTimeStr}</span>
      </div>

      <p className="live-subject">Свободный день или выходной</p>

      {status.nextStudyLesson && (
        <div className="live-next-hint">
          <span className="live-next-subject">
            Ближайшая ({formatRussianDateWithWeekday(status.nextStudyLesson.date)}
            ): {status.nextStudyLesson.subject}
          </span>
          <span className="mono-num">{status.nextStudyLesson.startTime}</span>
        </div>
      )}
    </section>
  );
}
