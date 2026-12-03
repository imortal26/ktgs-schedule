import {
  Activity,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  Trash2,
  Upload,
  WifiOff,
  X,
} from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { COLLEGE_CONFIG } from '../config/college';
import {
  checkProxyHealth,
  type ProxyHealthResult,
} from '../services/eiosClient';
import {
  clearCustomSnapshot,
  getCustomSnapshot,
  getDataSourceMode,
  getEffectiveProxyUrl,
  importSnapshotJson,
  setCustomProxyUrl,
  setDataSourceMode,
} from '../services/scheduleRepository';
import { openExternalUrl } from '../services/telegram';
import type { DataSourceMode, DataSourceStatus } from '../types/schedule';

interface SourceSettingsSheetProps {
  isOpen: boolean;
  status: DataSourceStatus | null;
  onClose: () => void;
  onReload: () => Promise<void>;
}

const ORIGIN_LABELS: Record<string, string> = {
  'eios-live': 'ЭИОС КТиПТ (онлайн)',
  cache: 'Офлайн-кэш браузера',
  'static-snapshot': 'Локальный снимок JSON',
  'builtin-snapshot': 'Встроенный демо-снимок КТиПТ',
};

export function SourceSettingsSheet({
  isOpen,
  status,
  onClose,
  onReload,
}: SourceSettingsSheetProps) {
  const [mode, setMode] = useState<DataSourceMode>(() => getDataSourceMode());
  const [proxyUrl, setProxyUrl] = useState<string>(() =>
    getEffectiveProxyUrl(),
  );
  const [hasCustomSnap, setHasCustomSnap] = useState<boolean>(() =>
    Boolean(getCustomSnapshot()),
  );
  const [proxyHealth, setProxyHealth] = useState<ProxyHealthResult | null>(
    null,
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleModeChange = async (nextMode: DataSourceMode) => {
    setMode(nextMode);
    setDataSourceMode(nextMode);
    setFeedback(null);
    setErrorMsg(null);
    setBusy(true);
    try {
      await onReload();
    } finally {
      setBusy(false);
    }
  };

  const handleTestProxy = async () => {
    setProxyHealth(null);
    setFeedback(null);
    setErrorMsg(null);
    setBusy(true);
    try {
      const result = await checkProxyHealth(proxyUrl);
      setProxyHealth(result);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProxy = async () => {
    setCustomProxyUrl(proxyUrl);
    setProxyHealth(null);
    setFeedback('Адрес прокси сохранён. Обновляю данные...');
    setErrorMsg(null);
    setBusy(true);
    try {
      await onReload();
      setFeedback('Источник расписания обновлён.');
    } finally {
      setBusy(false);
    }
  };

  const handleRefresh = async () => {
    setFeedback(null);
    setErrorMsg(null);
    setBusy(true);
    try {
      await onReload();
      setFeedback('Данные проверены и обновлены.');
    } finally {
      setBusy(false);
    }
  };

  const handleFileImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    setErrorMsg(null);
    try {
      const text = await file.text();
      importSnapshotJson(text);
      setHasCustomSnap(true);
      setFeedback(`Снимок «${file.name}» импортирован.`);
      await onReload();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Не удалось прочитать файл JSON.',
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleClearCustomSnap = async () => {
    clearCustomSnapshot();
    setHasCustomSnap(false);
    setFeedback('Пользовательский снимок удалён.');
    await onReload();
  };

  const isLive = status?.origin === 'eios-live';
  const updatedText = status?.lastUpdatedAt
    ? new Date(status.lastUpdatedAt).toLocaleString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-sheet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sheet-panel">
        <div className="sheet-handle" aria-hidden="true" />
        <div className="sheet-header">
          <h2 id="settings-sheet-title" className="sheet-title">
            Источник данных расписания
          </h2>
          <button
            id="btn-close-settings-sheet"
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Закрыть настройки"
          >
            <X size={16} />
          </button>
        </div>

        <div className="sheet-body">
          <div className="settings-block">
            <div className="settings-row">
              <span>Статус</span>
              <strong
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  color: isLive ? 'var(--live-ink)' : 'var(--amber-ink)',
                }}
              >
                {isLive ? <CheckCircle2 size={15} /> : <WifiOff size={15} />}
                {status ? ORIGIN_LABELS[status.origin] : 'Загрузка...'}
              </strong>
            </div>
            <div className="settings-row">
              <span>Обновлено</span>
              <span className="mono-num">{updatedText}</span>
            </div>
            {status?.errorDetail && (
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                {status.errorDetail}
              </p>
            )}
            <button
              id="btn-refresh-schedule"
              type="button"
              className="primary-btn"
              onClick={handleRefresh}
              disabled={busy}
            >
              <RefreshCw size={15} />
              {busy ? 'Обновляем...' : 'Обновить сейчас'}
            </button>
          </div>

          <div className="settings-block">
            <p className="picker-section-label" style={{ marginBottom: 2 }}>
              Режим загрузки
            </p>
            <div className="chips-row">
              {(
                [
                  ['auto', 'Авто (ЭИОС → снимок)'],
                  ['live', 'Только ЭИОС'],
                  ['snapshot', 'Демо / снимок'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  id={`btn-mode-${val}`}
                  type="button"
                  className={`filter-chip ${
                    mode === val ? 'filter-chip--active' : ''
                  }`}
                  onClick={() => handleModeChange(val)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="settings-block">
            <p className="picker-section-label" style={{ marginBottom: 2 }}>
              Гибридное подключение (ЭИОС + Yandex Cloud)
            </p>
            <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
              Пары и группы загружаются напрямую с <code>eios.ktgs.ru</code> (в РФ без VPN),
              а замены с <code>ktgs.ru</code> — через вашу Yandex Cloud Function.
            </p>
            <input
              id="input-proxy-url"
              type="url"
              className="settings-input"
              value={proxyUrl}
              onChange={(e) => {
                setProxyUrl(e.target.value);
                setProxyHealth(null);
              }}
              placeholder="https://functions.yandexcloud.net/d4e..."
              aria-label="URL прокси-сервера для ЭИОС"
            />
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                id="btn-test-proxy"
                type="button"
                className="secondary-btn"
                onClick={handleTestProxy}
                disabled={busy}
              >
                <Activity size={14} />
                Проверить
              </button>
              <button
                id="btn-save-proxy"
                type="button"
                className="primary-btn"
                style={{ flex: 1, height: 38 }}
                onClick={handleSaveProxy}
                disabled={busy}
              >
                Сохранить и применить
              </button>
            </div>
            {proxyHealth && (
              <p
                id="proxy-health-status"
                className={
                  proxyHealth.ok ? 'settings-feedback' : 'settings-error'
                }
              >
                {proxyHealth.message}
              </p>
            )}
          </div>

          <div className="settings-block">
            <p className="picker-section-label" style={{ marginBottom: 2 }}>
              Резервный JSON-снимок
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileImport}
              style={{ display: 'none' }}
            />
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                id="btn-import-snapshot"
                type="button"
                className="secondary-btn"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={14} />
                Загрузить snapshot.json
              </button>
              {hasCustomSnap && (
                <button
                  id="btn-clear-snapshot"
                  type="button"
                  className="secondary-btn"
                  onClick={handleClearCustomSnap}
                >
                  <Trash2 size={14} />
                  Сбросить
                </button>
              )}
            </div>
          </div>

          {feedback && <p className="settings-feedback">{feedback}</p>}
          {errorMsg && <p className="settings-error">{errorMsg}</p>}

          <button
            id="btn-open-eios-web"
            type="button"
            className="official-link-btn"
            onClick={() => openExternalUrl(COLLEGE_CONFIG.eiosWebUrl)}
          >
            <ExternalLink size={15} />
            Открыть оригинальный ЭИОС КТиПТ
          </button>
        </div>
      </div>
    </div>
  );
}
