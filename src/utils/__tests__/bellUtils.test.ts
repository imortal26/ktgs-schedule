import { afterEach, describe, expect, it } from 'vitest';
import { KTGS_BELLS } from '../../config/bells';
import type { Group, Lesson } from '../../types/schedule';
import {
  buildBellSlots,
  formatLunchSummary,
  readCachedGroupBells,
  recordObservedGroupBells,
  resolveGroupBellSchedule,
} from '../bellUtils';

function makeLesson(overrides: Partial<Lesson> = {}): Lesson {
  return {
    id: overrides.id ?? 'l-1',
    pairNumber: overrides.pairNumber ?? 1,
    date: overrides.date ?? '2026-12-03',
    startTime: overrides.startTime ?? '09:30',
    endTime: overrides.endTime ?? '11:00',
    weekday: overrides.weekday ?? 4,
    weekdayName: overrides.weekdayName ?? 'Четверг',
    subject: overrides.subject ?? 'Сервисная деятельность',
    rawSubject: overrides.rawSubject ?? 'Сервисная деятельность',
    lessonType: overrides.lessonType ?? 'lecture',
    teacher: overrides.teacher ?? 'Иванова И.И.',
    room: overrides.room ?? '210',
    groupName: overrides.groupName ?? '113',
    subgroup: overrides.subgroup ?? 0,
    isSubstitution: overrides.isSubstitution ?? false,
  };
}

function createMockWindowStorage(): void {
  const store = new Map<string, string>();
  const mockWindow = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, String(v));
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
      clear: () => {
        store.clear();
      },
    },
  };
  Object.defineProperty(globalThis, 'window', {
    value: mockWindow,
    configurable: true,
    writable: true,
  });
}

afterEach(() => {
  if ('window' in globalThis) {
    delete (globalThis as { window?: unknown }).window;
  }
});

const GROUP_113: Group = {
  id: 11301,
  name: '113',
  course: 1,
  department: 'Гостиничный сервис',
};

describe('bellUtils', () => {
  it('derives custom schedule for group 113 with 30-min lunch break', () => {
    const lessons113: Lesson[] = [
      makeLesson({ id: 'p1', pairNumber: 1, startTime: '09:30', endTime: '11:00' }),
      makeLesson({ id: 'p2', pairNumber: 2, startTime: '11:30', endTime: '12:50' }),
      makeLesson({ id: 'p3', pairNumber: 3, startTime: '13:00', endTime: '14:30' }),
      makeLesson({ id: 'p4', pairNumber: 4, startTime: '14:40', endTime: '16:10' }),
    ];

    const resolved = resolveGroupBellSchedule({
      group: GROUP_113,
      lessons: lessons113,
      todayLessons: lessons113,
      sourceOrigin: 'eios-live',
    });

    expect(resolved.source).toBe('group-live');
    expect(resolved.hasTodayVariant).toBe(false);
    expect(resolved.slots).toHaveLength(4);
    expect(resolved.slots[0]).toMatchObject({
      pairNumber: 1,
      startTime: '09:30',
      endTime: '11:00',
      durationMinutes: 90,
      breakAfterMinutes: 30,
      isLunchBreak: true,
    });
    expect(resolved.slots[1]).toMatchObject({
      pairNumber: 2,
      startTime: '11:30',
      endTime: '12:50',
      durationMinutes: 80,
      breakAfterMinutes: 10,
      isLunchBreak: false,
    });
    expect(resolved.slots[2]).toMatchObject({
      pairNumber: 3,
      startTime: '13:00',
      endTime: '14:30',
      durationMinutes: 90,
      breakAfterMinutes: 10,
      isLunchBreak: false,
    });
    expect(resolved.minPairMinutes).toBe(80);
    expect(resolved.maxPairMinutes).toBe(90);

    const summary = formatLunchSummary(resolved.slots);
    expect(summary).toBe('Обед после 1-й пары (30 мин): 11:00–11:30');
    expect(summary).not.toContain('40 мин');
  });

  it('omits break rows on 0-min back-to-back pairs', () => {
    const slots = buildBellSlots([
      { pairNumber: 2, startTime: '11:30', endTime: '13:00' },
      { pairNumber: 3, startTime: '13:00', endTime: '14:30' },
    ]);
    expect(slots).toHaveLength(2);
    expect(slots[0].breakAfterMinutes).toBeUndefined();
    expect(slots[0].breakLabel).toBeUndefined();
    expect(slots[0].isLunchBreak).toBeUndefined();
  });

  it('does not fabricate break rows across skipped pair numbers', () => {
    const slots = buildBellSlots([
      { pairNumber: 1, startTime: '09:00', endTime: '10:30' },
      { pairNumber: 3, startTime: '12:50', endTime: '14:20' },
    ]);
    expect(slots).toHaveLength(2);
    expect(slots[0].breakAfterMinutes).toBeUndefined();
    expect(slots[0].isLunchBreak).toBeUndefined();
    expect(formatLunchSummary(slots)).toBeNull();
  });

  it('isolates bells strictly by group name', () => {
    const foreignLessons: Lesson[] = [
      makeLesson({
        id: 'other-1',
        groupName: '220д',
        pairNumber: 1,
        startTime: '09:00',
        endTime: '10:30',
      }),
      makeLesson({
        id: 'other-2',
        groupName: '220д',
        pairNumber: 2,
        startTime: '10:40',
        endTime: '12:10',
      }),
    ];

    const resolved = resolveGroupBellSchedule({
      group: GROUP_113,
      lessons: foreignLessons,
      todayLessons: [],
      sourceOrigin: 'eios-live',
    });

    expect(resolved.source).toBe('default');
    expect(resolved.slots).toEqual(KTGS_BELLS);
  });

  it('separates main Tue–Fri week schedule from shifted Monday variant', () => {
    const weekLessons: Lesson[] = [
      // Monday (weekday 1) shifted
      makeLesson({
        id: 'm1',
        date: '2026-11-30',
        weekday: 1,
        pairNumber: 1,
        startTime: '09:40',
        endTime: '11:10',
      }),
      makeLesson({
        id: 'm2',
        date: '2026-11-30',
        weekday: 1,
        pairNumber: 2,
        startTime: '11:30',
        endTime: '13:00',
      }),
      // Tue & Wed (weekdays 2, 3) main schedule
      makeLesson({
        id: 't1',
        date: '2026-12-01',
        weekday: 2,
        pairNumber: 1,
        startTime: '09:00',
        endTime: '10:30',
      }),
      makeLesson({
        id: 't2',
        date: '2026-12-01',
        weekday: 2,
        pairNumber: 2,
        startTime: '10:40',
        endTime: '12:10',
      }),
      makeLesson({
        id: 'w1',
        date: '2026-12-02',
        weekday: 3,
        pairNumber: 1,
        startTime: '09:00',
        endTime: '10:30',
      }),
      makeLesson({
        id: 'w2',
        date: '2026-12-02',
        weekday: 3,
        pairNumber: 2,
        startTime: '10:40',
        endTime: '12:10',
      }),
    ];

    const mondayTodayLessons = weekLessons.filter((l) => l.weekday === 1);

    const resolved = resolveGroupBellSchedule({
      group: GROUP_113,
      lessons: weekLessons,
      todayLessons: mondayTodayLessons,
      sourceOrigin: 'eios-live',
    });

    expect(resolved.hasTodayVariant).toBe(true);
    expect(resolved.slots[0].startTime).toBe('09:00');
    expect(resolved.slots[1].startTime).toBe('10:40');
    expect(resolved.todaySlots[0].startTime).toBe('09:40');
    expect(resolved.todaySlots[1].startTime).toBe('11:30');
    expect(resolved.todaySlots[0].breakAfterMinutes).toBe(20);
  });

  it('persists and merges per-group cached bells across weeks while ignoring builtin-snapshot', () => {
    createMockWindowStorage();

    recordObservedGroupBells('113', [
      makeLesson({ pairNumber: 1, startTime: '09:00', endTime: '10:30' }),
      makeLesson({ pairNumber: 5, startTime: '16:10', endTime: '17:40' }),
    ]);

    recordObservedGroupBells('113', [
      makeLesson({ pairNumber: 1, startTime: '09:50', endTime: '11:20' }),
      makeLesson({ pairNumber: 2, startTime: '11:30', endTime: '13:00' }),
      makeLesson({ pairNumber: 3, startTime: '13:30', endTime: '15:00' }),
    ]);

    const cached = readCachedGroupBells('113');
    expect(cached.map((c) => c.pairNumber)).toEqual([1, 2, 3, 5]);
    expect(cached[0].startTime).toBe('09:50');
    expect(cached[3].startTime).toBe('16:10');

    const fromCacheOnly = resolveGroupBellSchedule({
      group: GROUP_113,
      lessons: [],
      todayLessons: [],
      sourceOrigin: 'eios-live',
    });
    expect(fromCacheOnly.source).toBe('group-cache');
    expect(fromCacheOnly.slots[1].breakAfterMinutes).toBe(30);

    // builtin-snapshot must ignore localStorage cache and keep source 'default'
    const fromBuiltin = resolveGroupBellSchedule({
      group: GROUP_113,
      lessons: [],
      todayLessons: [],
      sourceOrigin: 'builtin-snapshot',
    });
    expect(fromBuiltin.source).toBe('default');
    expect(fromBuiltin.slots).toEqual(KTGS_BELLS);
  });

  it('falls back to KTGS_BELLS when lessons and cache are empty', () => {
    createMockWindowStorage();
    const resolved = resolveGroupBellSchedule({
      group: GROUP_113,
      lessons: [],
      todayLessons: [],
      sourceOrigin: 'eios-live',
    });
    expect(resolved.source).toBe('default');
    expect(resolved.slots).toEqual(KTGS_BELLS);
  });
});
