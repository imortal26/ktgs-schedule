export type LessonType = 'lecture' | 'practice' | 'lab' | 'mdk' | 'exam' | 'other';

export interface Group {
  id: number;
  name: string;
  course: number;
  department: string;
  facultyId?: number;
  yearName?: string;
}

export interface Lesson {
  id: string;
  pairNumber: number;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  weekday: number; // 1 (Mon) .. 7 (Sun)
  weekdayName: string;
  subject: string;
  rawSubject: string;
  lessonType: LessonType;
  teacher: string;
  teacherFullName?: string;
  room: string;
  groupName: string;
  subgroup: number; // 0 = whole group, 1/2 = subgroup
  isSubstitution: boolean;
  originalSubject?: string;
  substitutionNote?: string;
  colorHex?: string;
}

export interface BellSlot {
  pairNumber: number;
  startTime: string;
  endTime: string;
  durationMinutes?: number;
  breakAfterMinutes?: number;
  breakLabel?: string;
  isLunchBreak?: boolean;
}

export type BellScheduleSource = 'group-live' | 'group-cache' | 'default';

export interface ResolvedBellSchedule {
  slots: BellSlot[];
  todaySlots: BellSlot[];
  hasTodayVariant: boolean;
  source: BellScheduleSource;
  groupName: string | null;
  lunchSlots: BellSlot[];
  todayLunchSlots: BellSlot[];
  minPairMinutes: number;
  maxPairMinutes: number;
}

export interface SubstitutionItem {
  id: string;
  date: string; // YYYY-MM-DD
  dateDisplay: string; // DD.MM.YYYY
  groupName: string;
  pairNumber: number;
  originalSubject: string;
  newSubject: string;
  room?: string;
}

export type AnnouncementSeverity = 'urgent' | 'warning' | 'info';

export interface Announcement {
  id: string;
  title: string;
  body: string;
  severity: AnnouncementSeverity;
  publishedAt: string;
  expiresAt?: string;
  targetGroups?: string[]; // empty or omitted = whole college
  pinned?: boolean;
}

export type DataSourceMode = 'auto' | 'live' | 'snapshot';

export type DataOriginKind = 'eios-live' | 'cache' | 'static-snapshot' | 'builtin-snapshot';

export interface DataSourceStatus {
  mode: DataSourceMode;
  origin: DataOriginKind;
  lastUpdatedAt: string | null;
  isFallback: boolean;
  warningMessage?: string;
  errorDetail?: string;
}

export interface ScheduleSnapshot {
  generatedAt: string;
  academicYear: string;
  groups: Group[];
  lessonsByGroup: Record<string, Lesson[]>;
  substitutions: SubstitutionItem[];
}

export type LiveStatus =
  | {
      kind: 'in_lesson';
      lesson: Lesson;
      nextLesson: Lesson | null;
      remainingMinutes: number;
      elapsedMinutes: number;
      totalMinutes: number;
      progressPercent: number;
    }
  | {
      kind: 'break';
      nextLesson: Lesson;
      remainingMinutes: number;
      isLunchBreak: boolean;
      breakLabel: string;
    }
  | {
      kind: 'before_classes';
      firstLesson: Lesson;
      minutesUntilStart: number;
    }
  | {
      kind: 'after_classes';
      completedCount: number;
      nextStudyLesson: Lesson | null;
    }
  | {
      kind: 'day_off';
      nextStudyLesson: Lesson | null;
    };

export type AppTab = 'schedule' | 'bells' | 'substitutions';
