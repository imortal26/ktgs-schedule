import { COLLEGE_CONFIG } from '../config/college';
import type { BellSlot, Lesson, LiveStatus } from '../types/schedule';

export interface CollegeNow {
  dateStr: string;
  minutes: number;
  timeStr: string;
  weekday: number; // 1 (Mon) .. 7 (Sun)
}

export interface WeekDayInfo {
  dateStr: string;
  shortLabel: string;
  fullLabel: string;
  dayNumber: number;
  weekday: number;
  isToday: boolean;
}

const WEEKDAY_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const WEEKDAY_FULL = [
  'Понедельник',
  'Вторник',
  'Среда',
  'Четверг',
  'Пятница',
  'Суббота',
  'Воскресенье',
];

const MONTHS_GENITIVE = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];

const MONTHS_SHORT = [
  'янв',
  'фев',
  'мар',
  'апр',
  'мая',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
];

export function getCollegeNow(now: Date = new Date()): CollegeNow {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: COLLEGE_CONFIG.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    weekday: 'short',
  });

  const parts = formatter.formatToParts(now);
  const partMap: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      partMap[part.type] = part.value;
    }
  }

  const year = partMap.year ?? '2026';
  const month = partMap.month ?? '01';
  const day = partMap.day ?? '01';
  const hourRaw = Number.parseInt(partMap.hour ?? '0', 10);
  const hour = hourRaw === 24 ? 0 : hourRaw;
  const minute = Number.parseInt(partMap.minute ?? '0', 10);

  const weekdayMap: Record<string, number> = {
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
    Sun: 7,
  };

  return {
    dateStr: `${year}-${month}-${day}`,
    minutes: hour * 60 + minute,
    timeStr: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
    weekday: weekdayMap[partMap.weekday ?? 'Mon'] ?? 1,
  };
}

export function parseTimeToMinutes(hhmm: string): number {
  const clean = hhmm.trim();
  const [hStr, mStr] = clean.split(':');
  const h = Number.parseInt(hStr ?? '0', 10);
  const m = Number.parseInt(mStr ?? '0', 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function formatMinutesToTime(minutes: number): string {
  const clamped = ((minutes % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatCountdown(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  if (safe < 60) {
    return `${safe} мин`;
  }
  const hours = Math.floor(safe / 60);
  const rem = safe % 60;
  if (rem === 0) {
    return `${hours} ч`;
  }
  return `${hours} ч ${rem} мин`;
}

function parseIsoUtc(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function formatIsoUtc(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(dateStr: string, days: number): string {
  const dt = parseIsoUtc(dateStr);
  dt.setUTCDate(dt.getUTCDate() + days);
  return formatIsoUtc(dt);
}

export function getMondayOfWeek(dateStr: string): string {
  const dt = parseIsoUtc(dateStr);
  const jsDay = dt.getUTCDay(); // 0=Sun..6=Sat
  const diff = jsDay === 0 ? -6 : 1 - jsDay;
  dt.setUTCDate(dt.getUTCDate() + diff);
  return formatIsoUtc(dt);
}

export function getWeekdayNumber(dateStr: string): number {
  const dt = parseIsoUtc(dateStr);
  const jsDay = dt.getUTCDay();
  return jsDay === 0 ? 7 : jsDay;
}

export function getWeekDays(anchorDateStr: string, todayStr: string): WeekDayInfo[] {
  const monday = getMondayOfWeek(anchorDateStr);
  const days: WeekDayInfo[] = [];

  for (let i = 0; i < 6; i += 1) {
    const dateStr = addDays(monday, i);
    const dt = parseIsoUtc(dateStr);
    const dayNumber = dt.getUTCDate();
    days.push({
      dateStr,
      shortLabel: WEEKDAY_SHORT[i],
      fullLabel: WEEKDAY_FULL[i],
      dayNumber,
      weekday: i + 1,
      isToday: dateStr === todayStr,
    });
  }

  return days;
}

export function formatRussianDate(dateStr: string): string {
  if (!dateStr || !dateStr.includes('-')) return dateStr;
  const [, mStr, dStr] = dateStr.split('-');
  const mIdx = Number.parseInt(mStr, 10) - 1;
  const day = Number.parseInt(dStr, 10);
  const monthName = MONTHS_GENITIVE[mIdx] ?? '';
  return `${day} ${monthName}`;
}

export function formatRussianDateWithWeekday(dateStr: string): string {
  const wd = getWeekdayNumber(dateStr);
  const label = WEEKDAY_FULL[wd - 1] ?? '';
  return `${label}, ${formatRussianDate(dateStr)}`;
}

export function formatWeekRange(mondayStr: string): string {
  const saturdayStr = addDays(mondayStr, 5);
  const [, m1Str, d1Str] = mondayStr.split('-');
  const [, m2Str, d2Str] = saturdayStr.split('-');
  const m1 = Number.parseInt(m1Str, 10) - 1;
  const m2 = Number.parseInt(m2Str, 10) - 1;
  const d1 = Number.parseInt(d1Str, 10);
  const d2 = Number.parseInt(d2Str, 10);

  if (m1 === m2) {
    return `${d1} – ${d2} ${MONTHS_GENITIVE[m1]}`;
  }
  return `${d1} ${MONTHS_SHORT[m1]} – ${d2} ${MONTHS_SHORT[m2]}`;
}

export function sortLessonsByTime(lessons: Lesson[]): Lesson[] {
  return [...lessons].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    if (a.pairNumber !== b.pairNumber) return a.pairNumber - b.pairNumber;
    return a.subgroup - b.subgroup;
  });
}

function findNextFutureLesson(
  todayStr: string,
  allLessons: Lesson[],
): Lesson | null {
  const upcoming = sortLessonsByTime(allLessons).filter((l) => l.date > todayStr);
  return upcoming[0] ?? null;
}

export function computeLiveStatus(
  nowMinutes: number,
  todayStr: string,
  todayLessons: Lesson[],
  allLessons: Lesson[],
  bells: BellSlot[],
): LiveStatus {
  const sortedToday = sortLessonsByTime(todayLessons);
  if (sortedToday.length === 0) {
    return {
      kind: 'day_off',
      nextStudyLesson: findNextFutureLesson(todayStr, allLessons),
    };
  }

  // Group concurrent subgroup pairs by time window so we don't confuse two subgroups at the same slot
  const firstLesson = sortedToday[0];
  const firstStart = parseTimeToMinutes(firstLesson.startTime);

  if (nowMinutes < firstStart) {
    return {
      kind: 'before_classes',
      firstLesson,
      minutesUntilStart: firstStart - nowMinutes,
    };
  }

  // Check if currently inside any lesson
  for (let i = 0; i < sortedToday.length; i += 1) {
    const lesson = sortedToday[i];
    const start = parseTimeToMinutes(lesson.startTime);
    const end = parseTimeToMinutes(lesson.endTime);

    if (nowMinutes >= start && nowMinutes < end) {
      const totalMinutes = Math.max(1, end - start);
      const elapsedMinutes = Math.max(0, nowMinutes - start);
      const remainingMinutes = Math.max(0, end - nowMinutes);
      const progressPercent = Math.min(
        100,
        Math.max(0, Math.round((elapsedMinutes / totalMinutes) * 100)),
      );
      const nextLesson =
        sortedToday.find((candidate) => parseTimeToMinutes(candidate.startTime) >= end) ??
        null;

      return {
        kind: 'in_lesson',
        lesson,
        nextLesson,
        remainingMinutes,
        elapsedMinutes,
        totalMinutes,
        progressPercent,
      };
    }
  }

  // Check if currently on a break before the next lesson today
  const nextLessonToday = sortedToday.find(
    (lesson) => parseTimeToMinutes(lesson.startTime) > nowMinutes,
  );

  if (nextLessonToday) {
    const nextStart = parseTimeToMinutes(nextLessonToday.startTime);
    const prevLessons = sortedToday.filter(
      (lesson) => parseTimeToMinutes(lesson.endTime) <= nowMinutes,
    );
    const prevLesson = prevLessons[prevLessons.length - 1];
    const prevBell = prevLesson
      ? bells.find((b) => b.pairNumber === prevLesson.pairNumber)
      : undefined;

    const isConsecutivePair = Boolean(
      prevLesson && nextLessonToday.pairNumber === prevLesson.pairNumber + 1,
    );

    const gapDuration = prevLesson
      ? nextStart - parseTimeToMinutes(prevLesson.endTime)
      : nextStart - nowMinutes;

    const isLunchBreak = Boolean(
      isConsecutivePair &&
        (prevBell?.isLunchBreak || (gapDuration >= 20 && gapDuration < 60)),
    );

    const breakLabel = isLunchBreak
      ? 'Большая перемена • Обед'
      : gapDuration >= 60
        ? 'Окно между парами'
        : 'Перемена';

    return {
      kind: 'break',
      nextLesson: nextLessonToday,
      remainingMinutes: nextStart - nowMinutes,
      isLunchBreak,
      breakLabel,
    };
  }

  // All lessons today have ended
  const distinctPairs = new Set(sortedToday.map((l) => l.pairNumber)).size;
  return {
    kind: 'after_classes',
    completedCount: distinctPairs,
    nextStudyLesson: findNextFutureLesson(todayStr, allLessons),
  };
}
