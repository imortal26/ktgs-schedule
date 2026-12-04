import { MapPin, RefreshCw, User } from 'lucide-react';
import type { Lesson, LessonType } from '../types/schedule';
import { formatCountdown } from '../utils/timeUtils';

interface LessonCardProps {
  lesson: Lesson;
  isActive: boolean;
  isPast: boolean;
  progressPercent?: number;
  remainingMinutes?: number;
}

const TYPE_LABELS: Record<LessonType, string> = {
  lecture: 'Лекция',
  practice: 'Практика',
  lab: 'Лаб. работа',
  mdk: 'МДК',
  exam: 'Аттестация',
  other: 'Занятие',
};

export function LessonCard({
  lesson,
  isActive,
  isPast,
  progressPercent = 0,
  remainingMinutes = 0,
}: LessonCardProps) {
  const cardClasses = [
    'lesson-card',
    isActive ? 'lesson-card--active' : '',
    lesson.isSubstitution ? 'lesson-card--sub' : '',
    isPast && !isActive ? 'lesson-card--past' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <article className={cardClasses} id={`lesson-${lesson.id}`}>
      <div className="lesson-time-col">
        <span className="lesson-pair-badge mono-num">{lesson.pairNumber}</span>
        <span className="lesson-start mono-num">{lesson.startTime}</span>
        <span className="lesson-end mono-num">{lesson.endTime}</span>
      </div>

      <div className="lesson-body">
        <div className="lesson-badges-row">
          {isActive && (
            <span className="pill-tag pill-tag--live">Сейчас идёт</span>
          )}
          {lesson.isSubstitution && (
            <span className="pill-tag pill-tag--sub">
              <RefreshCw size={10} />
              Замена
            </span>
          )}
          <span
            className={`pill-tag pill-tag--type pill-tag--type-${lesson.lessonType}`}
          >
            {TYPE_LABELS[lesson.lessonType]}
          </span>
          {lesson.subgroup > 0 && (
            <span className="pill-tag pill-tag--subgroup">
              П/г {lesson.subgroup}
            </span>
          )}
        </div>

        <h3 className="lesson-subject">{lesson.subject}</h3>

        {lesson.isSubstitution &&
          (lesson.originalSubject || lesson.substitutionNote) && (
            <div className="lesson-sub-diff">
              <strong>Было:</strong>{' '}
              {lesson.substitutionNote || lesson.originalSubject}
            </div>
          )}

        <div className="lesson-footer">
          <span className="lesson-teacher">
            <User size={13} />
            {lesson.teacher}
          </span>
          <span className="lesson-room">
            <MapPin size={12} />
            {lesson.room}
          </span>
        </div>

        {isActive && (
          <div className="lesson-inline-progress">
            <div className="lesson-inline-track">
              <div
                className="lesson-inline-fill"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <span className="lesson-inline-left mono-num">
              −{formatCountdown(remainingMinutes)}
            </span>
          </div>
        )}
      </div>
    </article>
  );
}
