import { getBellForPair } from '../config/bells';
import type {
  Group,
  Lesson,
  LessonType,
  SubstitutionItem,
} from '../types/schedule';

export interface RawEiosGroup {
  id: number;
  name: string;
  kurs?: number | null;
  facul?: string | null;
  facultyID?: number | null;
  yearName?: string | null;
}

export interface RawEiosLesson {
  код?: number;
  id?: number;
  дата?: string;
  датаНачала?: string;
  датаОкончания?: string;
  начало?: string;
  конец?: string;
  деньНедели?: number;
  день_недели?: string;
  код_Семестра?: number;
  типНедели?: number;
  номерПодгруппы?: number;
  дисциплина?: string;
  преподаватель?: string;
  кодПреподавателя?: number;
  фиоПреподавателя?: string;
  аудитория?: string;
  учебныйГод?: string;
  группа?: string;
  номерЗанятия?: number;
  цвет?: string;
  замена?: boolean;
}

export function inferCourseFromGroupName(name: string): number {
  const trimmed = name.trim();
  const match = /^(\d)/.exec(trimmed);
  if (!match) return 1;
  const digit = Number.parseInt(match[1], 10);
  if (digit >= 1 && digit <= 6) return digit;
  return 1;
}

export function normalizeGroupKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, '');
}

export function normalizeEiosGroup(raw: RawEiosGroup): Group {
  const cleanName = (raw.name ?? '').trim();
  const course =
    typeof raw.kurs === 'number' && raw.kurs >= 1 && raw.kurs <= 6
      ? raw.kurs
      : inferCourseFromGroupName(cleanName);

  const department =
    raw.facul && raw.facul.trim().length > 0
      ? raw.facul.trim()
      : 'Основное отделение';

  return {
    id: raw.id,
    name: cleanName,
    course,
    department,
    facultyId: typeof raw.facultyID === 'number' ? raw.facultyID : undefined,
    yearName: raw.yearName ?? undefined,
  };
}

export function parseLessonMeta(
  rawSubject: string,
  rawSubgroup = 0,
): {
  subject: string;
  lessonType: LessonType;
  subgroup: number;
} {
  let clean = rawSubject.replace(/\s+/g, ' ').trim();
  let lessonType: LessonType = 'other';
  let subgroup = rawSubgroup;

  // Detect subgroup like ", п/г 1" or "(п/г 2)"
  const subMatch = /(?:,|\s|\()*(?:п\/г|подгр\.?|подгруппа)\s*(\d)\)?/i.exec(clean);
  if (subMatch) {
    subgroup = Number.parseInt(subMatch[1], 10);
    clean = clean.replace(subMatch[0], '').trim();
  }

  // Detect leading or embedded lesson type markers
  if (/^(лек\.?|л\.?)\s+/i.test(clean)) {
    lessonType = 'lecture';
    clean = clean.replace(/^(лек\.?|л\.?)\s+/i, '').trim();
  } else if (/^(пр\.?|практ\.?)\s+/i.test(clean)) {
    lessonType = 'practice';
    clean = clean.replace(/^(пр\.?|практ\.?)\s+/i, '').trim();
  } else if (/^(лаб\.?|л\.р\.?)\s+/i.test(clean)) {
    lessonType = 'lab';
    clean = clean.replace(/^(лаб\.?|л\.р\.?)\s+/i, '').trim();
  } else if (/^(экз\.?|зач\.?|конс\.?)\s+/i.test(clean)) {
    lessonType = 'exam';
  } else if (/^МДК/i.test(clean)) {
    lessonType = 'mdk';
  } else if (/лабораторная/i.test(clean)) {
    lessonType = 'lab';
  } else if (/экзамен|зачет|зачёт/i.test(clean)) {
    lessonType = 'exam';
  } else if (/практик/i.test(clean)) {
    lessonType = 'practice';
  }

  // Trim trailing punctuation leftover after stripping subgroup
  clean = clean.replace(/[,\s]+$/, '').trim();

  return {
    subject: clean || rawSubject.trim(),
    lessonType,
    subgroup,
  };
}

function normalizeTimeValue(rawTime?: string, fallbackTime = '09:00'): string {
  if (!rawTime) return fallbackTime;
  const match = /(\d{1,2}):(\d{2})/.exec(rawTime);
  if (!match) return fallbackTime;
  return `${match[1].padStart(2, '0')}:${match[2]}`;
}

export function normalizeEiosLesson(
  raw: RawEiosLesson,
  fallbackGroupName = '',
): Lesson {
  const dateRaw = raw.дата || raw.датаНачала || '';
  const date = dateRaw.slice(0, 10);
  const parsedPair = Number(raw.номерЗанятия);
  const pairNumber =
    Number.isInteger(parsedPair) && parsedPair > 0 ? parsedPair : 1;
  const bell = getBellForPair(pairNumber);

  const isoStart = raw.датаНачала?.slice(11, 16);
  const isoEnd = raw.датаОкончания?.slice(11, 16);

  const startTime = normalizeTimeValue(
    raw.начало?.trim() || (isoStart && isoStart !== '00:00' ? isoStart : undefined),
    bell?.startTime ?? '09:00',
  );
  const endTime = normalizeTimeValue(
    raw.конец?.trim() || (isoEnd && isoEnd !== '00:00' ? isoEnd : undefined),
    bell?.endTime ?? '10:30',
  );

  const rawSubject = (raw.дисциплина ?? 'Занятие').trim();
  const meta = parseLessonMeta(rawSubject, raw.номерПодгруппы ?? 0);

  const rawId = raw.код ?? raw.id ?? `${date}-${pairNumber}-${meta.subgroup}`;

  return {
    id: `eios-${rawId}`,
    pairNumber,
    date,
    startTime,
    endTime,
    weekday: raw.деньНедели ?? 1,
    weekdayName: raw.день_недели ?? '',
    subject: meta.subject,
    rawSubject,
    lessonType: meta.lessonType,
    teacher: (raw.преподаватель ?? '').trim() || 'Преподаватель уточняется',
    teacherFullName: raw.фиоПреподавателя?.trim() || undefined,
    room: (raw.аудитория ?? '').trim() || 'Уточнить',
    groupName: (raw.группа ?? fallbackGroupName).trim(),
    subgroup: meta.subgroup,
    isSubstitution: Boolean(raw.замена),
    colorHex: raw.цвет || undefined,
  };
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&#39;/gi, "'")
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&laquo;/gi, '«')
    .replace(/&raquo;/gi, '»')
    .replace(/&mdash;/gi, '—')
    .replace(/&ndash;/gi, '–')
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number.parseInt(dec, 10)));
}

function stripTags(cellHtml: string): string {
  const withBreaks = cellHtml
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<\/div>/gi, '\n');
  const noTags = withBreaks.replace(/<[^>]+>/g, '');
  return decodeHtmlEntities(noTags)
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join(' / ');
}

function dotDateToIso(dotDate: string): string | null {
  const match = /(\d{2})\.(\d{2})\.(\d{4})/.exec(dotDate);
  if (!match) return null;
  const [, d, m, y] = match;
  return `${y}-${m}-${d}`;
}

/**
 * Парсит HTML-таблицу замен со страницы https://www.ktgs.ru/students/raspisanie/zameni/
 * Ожидаемые колонки: Дата | Группа | Пара | Предмет по расписанию | Изменения | Ауд
 */
export function parseKtgsZameniHtml(html: string): SubstitutionItem[] {
  const results: SubstitutionItem[] = [];
  if (!html || !html.includes('<tr')) {
    return results;
  }

  const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  const cellRegex = /<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi;

  let rowMatch: RegExpExecArray | null;
  let idx = 0;

  while ((rowMatch = rowRegex.exec(html)) !== null) {
    const rowHtml = rowMatch[1];
    const cells: string[] = [];
    let cellMatch: RegExpExecArray | null;
    cellRegex.lastIndex = 0;

    while ((cellMatch = cellRegex.exec(rowHtml)) !== null) {
      cells.push(stripTags(cellMatch[1]));
    }

    if (cells.length < 5) continue;

    const dateDisplay = cells[0];
    const isoDate = dotDateToIso(dateDisplay);
    if (!isoDate) continue; // skip headers like "Дата" or "Замена с понедельника..."

    const groupName = cells[1].trim();
    const pairNumber = Number.parseInt(cells[2], 10);
    if (!groupName || Number.isNaN(pairNumber)) continue;

    const originalSubject = cells[3] ?? '';
    const newSubject = cells[4] ?? '';
    const room = (cells[5] ?? '').trim() || undefined;

    results.push({
      id: `zameni-${isoDate}-${normalizeGroupKey(groupName)}-${pairNumber}-${idx}`,
      date: isoDate,
      dateDisplay: dateDisplay.match(/\d{2}\.\d{2}\.\d{4}/)?.[0] ?? dateDisplay,
      groupName,
      pairNumber,
      originalSubject,
      newSubject,
      room,
    });
    idx += 1;
  }

  return results;
}

export function mergeSubstitutionsIntoLessons(
  lessons: Lesson[],
  substitutions: SubstitutionItem[],
): Lesson[] {
  if (substitutions.length === 0) return lessons;

  const updated = lessons.map((lesson) => ({ ...lesson }));

  for (const sub of substitutions) {
    const subGroupKey = normalizeGroupKey(sub.groupName);
    const matching = updated.filter(
      (lesson) =>
        lesson.date === sub.date &&
        normalizeGroupKey(lesson.groupName) === subGroupKey &&
        lesson.pairNumber === sub.pairNumber,
    );

    if (matching.length > 0) {
      for (const match of matching) {
        match.isSubstitution = true;
        if (!match.originalSubject) {
          match.originalSubject = match.subject;
        }
        if (sub.newSubject) {
          match.subject = sub.newSubject;
        }
        if (sub.originalSubject) {
          match.substitutionNote = sub.originalSubject;
        }
        if (sub.room) {
          match.room = sub.room;
        }
      }
    }
  }

  return updated;
}
