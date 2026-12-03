import type { Group, Lesson, SubstitutionItem } from '../types/schedule';
import {
  normalizeEiosGroup,
  normalizeEiosLesson,
  parseKtgsZameniHtml,
  type RawEiosGroup,
  type RawEiosLesson,
} from './eiosParser';

const DEFAULT_TIMEOUT_MS = 6500;

export type ProxyAction = 'health' | 'years' | 'groups' | 'schedule' | 'zameni';

export interface ProxyHealthResult {
  ok: boolean;
  latencyMs: number;
  message: string;
  isYandex: boolean;
  eiosOk: boolean;
  zameniOk: boolean;
}

export class EiosFetchError extends Error {
  status?: number;
  isBlocked: boolean;

  constructor(message: string, status?: number, isBlocked = false) {
    super(message);
    this.name = 'EiosFetchError';
    this.status = status;
    this.isBlocked = isBlocked;
  }
}

export function getCurrentAcademicYear(dateStr: string): string {
  const [yStr, mStr] = dateStr.split('-');
  const year = Number.parseInt(yStr, 10);
  const month = Number.parseInt(mStr, 10);
  if (Number.isNaN(year) || Number.isNaN(month)) {
    return '2026-2027';
  }
  return month >= 8 ? `${year}-${year + 1}` : `${year - 1}-${year}`;
}

export function isYandexFunctionUrl(url: string): boolean {
  const clean = url.trim().toLowerCase();
  if (!clean) return false;
  return (
    clean.includes('functions.yandexcloud.net') ||
    clean.includes('action=') ||
    clean.endsWith('/yc-proxy')
  );
}

function trimTrailingSlash(base: string): string {
  return base.replace(/\/+$/, '');
}

export function buildEiosRequestUrl(
  apiBase: string,
  action: ProxyAction,
  params: Record<string, string | undefined> = {},
): string {
  const trimmed = apiBase.trim();

  if (isYandexFunctionUrl(trimmed)) {
    const [rawPath, rawQuery] = trimmed.split('?');
    const basePath = trimTrailingSlash(rawPath);
    const search = new URLSearchParams(rawQuery ?? '');
    search.set('action', action);
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') {
        search.set(k, v);
      }
    }
    return `${basePath}?${search.toString()}`;
  }

  const base = trimTrailingSlash(trimmed);
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') {
      search.set(k, v);
    }
  }
  const qs = search.toString();

  switch (action) {
    case 'health':
    case 'years':
      return `${base}/Rasp/ListYears`;
    case 'groups':
      return `${base}/raspGrouplist${qs ? `?${qs}` : ''}`;
    case 'schedule':
      return `${base}/Rasp${qs ? `?${qs}` : ''}`;
    case 'zameni':
      return base.includes('zameni') ? base : `${base}/students/raspisanie/zameni/`;
  }
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...init,
      signal: controller.signal,
    });
    return response;
  } finally {
    globalThis.clearTimeout(timer);
  }
}

async function fetchJsonSafe<T>(url: string): Promise<T> {
  // Simple GET without custom headers avoids extra CORS preflight requests on eios.ktgs.ru
  const response = await fetchWithTimeout(url);

  if (response.status === 429) {
    throw new EiosFetchError(
      'ЭИОС временно ограничил частоту запросов (HTTP 429). Попробуйте обновить через несколько секунд.',
      429,
      false,
    );
  }

  if (response.status === 403 || response.status === 401) {
    throw new EiosFetchError(
      'Доступ к ЭИОС КТиПТ открыт только из России без VPN (HTTP 403).',
      response.status,
      true,
    );
  }

  if (!response.ok) {
    throw new EiosFetchError(
      `Ошибка ответа ЭИОС (HTTP ${response.status})`,
      response.status,
      false,
    );
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const text = await response.text();
    if (text.includes('403') || text.includes('Доступ запрещ')) {
      throw new EiosFetchError(
        'Портал ЭИОС вернул страницу блокировки 403.',
        403,
        true,
      );
    }
    return JSON.parse(text) as T;
  }

  return (await response.json()) as T;
}

export async function fetchEiosYears(apiBase: string): Promise<string[]> {
  const url = buildEiosRequestUrl(apiBase, 'years');
  const payload = await fetchJsonSafe<{ data?: { years?: string[] } }>(url);
  return payload.data?.years ?? [];
}

export async function fetchEiosGroups(
  apiBase: string,
  year: string,
): Promise<Group[]> {
  const url = buildEiosRequestUrl(apiBase, 'groups', { year });
  const payload = await fetchJsonSafe<{ data?: RawEiosGroup[] }>(url);
  const list = Array.isArray(payload.data) ? payload.data : [];
  return list
    .map(normalizeEiosGroup)
    .filter((g) => g.name.length > 0)
    .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
}

export async function fetchEiosGroupSchedule(
  apiBase: string,
  groupId: number,
  groupName: string,
  year: string,
  sdate?: string,
): Promise<Lesson[]> {
  const url = buildEiosRequestUrl(apiBase, 'schedule', {
    idGroup: String(groupId),
    year,
    sdate,
  });

  const payload = await fetchJsonSafe<{
    data?: { rasp?: RawEiosLesson[] };
  }>(url);

  const rawLessons = Array.isArray(payload.data?.rasp) ? payload.data.rasp : [];
  return rawLessons.map((item) => normalizeEiosLesson(item, groupName));
}

export async function fetchKtgsSubstitutions(
  siteBase: string,
): Promise<SubstitutionItem[]> {
  const targetUrl = buildEiosRequestUrl(siteBase, 'zameni');
  const expectJson = isYandexFunctionUrl(siteBase);

  const response = await fetchWithTimeout(
    targetUrl,
    expectJson
      ? undefined
      : { headers: { Accept: 'text/html,application/xhtml+xml' } },
  );

  if (!response.ok) {
    throw new EiosFetchError(
      `Страница замен вернула HTTP ${response.status}`,
      response.status,
      response.status === 403,
    );
  }

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json') || expectJson) {
    const data = (await response.json()) as { items?: SubstitutionItem[] };
    return Array.isArray(data?.items) ? data.items : [];
  }

  const html = await response.text();
  return parseKtgsZameniHtml(html);
}

interface ProbeOutcome {
  ok: boolean;
  statusLabel: string;
}

async function probeEndpoint(
  url: string,
  validateJson?: (data: Record<string, unknown>) => boolean,
): Promise<ProbeOutcome> {
  try {
    const res = await fetchWithTimeout(url, undefined, 6000);
    if (!res.ok) {
      return { ok: false, statusLabel: `HTTP ${res.status}` };
    }
    if (validateJson) {
      const json = (await res.json()) as Record<string, unknown>;
      if (!validateJson(json)) {
        return { ok: false, statusLabel: 'неверный формат ответа' };
      }
    }
    return { ok: true, statusLabel: '200 OK' };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return { ok: false, statusLabel: 'тайм-аут' };
    }
    return { ok: false, statusLabel: 'ошибка сети/CORS' };
  }
}

export async function checkProxyHealth(
  rawProxyUrl: string,
  directEiosBase = 'https://eios.ktgs.ru/api',
): Promise<ProxyHealthResult> {
  const trimmed = trimTrailingSlash(rawProxyUrl.trim());
  const startedAt = Date.now();

  if (!trimmed) {
    const eiosRes = await probeEndpoint(
      buildEiosRequestUrl(directEiosBase, 'years'),
      (d) => Boolean(d && typeof d === 'object' && 'data' in d),
    );
    const latencyMs = Math.max(1, Date.now() - startedAt);
    return {
      ok: eiosRes.ok,
      latencyMs,
      isYandex: false,
      eiosOk: eiosRes.ok,
      zameniOk: false,
      message: eiosRes.ok
        ? `Прямой ЭИОС доступен • ${latencyMs} мс`
        : `Прямой ЭИОС вернул ${eiosRes.statusLabel} (требуется сеть РФ без VPN).`,
    };
  }

  const isYandex = isYandexFunctionUrl(trimmed);

  if (isYandex) {
    const [eiosOutcome, zameniOutcome] = await Promise.all([
      probeEndpoint(
        buildEiosRequestUrl(directEiosBase, 'years'),
        (d) => Boolean(d && typeof d === 'object' && 'data' in d),
      ),
      probeEndpoint(
        buildEiosRequestUrl(trimmed, 'zameni'),
        (d) => Boolean(d && d.ok === true),
      ),
    ]);
    const latencyMs = Math.max(1, Date.now() - startedAt);

    if (eiosOutcome.ok && zameniOutcome.ok) {
      return {
        ok: true,
        latencyMs,
        isYandex: true,
        eiosOk: true,
        zameniOk: true,
        message: `ЭИОС напрямую + замены Yandex Cloud работают • ${latencyMs} мс`,
      };
    }

    if (!eiosOutcome.ok && zameniOutcome.ok) {
      return {
        ok: true,
        latencyMs,
        isYandex: true,
        eiosOk: false,
        zameniOk: true,
        message: `Замены Yandex Cloud работают (${latencyMs} мс). Прямой ЭИОС вернул ${eiosOutcome.statusLabel} — в РФ без VPN расписание откроется напрямую.`,
      };
    }

    if (eiosOutcome.ok && !zameniOutcome.ok) {
      return {
        ok: false,
        latencyMs,
        isYandex: true,
        eiosOk: true,
        zameniOk: false,
        message: `Прямой ЭИОС работает, но Yandex Cloud замены вернули ${zameniOutcome.statusLabel}.`,
      };
    }

    return {
      ok: false,
      latencyMs,
      isYandex: true,
      eiosOk: false,
      zameniOk: false,
      message: `Нет доступа к ЭИОС (${eiosOutcome.statusLabel}) и Yandex Cloud (${zameniOutcome.statusLabel}).`,
    };
  }

  const customApiBase = trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
  const customOutcome = await probeEndpoint(
    buildEiosRequestUrl(customApiBase, 'years'),
  );
  const latencyMs = Math.max(1, Date.now() - startedAt);

  return {
    ok: customOutcome.ok,
    latencyMs,
    isYandex: false,
    eiosOk: customOutcome.ok,
    zameniOk: customOutcome.ok,
    message: customOutcome.ok
      ? `Прокси отвечает • ${latencyMs} мс`
      : `Прокси вернул ${customOutcome.statusLabel}.`,
  };
}
