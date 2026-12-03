export interface CollegeConfig {
  shortName: string;
  fullName: string;
  city: string;
  timezone: string;
  eiosWebUrl: string;
  ktgsZameniUrl: string;
  defaultEiosApiBase: string;
  defaultKtgsSiteBase: string;
  defaultYandexProxyUrl: string;
  defaultSnapshotUrl: string;
}

const defaultYandexProxyUrl = (
  import.meta.env.VITE_YANDEX_PROXY_URL || ''
)
  .trim()
  .replace(/\/+$/, '');

const defaultSnapshotUrl = (import.meta.env.VITE_SNAPSHOT_URL || '').trim();

const defaultApiBase = (
  import.meta.env.VITE_EIOS_API_BASE || 'https://eios.ktgs.ru/api'
)
  .trim()
  .replace(/\/+$/, '');

const defaultSiteBase = (
  import.meta.env.VITE_KTGS_SITE_BASE ||
  (import.meta.env.DEV ? '/ktgs-site' : 'https://www.ktgs.ru')
)
  .trim()
  .replace(/\/+$/, '');

export const COLLEGE_CONFIG: CollegeConfig = {
  shortName: 'КТиПТ',
  fullName: 'Колледж туризма и прикладных технологий Санкт-Петербурга',
  city: 'Санкт-Петербург',
  timezone: 'Europe/Moscow',
  eiosWebUrl: 'https://eios.ktgs.ru/WebApp/#/Rasp/List',
  ktgsZameniUrl: 'https://www.ktgs.ru/students/raspisanie/zameni/',
  defaultEiosApiBase: defaultApiBase,
  defaultKtgsSiteBase: defaultSiteBase,
  defaultYandexProxyUrl,
  defaultSnapshotUrl,
};
