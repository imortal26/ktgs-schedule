import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildEiosRequestUrl,
  checkProxyHealth,
  fetchKtgsSubstitutions,
  isYandexFunctionUrl,
} from '../eiosClient';

describe('eiosClient Yandex Cloud & path routing', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('detects Yandex Cloud Function URLs cleanly', () => {
    expect(
      isYandexFunctionUrl('https://functions.yandexcloud.net/d4e123456'),
    ).toBe(true);
    expect(isYandexFunctionUrl('https://example.ru/yc-proxy')).toBe(true);
    expect(isYandexFunctionUrl('/eios-api')).toBe(false);
    expect(isYandexFunctionUrl('https://rasp-proxy.example.ru/api')).toBe(
      false,
    );
  });

  it('builds query-parameter URLs for Yandex Cloud Functions without appending sub-paths', () => {
    const base = 'https://functions.yandexcloud.net/d4e123456/';

    expect(buildEiosRequestUrl(base, 'health')).toBe(
      'https://functions.yandexcloud.net/d4e123456?action=health',
    );
    expect(
      buildEiosRequestUrl(base, 'groups', { year: '2026-2027' }),
    ).toBe(
      'https://functions.yandexcloud.net/d4e123456?action=groups&year=2026-2027',
    );
    expect(
      buildEiosRequestUrl(base, 'schedule', {
        idGroup: '22001',
        year: '2026-2027',
        sdate: '2026-12-03',
      }),
    ).toBe(
      'https://functions.yandexcloud.net/d4e123456?action=schedule&idGroup=22001&year=2026-2027&sdate=2026-12-03',
    );
    expect(buildEiosRequestUrl(base, 'zameni')).toBe(
      'https://functions.yandexcloud.net/d4e123456?action=zameni',
    );
  });

  it('builds standard path URLs for Vite proxy and Nginx', () => {
    expect(
      buildEiosRequestUrl('/eios-api', 'groups', { year: '2026-2027' }),
    ).toBe('/eios-api/raspGrouplist?year=2026-2027');
    expect(buildEiosRequestUrl('/ktgs-site', 'zameni')).toBe(
      '/ktgs-site/students/raspisanie/zameni/',
    );
  });

  it('fetches substitutions from both Yandex JSON and raw ktgs.ru HTML', async () => {
    const jsonSub = {
      id: 'sub-1',
      date: '2026-12-04',
      dateDisplay: '04.12.2026',
      groupName: '220д',
      pairNumber: 1,
      originalSubject: 'Иностранный язык',
      newSubject: 'Физика',
      room: '165',
    };

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(JSON.stringify({ ok: true, items: [jsonSub] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    );

    const fromYandex = await fetchKtgsSubstitutions(
      'https://functions.yandexcloud.net/d4e123456',
    );
    expect(fromYandex).toEqual([jsonSub]);

    const html = `
      <table>
        <tr><th>Дата</th><th>Группа</th><th>Пара</th><th>Предмет</th><th>Изменения</th><th>Ауд</th></tr>
        <tr><td>04.12.2026</td><td>124</td><td>2</td><td>География</td><td>Математика</td><td>210</td></tr>
      </table>
    `;
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(html, {
          status: 200,
          headers: { 'content-type': 'text/html' },
        }),
      ),
    );

    const fromHtml = await fetchKtgsSubstitutions('/ktgs-site');
    expect(fromHtml).toHaveLength(1);
    expect(fromHtml[0]).toMatchObject({
      groupName: '124',
      pairNumber: 2,
      newSubject: 'Математика',
    });
  });

  it('checks hybrid direct EIOS + Yandex zameni health across all states', async () => {
    // 1. Both direct EIOS and Yandex zameni respond 200
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (String(url).includes('action=zameni')) {
          return new Response(
            JSON.stringify({ ok: true, count: 10, items: [] }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          );
        }
        return new Response(
          JSON.stringify({ data: { years: ['2026-2027'] } }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }),
    );

    const bothOk = await checkProxyHealth(
      'https://functions.yandexcloud.net/d4ert2luu3vmnqrhrc1j',
    );
    expect(bothOk.ok).toBe(true);
    expect(bothOk.eiosOk).toBe(true);
    expect(bothOk.zameniOk).toBe(true);
    expect(bothOk.message).toContain('ЭИОС напрямую + замены Yandex Cloud работают');

    // 2. Direct EIOS 403 (outside RU / VPN) while Yandex zameni works 200
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (String(url).includes('action=zameni')) {
          return new Response(
            JSON.stringify({ ok: true, count: 10, items: [] }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          );
        }
        return new Response('403 Доступ запрещён', {
          status: 403,
          headers: { 'content-type': 'text/html' },
        });
      }),
    );

    const hybridFallback = await checkProxyHealth(
      'https://functions.yandexcloud.net/d4ert2luu3vmnqrhrc1j',
    );
    expect(hybridFallback.ok).toBe(true);
    expect(hybridFallback.eiosOk).toBe(false);
    expect(hybridFallback.zameniOk).toBe(true);
    expect(hybridFallback.message).toContain('Замены Yandex Cloud работают');

    // 3. Empty URL tests direct EIOS directly
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({ data: { years: ['2026-2027'] } }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        ),
      ),
    );
    const directOnly = await checkProxyHealth('');
    expect(directOnly.ok).toBe(true);
    expect(directOnly.eiosOk).toBe(true);
    expect(directOnly.message).toContain('Прямой ЭИОС доступен');
  });
});
