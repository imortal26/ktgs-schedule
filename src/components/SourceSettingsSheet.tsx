import {
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  WifiOff,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { COLLEGE_CONFIG } from '../config/college';
import { openExternalUrl } from '../services/telegram';
import type { DataSourceStatus } from '../types/schedule';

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
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!isOpen) return null;

  const handleRefresh = async () => {
    setFeedback(null);
    setBusy(true);
    try {
      await onReload();
      setFeedback('Данные проверены и обновлены.');
    } finally {
      setBusy(false);
    }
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

  const diagnosticHint =
    status?.errorDetail ??
    (!isLive
      ? 'Для загрузки актуального расписания из ЭИОС нужен российский IP без VPN, прокси и блокировщиков.'
      : null);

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
            {diagnosticHint && (
              <p
                style={{
                  fontSize: 12,
                  color: 'var(--text-secondary)',
                  lineHeight: 1.4,
                }}
              >
                {diagnosticHint}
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

          {feedback && <p className="settings-feedback">{feedback}</p>}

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
