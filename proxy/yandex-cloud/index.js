/**
 * Yandex Cloud Function (Node.js 22, CommonJS) — прокси + парсер расписания КТиПТ.
 * Работает напрямую по URL функции https://functions.yandexcloud.net/<ID>
 * без настройки API Gateway (маршрутизация через ?action=...).
 *
 * Точка входа в Yandex Cloud: index.handler
 * Среда выполнения: nodejs22
 */

'use strict';

const EIOS_BASE = 'https://eios.ktgs.ru/api';
const ZAMENI_URL = 'https://www.ktgs.ru/students/raspisanie/zameni/';
const UPSTREAM_TIMEOUT_MS = 8000;
const MAX_CACHE_ENTRIES = 250;

const TTL_MS = {
  years: 6 * 60 * 60 * 1000, // 6 часов
  groups: 30 * 60 * 1000, // 30 минут
  schedule: 5 * 60 * 1000, // 5 минут
  zameni: 5 * 60 * 1000, // 5 минут
};

/** @type {Map<string, { expiresAt: number, statusCode: number, contentType: string, body: string }>} */
const cache = new Map();

function getCorsHeaders() {
  return {
    'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGIN || '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept',
    'Access-Control-Expose-Headers': 'X-Proxy-Cache',
  };
}

function jsonResponse(statusCode, payload, extraHeaders = {}) {
  return {
    statusCode,
    headers: {
      ...getCorsHeaders(),
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders,
    },
    body: JSON.stringify(payload),
  };
}

function clearCache() {
  cache.clear();
}

function getCached(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry;
}

function setCached(key, ttlMs, value) {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) {
      cache.delete(oldestKey);
    }
  }
  cache.set(key, {
    expiresAt: Date.now() + ttlMs,
    statusCode: value.statusCode,
    contentType: value.contentType,
    body: value.body,
  });
}

function getCurrentAcademicYear(now = new Date()) {
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth() + 1;
  return m >= 8 ? `${y}-${y + 1}` : `${y - 1}-${y}`;
}

function normalizeQuery(event) {
  const raw = (event && event.queryStringParameters) || {};
  const result = {};
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v === 'string') {
      result[k] = v;
    }
  }
  return result;
}

function resolveAction(event, query) {
  if (query.action) {
    return String(query.action).trim().toLowerCase();
  }

  const rawPath = String((event && (event.path || event.url)) || '/').split('?')[0];
  if (rawPath === '/' || rawPath === '' || rawPath === '/health') {
    return 'health';
  }
  if (rawPath.includes('/Rasp/ListYears')) {
    return 'years';
  }
  if (rawPath.includes('/raspGrouplist')) {
    return 'groups';
  }
  if (rawPath.includes('/Rasp')) {
    return 'schedule';
  }
  if (rawPath.includes('zameni')) {
    return 'zameni';
  }
  return 'unknown';
}

function decodeHtmlEntities(input) {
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

function stripCellTags(cellHtml) {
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

function decodeHtmlResponse(buffer, contentTypeHeader = '') {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const ctLower = String(contentTypeHeader || '').toLowerCase();

  let charset = '';
  const ctMatch = /charset=([a-z0-9\-_]+)/i.exec(ctLower);
  if (ctMatch) {
    charset = ctMatch[1];
  } else {
    // Inspect first 2 KB ASCII bytes for <meta charset=...>
    const probe = new TextDecoder('latin1').decode(bytes.subarray(0, 2048));
    const metaMatch = /charset=["']?\s*([a-z0-9\-_]+)/i.exec(probe);
    if (metaMatch) {
      charset = metaMatch[1].toLowerCase();
    }
  }

  const normalizedCharset =
    charset === 'cp1251' || charset === 'windows-1251' ? 'windows-1251' : 'utf-8';

  try {
    return new TextDecoder(normalizedCharset).decode(bytes);
  } catch {
    return new TextDecoder('utf-8').decode(bytes);
  }
}

function parseZameniHtml(html) {
  const items = [];
  if (!html || !html.includes('<tr')) {
    return items;
  }

  const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  const cellRegex = /<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi;

  let rowMatch;
  let idx = 0;

  while ((rowMatch = rowRegex.exec(html)) !== null) {
    const rowHtml = rowMatch[1];
    const cells = [];
    let cellMatch;
    cellRegex.lastIndex = 0;

    while ((cellMatch = cellRegex.exec(rowHtml)) !== null) {
      cells.push(stripCellTags(cellMatch[1]));
    }

    if (cells.length < 5) continue;

    const dateMatch = /(\d{2})\.(\d{2})\.(\d{4})/.exec(cells[0]);
    if (!dateMatch) continue;

    const [, dd, mm, yyyy] = dateMatch;
    const isoDate = `${yyyy}-${mm}-${dd}`;
    const groupName = cells[1].trim();
    const pairNumber = Number.parseInt(cells[2], 10);

    if (!groupName || Number.isNaN(pairNumber)) continue;

    const groupKey = groupName.toLowerCase().replace(/\s+/g, '');
    items.push({
      id: `zameni-${isoDate}-${groupKey}-${pairNumber}-${idx}`,
      date: isoDate,
      dateDisplay: dateMatch[0],
      groupName,
      pairNumber,
      originalSubject: cells[3] || '',
      newSubject: cells[4] || '',
      room: (cells[5] || '').trim() || undefined,
    });
    idx += 1;
  }

  return items;
}

async function fetchUpstream(url, acceptHeader) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const res = await globalThis.fetch(url, {
      method: 'GET',
      headers: {
        'User-Agent': 'KTGS-Schedule-Yandex-Proxy/1.0',
        Accept: acceptHeader,
      },
      signal: controller.signal,
    });
    return res;
  } finally {
    clearTimeout(timer);
  }
}

async function handleEiosProxy(cacheKey, ttlMs, upstreamUrl) {
  const hit = getCached(cacheKey);
  if (hit) {
    return {
      statusCode: hit.statusCode,
      headers: {
        ...getCorsHeaders(),
        'Content-Type': hit.contentType,
        'X-Proxy-Cache': 'HIT',
      },
      body: hit.body,
    };
  }

  const upstreamRes = await fetchUpstream(upstreamUrl, 'application/json');
  const body = await upstreamRes.text();
  const contentType =
    upstreamRes.headers.get('content-type') || 'application/json; charset=utf-8';

  if (upstreamRes.ok) {
    setCached(cacheKey, ttlMs, {
      statusCode: upstreamRes.status,
      contentType,
      body,
    });
  }

  return {
    statusCode: upstreamRes.status,
    headers: {
      ...getCorsHeaders(),
      'Content-Type': contentType,
      'X-Proxy-Cache': 'MISS',
    },
    body,
  };
}

async function handleZameni(format) {
  const cacheKey = `zameni:${format}`;
  const hit = getCached(cacheKey);
  if (hit) {
    return {
      statusCode: hit.statusCode,
      headers: {
        ...getCorsHeaders(),
        'Content-Type': hit.contentType,
        'X-Proxy-Cache': 'HIT',
      },
      body: hit.body,
    };
  }

  const upstreamRes = await fetchUpstream(
    ZAMENI_URL,
    'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
  );

  if (!upstreamRes.ok) {
    return jsonResponse(
      upstreamRes.status,
      {
        ok: false,
        error: `Страница замен ktgs.ru вернула HTTP ${upstreamRes.status}`,
      },
      { 'X-Proxy-Cache': 'MISS' },
    );
  }

  const buffer = await upstreamRes.arrayBuffer();
  const html = decodeHtmlResponse(
    buffer,
    upstreamRes.headers.get('content-type') || '',
  );

  if (format === 'html') {
    setCached(cacheKey, TTL_MS.zameni, {
      statusCode: 200,
      contentType: 'text/html; charset=utf-8',
      body: html,
    });
    return {
      statusCode: 200,
      headers: {
        ...getCorsHeaders(),
        'Content-Type': 'text/html; charset=utf-8',
        'X-Proxy-Cache': 'MISS',
      },
      body: html,
    };
  }

  const items = parseZameniHtml(html);
  const body = JSON.stringify({
    ok: true,
    fetchedAt: new Date().toISOString(),
    count: items.length,
    items,
  });

  setCached(cacheKey, TTL_MS.zameni, {
    statusCode: 200,
    contentType: 'application/json; charset=utf-8',
    body,
  });

  return {
    statusCode: 200,
    headers: {
      ...getCorsHeaders(),
      'Content-Type': 'application/json; charset=utf-8',
      'X-Proxy-Cache': 'MISS',
    },
    body,
  };
}

async function handler(event) {
  const method = String((event && event.httpMethod) || 'GET').toUpperCase();

  if (method === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: getCorsHeaders(),
      body: '',
    };
  }

  if (method !== 'GET') {
    return jsonResponse(405, {
      ok: false,
      error: 'Method Not Allowed. Поддерживаются только GET и OPTIONS.',
    });
  }

  const query = normalizeQuery(event);
  const action = resolveAction(event, query);

  try {
    if (action === 'health') {
      return jsonResponse(200, {
        ok: true,
        service: 'ktgs-yandex-proxy',
        runtime: 'nodejs22',
        timestamp: new Date().toISOString(),
      });
    }

    if (action === 'years') {
      return await handleEiosProxy('years', TTL_MS.years, `${EIOS_BASE}/Rasp/ListYears`);
    }

    if (action === 'groups') {
      const year = (query.year || getCurrentAcademicYear()).trim();
      const upstreamUrl = `${EIOS_BASE}/raspGrouplist?year=${encodeURIComponent(year)}`;
      return await handleEiosProxy(`groups:${year}`, TTL_MS.groups, upstreamUrl);
    }

    if (action === 'schedule') {
      const idGroup = String(query.idGroup || '').trim();
      if (!/^\d+$/.test(idGroup)) {
        return jsonResponse(400, {
          ok: false,
          error: 'Параметр idGroup обязателен и должен быть числовым.',
        });
      }

      const year = (query.year || getCurrentAcademicYear()).trim();
      const params = new URLSearchParams({ idGroup, year });
      const sdate = String(query.sdate || '').trim();
      if (sdate) {
        params.set('sdate', sdate);
      }

      const upstreamUrl = `${EIOS_BASE}/Rasp?${params.toString()}`;
      const cacheKey = `schedule:${idGroup}:${year}:${sdate}`;
      return await handleEiosProxy(cacheKey, TTL_MS.schedule, upstreamUrl);
    }

    if (action === 'zameni') {
      const format = query.format === 'html' ? 'html' : 'json';
      return await handleZameni(format);
    }

    return jsonResponse(404, {
      ok: false,
      error: `Неизвестный параметр action="${action}". Доступны: health, years, groups, schedule, zameni.`,
    });
  } catch (err) {
    if (err && err.name === 'AbortError') {
      return jsonResponse(504, {
        ok: false,
        error: 'Тайм-аут обращения к порталу КТиПТ (8 секунд).',
      });
    }

    return jsonResponse(502, {
      ok: false,
      error: 'Ошибка обращения к серверу колледжа.',
      detail: err instanceof Error ? err.message : String(err),
    });
  }
}

module.exports = {
  handler,
  parseZameniHtml,
  decodeHtmlResponse,
  resolveAction,
  clearCache,
};
