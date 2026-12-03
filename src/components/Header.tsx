import {
  CalendarDays,
  ChevronDown,
  Moon,
  Settings2,
  Sun,
} from 'lucide-react';
import { COLLEGE_CONFIG } from '../config/college';
import type { DataSourceStatus, Group } from '../types/schedule';

interface HeaderProps {
  selectedGroup: Group | null;
  theme: 'light' | 'dark';
  isTelegram: boolean;
  sourceStatus: DataSourceStatus | null;
  onOpenGroupPicker: () => void;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
}

export function Header({
  selectedGroup,
  theme,
  isTelegram,
  sourceStatus,
  onOpenGroupPicker,
  onToggleTheme,
  onOpenSettings,
}: HeaderProps) {
  const isLive = sourceStatus?.origin === 'eios-live';

  return (
    <header className="app-header">
      <div className="brand-wrap">
        <div className="brand-emblem" aria-hidden="true">
          <CalendarDays size={18} strokeWidth={2.2} />
        </div>
        <div className="brand-text">
          <h1 className="brand-title">Расписание {COLLEGE_CONFIG.shortName}</h1>
          <p className="brand-subtitle">{COLLEGE_CONFIG.city} • СПб</p>
        </div>
      </div>

      <div className="header-actions">
        <button
          id="btn-group-picker"
          type="button"
          className="group-pill"
          onClick={onOpenGroupPicker}
          aria-label="Выбрать учебную группу"
        >
          <span>
            {selectedGroup ? `Гр. ${selectedGroup.name}` : 'Выбрать группу'}
          </span>
          <ChevronDown size={14} strokeWidth={2.4} />
        </button>

        {!isTelegram && (
          <button
            id="btn-theme-toggle"
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            aria-label={
              theme === 'light'
                ? 'Включить тёмную тему'
                : 'Включить светлую тему'
            }
            title={theme === 'light' ? 'Тёмная тема' : 'Светлая тема'}
          >
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>
        )}

        <button
          id="btn-source-settings"
          type="button"
          className="icon-btn"
          onClick={onOpenSettings}
          aria-label="Настройки источника данных"
          title="Источник расписания"
        >
          <Settings2 size={16} />
          {sourceStatus && (
            <span
              className={`status-dot ${
                isLive ? 'status-dot--live' : 'status-dot--fallback'
              }`}
              aria-hidden="true"
            />
          )}
        </button>
      </div>
    </header>
  );
}
