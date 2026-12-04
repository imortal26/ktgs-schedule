import { COLLEGE_CONFIG } from '../config/college';
import { buildDynamicKtgsSnapshot } from '../data/ktgsSnapshot';
import type {
  Announcement,
  DataSourceMode,
  DataSourceStatus,
  Group,
  Lesson,
  ScheduleSnapshot,
  SubstitutionItem,
} from '../types/schedule';
import { recordObservedGroupBells } from '../utils/bellUtils';
import { addDays } from '../utils/timeUtils';
import {
  EiosFetchError,
  fetchEiosGroups,
  fetchEiosGroupSchedule,
  fetchEiosYears,
  fetchKtgsSubstitutions,
  getCurrentAcademicYear,
  isYandexFunctionUrl,
} from './eiosClient';
import {
  mergeSubstitutionsIntoLessons,
  normalizeGroupKey,
} from './eiosParser';

const CACHE_GROUPS_KEY = 'ktgs_cache_groups_v1';
const CACHE_ZAMENI_KEY = 'ktgs_cache_zameni_v1';
const CACHE_SCHED_PREFIX = 'ktgs_cache_sched_v1_';

interface CacheEnvelope<T> {
  savedAt: string;
  data: T;
}

function readStorageJson<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeStorageJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues cleanly
  }
}

export function getDataSourceMode(): DataSourceMode {
  return 'auto';
}

export function getEffectiveProxyUrl(): string {
  return COLLEGE_CONFIG.defaultYandexProxyUrl;
}

const GROUPS_CACHE_TTL_MS = 30 * 60 * 1000;
const SCHEDULE_CACHE_TTL_MS = 5 * 60 * 1000;

function isCacheFresh(savedAt: string, ttlMs: number): boolean {
  const ts = Date.parse(savedAt);
  if (Number.isNaN(ts)) return false;
  return Date.now() - ts < ttlMs;
}

function resolveApiEndpoints(): { eiosApiBase: string; ktgsSiteBase: string } {
  const effectiveProxy = getEffectiveProxyUrl();
  if (effectiveProxy) {
    if (isYandexFunctionUrl(effectiveProxy)) {
      return {
        eiosApiBase: COLLEGE_CONFIG.defaultEiosApiBase,
        ktgsSiteBase: effectiveProxy,
      };
    }
    if (effectiveProxy.endsWith('/api')) {
      return {
        eiosApiBase: effectiveProxy,
        ktgsSiteBase: effectiveProxy.replace(/\/api$/, ''),
      };
    }
    return {
      eiosApiBase: `${effectiveProxy}/api`,
      ktgsSiteBase: `${effectiveProxy}/ktgs`,
    };
  }
  return {
    eiosApiBase: COLLEGE_CONFIG.defaultEiosApiBase,
    ktgsSiteBase: COLLEGE_CONFIG.defaultKtgsSiteBase,
  };
}

async function fetchSnapshotFromUrl(url: string): Promise<ScheduleSnapshot | null> {
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as ScheduleSnapshot;
    if (!Array.isArray(data?.groups) || !data?.lessonsByGroup) return null;
    return data;
  } catch {
    return null;
  }
}

async function fetchStaticSnapshot(): Promise<ScheduleSnapshot | null> {
  if (COLLEGE_CONFIG.defaultSnapshotUrl) {
    const remote = await fetchSnapshotFromUrl(COLLEGE_CONFIG.defaultSnapshotUrl);
    if (remote) return remote;
  }
  return fetchSnapshotFromUrl(`${import.meta.env.BASE_URL}data/snapshot.json`);
}

function describeFallbackReason(err: unknown): string {
  if (err instanceof EiosFetchError) {
    return err.message;
  }
  if (err instanceof Error && err.name === 'AbortError') {
    return 'Тайм-аут подключения к ЭИОС (6.5 сек).';
  }
  return 'Не удалось подключиться к eios.ktgs.ru. Если включён VPN, прокси или блокировщик рекламы — отключите их и нажмите «Обновить сейчас».';
}

export async function loadGroups(options: {
  todayStr: string;
  forceRefresh?: boolean;
}): Promise<{ groups: Group[]; status: DataSourceStatus }> {
  const mode: DataSourceMode = 'auto';
  const { eiosApiBase } = resolveApiEndpoints();
  let usedYear = getCurrentAcademicYear(options.todayStr);
  const cached = readStorageJson<CacheEnvelope<Group[]>>(CACHE_GROUPS_KEY);

  if (
    !options.forceRefresh &&
    cached &&
    cached.data.length > 0 &&
    isCacheFresh(cached.savedAt, GROUPS_CACHE_TTL_MS)
  ) {
    return {
      groups: cached.data,
      status: {
        mode,
        origin: 'eios-live',
        lastUpdatedAt: cached.savedAt,
        isFallback: false,
      },
    };
  }

  let liveErrorDetail: string | undefined;

  try {
    let liveGroups = await fetchEiosGroups(eiosApiBase, usedYear);
    if (liveGroups.length === 0) {
      const years = await fetchEiosYears(eiosApiBase);
      const latestYear = years
        .map((y) => y.trim())
        .filter(Boolean)
        .pop();
      if (latestYear && latestYear !== usedYear) {
        usedYear = latestYear;
        liveGroups = await fetchEiosGroups(eiosApiBase, usedYear);
      }
    }

    if (liveGroups.length > 0) {
      const stamped = liveGroups.map((g) => ({
        ...g,
        yearName: g.yearName || usedYear,
      }));
      const nowIso = new Date().toISOString();
      writeStorageJson(CACHE_GROUPS_KEY, { savedAt: nowIso, data: stamped });
      return {
        groups: stamped,
        status: {
          mode,
          origin: 'eios-live',
          lastUpdatedAt: nowIso,
          isFallback: false,
        },
      };
    }
  } catch (err) {
    liveErrorDetail = describeFallbackReason(err);
    if (cached && cached.data.length > 0) {
      return {
        groups: cached.data,
        status: {
          mode,
          origin: 'cache',
          lastUpdatedAt: cached.savedAt,
          isFallback: true,
          warningMessage: 'Загружено из кэша',
          errorDetail: liveErrorDetail,
        },
      };
    }
  }

  const staticSnap = await fetchStaticSnapshot();
  if (staticSnap && staticSnap.groups.length > 0) {
    return {
      groups: staticSnap.groups,
      status: {
        mode,
        origin: 'static-snapshot',
        lastUpdatedAt: staticSnap.generatedAt,
        isFallback: true,
        warningMessage: 'Локальный снимок колледжа',
        errorDetail: liveErrorDetail,
      },
    };
  }

  const dynamicSnap = buildDynamicKtgsSnapshot(options.todayStr);
  return {
    groups: dynamicSnap.groups,
    status: {
      mode,
      origin: 'builtin-snapshot',
      lastUpdatedAt: dynamicSnap.generatedAt,
      isFallback: true,
      warningMessage: 'ЭИОС недоступен — показан демо-снимок КТиПТ',
      errorDetail: liveErrorDetail,
    },
  };
}

export async function loadWeekSchedule(
  group: Group,
  weekMondayStr: string,
  options: {
    todayStr: string;
    forceRefresh?: boolean;
  },
): Promise<{
  lessons: Lesson[];
  substitutions: SubstitutionItem[];
  status: DataSourceStatus;
}> {
  const mode: DataSourceMode = 'auto';
  const { eiosApiBase, ktgsSiteBase } = resolveApiEndpoints();
  const academicYear = group.yearName || getCurrentAcademicYear(weekMondayStr);
  const weekSundayStr = addDays(weekMondayStr, 6);
  const cacheKey = `${CACHE_SCHED_PREFIX}${group.id}_${weekMondayStr}`;
  const cachedSched = readStorageJson<CacheEnvelope<Lesson[]>>(cacheKey);
  const cachedZameni =
    readStorageJson<CacheEnvelope<SubstitutionItem[]>>(CACHE_ZAMENI_KEY);

  if (
    !options.forceRefresh &&
    cachedSched &&
    isCacheFresh(cachedSched.savedAt, SCHEDULE_CACHE_TTL_MS) &&
    cachedZameni &&
    isCacheFresh(cachedZameni.savedAt, SCHEDULE_CACHE_TTL_MS)
  ) {
    recordObservedGroupBells(group.name, cachedSched.data);
    return {
      lessons: cachedSched.data,
      substitutions: cachedZameni.data,
      status: {
        mode,
        origin: 'eios-live',
        lastUpdatedAt: cachedSched.savedAt,
        isFallback: false,
      },
    };
  }

  let liveErrorDetail: string | undefined;

  try {
    const [rawLessons, zameniResult] = await Promise.all([
      fetchEiosGroupSchedule(
        eiosApiBase,
        group.id,
        group.name,
        academicYear,
        weekMondayStr,
      ),
      fetchKtgsSubstitutions(ktgsSiteBase).catch(() => null),
    ]);

    const substitutions = zameniResult ?? cachedZameni?.data ?? [];
    if (zameniResult) {
      writeStorageJson(CACHE_ZAMENI_KEY, {
        savedAt: new Date().toISOString(),
        data: zameniResult,
      });
    }

    recordObservedGroupBells(group.name, rawLessons);

    const weekLessons = rawLessons.filter(
      (lesson) =>
        lesson.date >= weekMondayStr && lesson.date <= weekSundayStr,
    );
    const merged = mergeSubstitutionsIntoLessons(weekLessons, substitutions);
    const nowIso = new Date().toISOString();
    writeStorageJson(cacheKey, { savedAt: nowIso, data: merged });

    return {
      lessons: merged,
      substitutions,
      status: {
        mode,
        origin: 'eios-live',
        lastUpdatedAt: nowIso,
        isFallback: false,
      },
    };
  } catch (err) {
    liveErrorDetail = describeFallbackReason(err);
  }

  if (cachedSched) {
    recordObservedGroupBells(group.name, cachedSched.data);
    return {
      lessons: cachedSched.data,
      substitutions: cachedZameni?.data ?? [],
      status: {
        mode,
        origin: 'cache',
        lastUpdatedAt: cachedSched.savedAt,
        isFallback: true,
        warningMessage: 'Офлайн-кэш расписания',
        errorDetail: liveErrorDetail,
      },
    };
  }

  const staticSnap = await fetchStaticSnapshot();
  if (staticSnap) {
    const groupKey = normalizeGroupKey(group.name);
    const foundKey = Object.keys(staticSnap.lessonsByGroup).find(
      (k) => normalizeGroupKey(k) === groupKey,
    );
    const allGroupSnapLessons = foundKey
      ? staticSnap.lessonsByGroup[foundKey]
      : [];
    if (allGroupSnapLessons.length > 0) {
      recordObservedGroupBells(group.name, allGroupSnapLessons);
    }
    const snapLessons = allGroupSnapLessons.filter(
      (l) => l.date >= weekMondayStr && l.date <= weekSundayStr,
    );
    return {
      lessons: mergeSubstitutionsIntoLessons(
        snapLessons,
        staticSnap.substitutions ?? [],
      ),
      substitutions: staticSnap.substitutions ?? [],
      status: {
        mode,
        origin: 'static-snapshot',
        lastUpdatedAt: staticSnap.generatedAt,
        isFallback: true,
        warningMessage: 'Резервный снимок КТиПТ',
        errorDetail: liveErrorDetail,
      },
    };
  }

  const dynamicSnap = buildDynamicKtgsSnapshot(options.todayStr);
  const snapLessons = (dynamicSnap.lessonsByGroup[group.name] ?? []).filter(
    (l) => l.date >= weekMondayStr && l.date <= weekSundayStr,
  );
  return {
    lessons: snapLessons,
    substitutions: dynamicSnap.substitutions,
    status: {
      mode,
      origin: 'builtin-snapshot',
      lastUpdatedAt: dynamicSnap.generatedAt,
      isFallback: true,
      warningMessage: 'ЭИОС недоступен — показан демо-снимок',
      errorDetail: liveErrorDetail,
    },
  };
}

const FALLBACK_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'ktgs-bell-notice-fallback',
    title: 'Индивидуальное расписание звонков',
    body: 'Время пар и длительность обеденного перерыва рассчитываются автоматически для каждой группы по данным ЭИОС во вкладке «Звонки».',
    severity: 'info',
    publishedAt: '2026-12-01T08:00:00+03:00',
  },
];

export async function loadAnnouncements(): Promise<Announcement[]> {
  try {
    const response = await fetch(
      `${import.meta.env.BASE_URL}data/announcements.json`,
      { headers: { Accept: 'application/json' } },
    );
    if (!response.ok) return FALLBACK_ANNOUNCEMENTS;
    const data = (await response.json()) as Announcement[];
    return Array.isArray(data) ? data : FALLBACK_ANNOUNCEMENTS;
  } catch {
    return FALLBACK_ANNOUNCEMENTS;
  }
}
