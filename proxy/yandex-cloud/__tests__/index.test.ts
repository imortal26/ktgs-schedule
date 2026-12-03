import { createRequire } from 'node:module';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const {
  handler,
  clearCache,
  decodeHtmlResponse,
} = require('../index.js') as {
  handler: (event: Record<string, unknown>) => Promise<{
    statusCode: number;
    headers: Record<string, string>;
    body: string;
  }>;
  clearCache: () => void;
  decodeHtmlResponse: (buf: ArrayBuffer | Uint8Array, ct?: string) => string;
};

function encodeWindows1251AsciiWithWord(prefix: string, cp1251Bytes: number[], suffix: string): Uint8Array {
  const enc = new TextEncoder();
  const a = enc.encode(prefix);
  const b = new Uint8Array(cp1251Bytes);
  const c = enc.encode(suffix);
  const out = new Uint8Array(a.length + b.length + c.length);
  out.set(a, 0);
  out.set(b, a.length);
  out.set(c, a.length + b.length);
  return out;
}

describe('Yandex Cloud Function proxy (proxy/yandex-cloud/index.js)', () => {
  beforeEach(() => {
    clearCache();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('responds to OPTIONS preflight with 204 and CORS headers', async () => {
    const res = await handler({ httpMethod: 'OPTIONS' });
    expect(res.statusCode).toBe(204);
    expect(res.headers['Access-Control-Allow-Origin']).toBe('*');
    expect(res.headers['Access-Control-Allow-Methods']).toContain('GET');
  });

  it('returns 405 for non-GET methods', async () => {
    const res = await handler({ httpMethod: 'POST' });
    expect(res.statusCode).toBe(405);
    expect(res.headers['Access-Control-Allow-Origin']).toBe('*');
  });

  it('returns 200 ok JSON on action=health', async () => {
    const res = await handler({
      httpMethod: 'GET',
      queryStringParameters: { action: 'health' },
    });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body).toMatchObject({
      ok: true,
      service: 'ktgs-yandex-proxy',
      runtime: 'nodejs22',
    });
  });

  it('proxies years, groups, schedule and caches responses across calls', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes('/Rasp/ListYears')) {
        return new Response(
          JSON.stringify({ data: { years: ['2026-2027'] }, state: 1 }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      if (url.includes('/raspGrouplist')) {
        return new Response(
          JSON.stringify({ data: [{ id: 8540, name: '220д', kurs: 2 }], state: 1 }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      if (url.includes('/Rasp?')) {
        return new Response(
          JSON.stringify({ data: { rasp: [{ код: 1, группа: '220д' }] }, state: 1 }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      return new Response('Not found', { status: 404 });
    });

    vi.stubGlobal('fetch', fetchMock);

    // years
    const yearsRes = await handler({
      httpMethod: 'GET',
      queryStringParameters: { action: 'years' },
    });
    expect(yearsRes.statusCode).toBe(200);
    expect(JSON.parse(yearsRes.body).data.years).toEqual(['2026-2027']);

    // groups (MISS then HIT)
    const groupsFirst = await handler({
      httpMethod: 'GET',
      queryStringParameters: { action: 'groups', year: '2026-2027' },
    });
    expect(groupsFirst.statusCode).toBe(200);
    expect(groupsFirst.headers['X-Proxy-Cache']).toBe('MISS');
    expect(fetchMock).toHaveBeenCalledWith(
      'https://eios.ktgs.ru/api/raspGrouplist?year=2026-2027',
      expect.any(Object),
    );

    const groupsSecond = await handler({
      httpMethod: 'GET',
      queryStringParameters: { action: 'groups', year: '2026-2027' },
    });
    expect(groupsSecond.headers['X-Proxy-Cache']).toBe('HIT');
    // fetch called once for years + once for groups = 2 total
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // schedule
    const schedRes = await handler({
      httpMethod: 'GET',
      queryStringParameters: {
        action: 'schedule',
        idGroup: '8540',
        year: '2026-2027',
        sdate: '2026-12-03',
      },
    });
    expect(schedRes.statusCode).toBe(200);
    expect(fetchMock).toHaveBeenLastCalledWith(
      'https://eios.ktgs.ru/api/Rasp?idGroup=8540&year=2026-2027&sdate=2026-12-03',
      expect.any(Object),
    );
  });

  it('parses UTF-8 zameni HTML table into structured JSON items', async () => {
    const html = `
      <html>
        <head><meta charset="utf-8"></head>
        <body>
          <table>
            <tr><th>Дата</th><th>Группа</th><th>Пара</th><th>Предмет</th><th>Изменения</th><th>Ауд</th></tr>
            <tr>
              <td>04.12.2026</td>
              <td>220д</td>
              <td>1</td>
              <td>Иностранный язык</td>
              <td>Внедрение КС Мяртмаа М.Р.</td>
              <td>410</td>
            </tr>
          </table>
        </body>
      </html>
    `;

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(html, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } })),
    );

    const res = await handler({
      httpMethod: 'GET',
      queryStringParameters: { action: 'zameni' },
    });

    expect(res.statusCode).toBe(200);
    expect(res.headers['X-Proxy-Cache']).toBe('MISS');
    const body = JSON.parse(res.body);
    expect(body.ok).toBe(true);
    expect(body.count).toBe(1);
    expect(body.items[0]).toMatchObject({
      date: '2026-12-04',
      dateDisplay: '04.12.2026',
      groupName: '220д',
      pairNumber: 1,
      originalSubject: 'Иностранный язык',
      newSubject: 'Внедрение КС Мяртмаа М.Р.',
      room: '410',
    });
  });

  it('decodes windows-1251 HTML bytes cleanly', () => {
    // "Физика" in windows-1251: Ф(0xD4) и(0xE8) з(0xE7) и(0xE8) к(0xEA) а(0xE0)
    const bytes = encodeWindows1251AsciiWithWord(
      '<html><head><meta charset="windows-1251"></head><td>',
      [0xd4, 0xe8, 0xe7, 0xe8, 0xea, 0xe0],
      '</td></html>',
    );
    const decoded = decodeHtmlResponse(bytes, 'text/html');
    expect(decoded).toContain('<td>Физика</td>');
  });

  it('returns 400 on invalid idGroup, 404 on unknown action, and 502 on upstream error with CORS', async () => {
    const badSchedule = await handler({
      httpMethod: 'GET',
      queryStringParameters: { action: 'schedule', idGroup: 'abc' },
    });
    expect(badSchedule.statusCode).toBe(400);
    expect(badSchedule.headers['Access-Control-Allow-Origin']).toBe('*');

    const unknownAction = await handler({
      httpMethod: 'GET',
      queryStringParameters: { action: 'nonexistent' },
    });
    expect(unknownAction.statusCode).toBe(404);
    expect(unknownAction.headers['Access-Control-Allow-Origin']).toBe('*');

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('ECONNREFUSED');
      }),
    );
    const upstreamFail = await handler({
      httpMethod: 'GET',
      queryStringParameters: { action: 'years' },
    });
    expect(upstreamFail.statusCode).toBe(502);
    expect(upstreamFail.headers['Access-Control-Allow-Origin']).toBe('*');
  });
});
