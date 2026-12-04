import { describe, expect, it } from 'vitest';
import { KTGS_BELLS } from '../../config/bells';
import type { Lesson } from '../../types/schedule';
import {
  computeLiveStatus,
  formatCountdown,
  getMondayOfWeek,
  getWeekDays,
} from '../timeUtils';

const SAMPLE_LESSONS: Lesson[] = [
  {
    id: 'l1',
    pairNumber: 1,
    date: '2026-12-03',
    startTime: '09:00',
    endTime: '10:30',
    weekday: 4,
    weekdayName: 'Четверг',
    subject: 'Иностранный язык',
    rawSubject: 'Иностранный язык',
    lessonType: 'practice',
    teacher: 'Авдиенко Е.А.',
    room: '316',
    groupName: '220д',
    subgroup: 0,
    isSubstitution: false,
  },
  {
    id: 'l2',
    pairNumber: 2,
    date: '2026-12-03',
    startTime: '10:40',
    endTime: '12:10',
    weekday: 4,
    weekdayName: 'Четверг',
    subject: 'Внедрение и поддержка компьютерных систем',
    rawSubject: 'Внедрение и поддержка компьютерных систем',
    lessonType: 'mdk',
    teacher: 'Мяртмаа М.Р.',
    room: '410',
    groupName: '220д',
    subgroup: 0,
    isSubstitution: false,
  },
  {
    id: 'l3',
    pairNumber: 3,
    date: '2026-12-03',
    startTime: '12:50',
    endTime: '14:20',
    weekday: 4,
    weekdayName: 'Четверг',
    subject: 'Основы философии',
    rawSubject: 'Основы философии',
    lessonType: 'lecture',
    teacher: 'Ковтун Л.В.',
    room: '217',
    groupName: '220д',
    subgroup: 0,
    isSubstitution: false,
  },
  {
    id: 'l4-next',
    pairNumber: 1,
    date: '2026-12-04',
    startTime: '09:00',
    endTime: '10:30',
    weekday: 5,
    weekdayName: 'Пятница',
    subject: 'Информационная безопасность',
    rawSubject: 'Информационная безопасность',
    lessonType: 'lecture',
    teacher: 'Кокиева И.Г.',
    room: '315',
    groupName: '220д',
    subgroup: 0,
    isSubstitution: false,
  },
];

describe('timeUtils', () => {
  it('formats countdowns cleanly', () => {
    expect(formatCountdown(15)).toBe('15 мин');
    expect(formatCountdown(60)).toBe('1 ч');
    expect(formatCountdown(95)).toBe('1 ч 35 мин');
  });

  it('computes Monday of week correctly including Sunday', () => {
    // Thursday Dec 3, 2026 -> Monday Nov 30, 2026
    expect(getMondayOfWeek('2026-12-03')).toBe('2026-11-30');
    // Sunday Dec 6, 2026 -> Monday Nov 30, 2026
    expect(getMondayOfWeek('2026-12-06')).toBe('2026-11-30');
  });

  it('builds 6 study days Mon-Sat with today flag', () => {
    const days = getWeekDays('2026-12-03', '2026-12-03');
    expect(days).toHaveLength(6);
    expect(days[0].dateStr).toBe('2026-11-30');
    expect(days[0].shortLabel).toBe('Пн');
    expect(days[3].dateStr).toBe('2026-12-03');
    expect(days[3].isToday).toBe(true);
    expect(days[5].shortLabel).toBe('Сб');
  });

  it('computes before_classes status', () => {
    const todayLessons = SAMPLE_LESSONS.filter((l) => l.date === '2026-12-03');
    const status = computeLiveStatus(
      8 * 60 + 30,
      '2026-12-03',
      todayLessons,
      SAMPLE_LESSONS,
      KTGS_BELLS,
    );
    expect(status.kind).toBe('before_classes');
    if (status.kind === 'before_classes') {
      expect(status.minutesUntilStart).toBe(30);
      expect(status.firstLesson.id).toBe('l1');
    }
  });

  it('computes in_lesson status and progress percent', () => {
    const todayLessons = SAMPLE_LESSONS.filter((l) => l.date === '2026-12-03');
    // 09:45 -> 45 min into 90-min lesson = 50%
    const status = computeLiveStatus(
      9 * 60 + 45,
      '2026-12-03',
      todayLessons,
      SAMPLE_LESSONS,
      KTGS_BELLS,
    );
    expect(status.kind).toBe('in_lesson');
    if (status.kind === 'in_lesson') {
      expect(status.lesson.id).toBe('l1');
      expect(status.progressPercent).toBe(50);
      expect(status.remainingMinutes).toBe(45);
      expect(status.nextLesson?.id).toBe('l2');
    }
  });

  it('distinguishes 10-min break and 40-min lunch break', () => {
    const todayLessons = SAMPLE_LESSONS.filter((l) => l.date === '2026-12-03');

    const regularBreak = computeLiveStatus(
      10 * 60 + 35,
      '2026-12-03',
      todayLessons,
      SAMPLE_LESSONS,
      KTGS_BELLS,
    );
    expect(regularBreak.kind).toBe('break');
    if (regularBreak.kind === 'break') {
      expect(regularBreak.isLunchBreak).toBe(false);
      expect(regularBreak.remainingMinutes).toBe(5);
    }

    const lunchBreak = computeLiveStatus(
      12 * 60 + 25,
      '2026-12-03',
      todayLessons,
      SAMPLE_LESSONS,
      KTGS_BELLS,
    );
    expect(lunchBreak.kind).toBe('break');
    if (lunchBreak.kind === 'break') {
      expect(lunchBreak.isLunchBreak).toBe(true);
      expect(lunchBreak.breakLabel).toContain('Обед');
      expect(lunchBreak.remainingMinutes).toBe(25);
    }
  });

  it('computes after_classes and day_off statuses', () => {
    const todayLessons = SAMPLE_LESSONS.filter((l) => l.date === '2026-12-03');

    const after = computeLiveStatus(
      15 * 60,
      '2026-12-03',
      todayLessons,
      SAMPLE_LESSONS,
      KTGS_BELLS,
    );
    expect(after.kind).toBe('after_classes');
    if (after.kind === 'after_classes') {
      expect(after.completedCount).toBe(3);
      expect(after.nextStudyLesson?.date).toBe('2026-12-04');
    }

    const dayOff = computeLiveStatus(
      11 * 60,
      '2026-12-02',
      [],
      SAMPLE_LESSONS,
      KTGS_BELLS,
    );
    expect(dayOff.kind).toBe('day_off');
    if (dayOff.kind === 'day_off') {
      expect(dayOff.nextStudyLesson?.date).toBe('2026-12-03');
    }
  });

  it('detects a custom 30-min lunch break (e.g. group 113)', () => {
    const group113Lessons: Lesson[] = [
      {
        ...SAMPLE_LESSONS[0],
        id: '113-1',
        pairNumber: 1,
        startTime: '09:30',
        endTime: '11:00',
        groupName: '113',
      },
      {
        ...SAMPLE_LESSONS[1],
        id: '113-2',
        pairNumber: 2,
        startTime: '11:30',
        endTime: '12:50',
        groupName: '113',
      },
      {
        ...SAMPLE_LESSONS[2],
        id: '113-3',
        pairNumber: 3,
        startTime: '13:00',
        endTime: '14:30',
        groupName: '113',
      },
    ];

    const lunchStatus = computeLiveStatus(
      11 * 60 + 15,
      '2026-12-03',
      group113Lessons,
      group113Lessons,
      [
        {
          pairNumber: 1,
          startTime: '09:30',
          endTime: '11:00',
          durationMinutes: 90,
          breakAfterMinutes: 30,
          breakLabel: 'Большая перемена (обед) • 30 мин',
          isLunchBreak: true,
        },
        {
          pairNumber: 2,
          startTime: '11:30',
          endTime: '12:50',
          durationMinutes: 80,
          breakAfterMinutes: 10,
          breakLabel: 'Перемена 10 мин',
          isLunchBreak: false,
        },
        {
          pairNumber: 3,
          startTime: '13:00',
          endTime: '14:30',
          durationMinutes: 90,
        },
      ],
    );

    expect(lunchStatus.kind).toBe('break');
    if (lunchStatus.kind === 'break') {
      expect(lunchStatus.isLunchBreak).toBe(true);
      expect(lunchStatus.breakLabel).toBe('Большая перемена • Обед');
      expect(lunchStatus.remainingMinutes).toBe(15);
      expect(lunchStatus.nextLesson.pairNumber).toBe(2);
    }
  });
});
