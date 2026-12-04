import { KTGS_BELLS } from '../config/bells';
import { normalizeGroupKey } from '../services/eiosParser';
import type {
  BellScheduleSource,
  BellSlot,
  DataOriginKind,
  Group,
  Lesson,
  ResolvedBellSchedule,
} from '../types/schedule';
import { parseTimeToMinutes } from './timeUtils';

const GROUP_BELLS_STORAGE_PREFIX = 'ktgs_group_bells_v1_';
const GROUP_BELLS_TTL_MS = 21 * 24 * 60 * 60 * 1000;
const TIME_HHMM_RE = /^\d{2}:\d{2}$/;

export interface ObservedBellEntry {
  pairNumber: number;
  startTime: string;
  endTime: string;
  updatedAt: string;
}

interface ObservedBucket {
  pairNumber: number;
  startTime: string;
  endTime: string;
  count: number;
  tueFriCount: number;
  latestDate: string;
}

export function isValidTimeSlot(startTime: string, endTime: string): boolean {
  if (!TIME_HHMM_RE.test(startTime) || !TIME_HHMM_RE.test(endTime)) {
    return false;
  }
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  if (sh < 0 || sh > 23 || sm < 0 || sm > 59) return false;
  if (eh < 0 || eh > 23 || em < 0 || em > 59) return false;

  const duration = parseTimeToMinutes(endTime) - parseTimeToMinutes(startTime);
  return duration >= 30 && duration <= 180;
}

function getStorageKey(groupName: string): string {
  return `${GROUP_BELLS_STORAGE_PREFIX}${normalizeGroupKey(groupName)}`;
}

function pruneFreshEntries(entries: ObservedBellEntry[]): ObservedBellEntry[] {
  const now = Date.now();
  return entries.filter((entry) => {
    if (
      typeof entry?.pairNumber !== 'number' ||
      !Number.isInteger(entry.pairNumber) ||
      entry.pairNumber < 1 ||
      entry.pairNumber > 8
    ) {
      return false;
    }
    if (!isValidTimeSlot(entry.startTime, entry.endTime)) {
      return false;
    }
    const ts = Date.parse(entry.updatedAt);
    if (Number.isNaN(ts)) return false;
    return now - ts < GROUP_BELLS_TTL_MS;
  });
}

export function extractModalSlotsFromLessons(
  lessons: Lesson[],
  groupName?: string,
): Array<{ pairNumber: number; startTime: string; endTime: string }> {
  const targetGroupKey = groupName ? normalizeGroupKey(groupName) : null;
  const byPair = new Map<number, Map<string, ObservedBucket>>();

  for (const lesson of lessons) {
    if (
      !Number.isInteger(lesson.pairNumber) ||
      lesson.pairNumber < 1 ||
      lesson.pairNumber > 8
    ) {
      continue;
    }
    if (
      targetGroupKey &&
      normalizeGroupKey(lesson.groupName) !== targetGroupKey
    ) {
      continue;
    }
    if (!isValidTimeSlot(lesson.startTime, lesson.endTime)) {
      continue;
    }

    let pairBuckets = byPair.get(lesson.pairNumber);
    if (!pairBuckets) {
      pairBuckets = new Map();
      byPair.set(lesson.pairNumber, pairBuckets);
    }

    const windowKey = `${lesson.startTime}|${lesson.endTime}`;
    const existing = pairBuckets.get(windowKey);
    const isTueFri = lesson.weekday >= 2 && lesson.weekday <= 5 ? 1 : 0;

    if (existing) {
      existing.count += 1;
      existing.tueFriCount += isTueFri;
      if (lesson.date > existing.latestDate) {
        existing.latestDate = lesson.date;
      }
    } else {
      pairBuckets.set(windowKey, {
        pairNumber: lesson.pairNumber,
        startTime: lesson.startTime,
        endTime: lesson.endTime,
        count: 1,
        tueFriCount: isTueFri,
        latestDate: lesson.date,
      });
    }
  }

  const results: Array<{ pairNumber: number; startTime: string; endTime: string }> =
    [];

  for (const [pairNumber, bucketsMap] of byPair.entries()) {
    const candidates = Array.from(bucketsMap.values()).sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      if (b.tueFriCount !== a.tueFriCount) return b.tueFriCount - a.tueFriCount;
      return b.latestDate.localeCompare(a.latestDate);
    });
    const best = candidates[0];
    if (best) {
      results.push({
        pairNumber,
        startTime: best.startTime,
        endTime: best.endTime,
      });
    }
  }

  return results.sort((a, b) => a.pairNumber - b.pairNumber);
}

export function buildBellSlots(
  entries: Array<{ pairNumber: number; startTime: string; endTime: string }>,
): BellSlot[] {
  const deduped = new Map<
    number,
    { pairNumber: number; startTime: string; endTime: string }
  >();

  for (const item of entries) {
    if (
      !Number.isInteger(item.pairNumber) ||
      item.pairNumber < 1 ||
      item.pairNumber > 8
    ) {
      continue;
    }
    if (!isValidTimeSlot(item.startTime, item.endTime)) {
      continue;
    }
    deduped.set(item.pairNumber, {
      pairNumber: item.pairNumber,
      startTime: item.startTime,
      endTime: item.endTime,
    });
  }

  const sorted = Array.from(deduped.values()).sort(
    (a, b) => a.pairNumber - b.pairNumber,
  );

  let maxConsecutiveGap = 0;
  for (let i = 0; i < sorted.length - 1; i += 1) {
    const curr = sorted[i];
    const next = sorted[i + 1];
    if (next.pairNumber === curr.pairNumber + 1) {
      const gap =
        parseTimeToMinutes(next.startTime) - parseTimeToMinutes(curr.endTime);
      if (gap > 0 && gap < 90 && gap > maxConsecutiveGap) {
        maxConsecutiveGap = gap;
      }
    }
  }

  return sorted.map((curr, index) => {
    const durationMinutes =
      parseTimeToMinutes(curr.endTime) - parseTimeToMinutes(curr.startTime);
    const next = sorted[index + 1];

    if (next && next.pairNumber === curr.pairNumber + 1) {
      const gap =
        parseTimeToMinutes(next.startTime) - parseTimeToMinutes(curr.endTime);
      if (gap > 0 && gap < 90) {
        const isLunchBreak =
          gap >= 20 && (gap >= 25 || gap === maxConsecutiveGap);
        return {
          pairNumber: curr.pairNumber,
          startTime: curr.startTime,
          endTime: curr.endTime,
          durationMinutes,
          breakAfterMinutes: gap,
          breakLabel: isLunchBreak
            ? `Большая перемена (обед) • ${gap} мин`
            : `Перемена ${gap} мин`,
          isLunchBreak,
        };
      }
    }

    return {
      pairNumber: curr.pairNumber,
      startTime: curr.startTime,
      endTime: curr.endTime,
      durationMinutes,
    };
  });
}

export function readCachedGroupBells(groupName: string): ObservedBellEntry[] {
  if (!groupName || typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(getStorageKey(groupName));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ObservedBellEntry[];
    if (!Array.isArray(parsed)) return [];
    const fresh = pruneFreshEntries(parsed);
    if (fresh.length !== parsed.length) {
      window.localStorage.setItem(getStorageKey(groupName), JSON.stringify(fresh));
    }
    return fresh;
  } catch {
    return [];
  }
}

export function recordObservedGroupBells(
  groupName: string,
  lessons: Lesson[],
): void {
  if (!groupName || typeof window === 'undefined') return;
  const observed = extractModalSlotsFromLessons(lessons, groupName);
  if (observed.length === 0) return;

  try {
    const existing = readCachedGroupBells(groupName);
    const map = new Map<number, ObservedBellEntry>();
    for (const entry of existing) {
      map.set(entry.pairNumber, entry);
    }
    const nowIso = new Date().toISOString();
    for (const slot of observed) {
      map.set(slot.pairNumber, {
        pairNumber: slot.pairNumber,
        startTime: slot.startTime,
        endTime: slot.endTime,
        updatedAt: nowIso,
      });
    }
    const merged = pruneFreshEntries(Array.from(map.values())).sort(
      (a, b) => a.pairNumber - b.pairNumber,
    );
    window.localStorage.setItem(getStorageKey(groupName), JSON.stringify(merged));
  } catch {
    // Ignore storage quota or private mode issues
  }
}

function buildMetaSummary(
  slots: BellSlot[],
  todaySlots: BellSlot[],
  hasTodayVariant: boolean,
  source: BellScheduleSource,
  groupName: string | null,
): ResolvedBellSchedule {
  const durations = slots.map(
    (s) =>
      s.durationMinutes ??
      parseTimeToMinutes(s.endTime) - parseTimeToMinutes(s.startTime),
  );
  const minPairMinutes = durations.length > 0 ? Math.min(...durations) : 90;
  const maxPairMinutes = durations.length > 0 ? Math.max(...durations) : 90;

  return {
    slots,
    todaySlots,
    hasTodayVariant,
    source,
    groupName,
    lunchSlots: slots.filter((s) => Boolean(s.isLunchBreak)),
    todayLunchSlots: todaySlots.filter((s) => Boolean(s.isLunchBreak)),
    minPairMinutes,
    maxPairMinutes,
  };
}

export function resolveGroupBellSchedule(params: {
  group: Group | null;
  lessons: Lesson[];
  todayLessons: Lesson[];
  sourceOrigin: DataOriginKind | null;
}): ResolvedBellSchedule {
  const { group, lessons, todayLessons, sourceOrigin } = params;

  if (!group) {
    return buildMetaSummary(KTGS_BELLS, KTGS_BELLS, false, 'default', null);
  }

  const isRealSource =
    sourceOrigin === 'eios-live' ||
    sourceOrigin === 'cache' ||
    sourceOrigin === 'static-snapshot';

  const observedFromLessons = extractModalSlotsFromLessons(lessons, group.name);
  let slots: BellSlot[];
  let source: BellScheduleSource;

  if (isRealSource) {
    const cached = readCachedGroupBells(group.name);
    const mergedMap = new Map<
      number,
      { pairNumber: number; startTime: string; endTime: string }
    >();

    for (const entry of cached) {
      mergedMap.set(entry.pairNumber, {
        pairNumber: entry.pairNumber,
        startTime: entry.startTime,
        endTime: entry.endTime,
      });
    }
    for (const slot of observedFromLessons) {
      mergedMap.set(slot.pairNumber, slot);
    }

    if (observedFromLessons.length > 0) {
      source = 'group-live';
      slots = buildBellSlots(Array.from(mergedMap.values()));
    } else if (cached.length > 0) {
      source = 'group-cache';
      slots = buildBellSlots(Array.from(mergedMap.values()));
    } else {
      source = 'default';
      slots = KTGS_BELLS;
    }
  } else {
    source = 'default';
    slots =
      observedFromLessons.length > 0
        ? buildBellSlots(observedFromLessons)
        : KTGS_BELLS;
  }

  if (slots.length === 0) {
    slots = KTGS_BELLS;
    source = 'default';
  }

  const observedToday = extractModalSlotsFromLessons(todayLessons, group.name);
  let todaySlots = slots;
  let hasTodayVariant = false;

  if (observedToday.length > 0) {
    const baseByPair = new Map<number, BellSlot>();
    for (const s of slots) {
      baseByPair.set(s.pairNumber, s);
    }

    const overlaidMap = new Map<
      number,
      { pairNumber: number; startTime: string; endTime: string }
    >();
    for (const s of slots) {
      overlaidMap.set(s.pairNumber, {
        pairNumber: s.pairNumber,
        startTime: s.startTime,
        endTime: s.endTime,
      });
    }

    let differsFromBase = false;
    for (const tSlot of observedToday) {
      const base = baseByPair.get(tSlot.pairNumber);
      if (
        !base ||
        base.startTime !== tSlot.startTime ||
        base.endTime !== tSlot.endTime
      ) {
        differsFromBase = true;
      }
      overlaidMap.set(tSlot.pairNumber, tSlot);
    }

    if (differsFromBase) {
      todaySlots = buildBellSlots(Array.from(overlaidMap.values()));
      hasTodayVariant = true;
    }
  }

  return buildMetaSummary(slots, todaySlots, hasTodayVariant, source, group.name);
}

export function formatLunchSummary(slots: BellSlot[]): string | null {
  const parts: string[] = [];

  for (let i = 0; i < slots.length - 1; i += 1) {
    const curr = slots[i];
    const next = slots[i + 1];
    if (
      curr.isLunchBreak &&
      next &&
      next.pairNumber === curr.pairNumber + 1 &&
      typeof curr.breakAfterMinutes === 'number'
    ) {
      parts.push(
        `Обед после ${curr.pairNumber}-й пары (${curr.breakAfterMinutes} мин): ${curr.endTime}–${next.startTime}`,
      );
    }
  }

  return parts.length > 0 ? parts.join('; ') : null;
}
