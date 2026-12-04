import {
  Bell,
  CalendarDays,
  CalendarRange,
  ChevronDown,
  Moon,
  RefreshCw,
  Settings2,
  Sun,
} from 'lucide-react';
import { COLLEGE_CONFIG } from '../config/college';
import type { AppTab, DataSourceStatus, Group } from '../types/schedule';

interface HeaderProps {
  selectedGroup: Group | null;
  activeTab: AppTab;
  groupSubstitutionsCount: number;
  collegeTimeStr: string;
  theme: 'light' | 'dark';
  isTelegram: boolean;
  sourceStatus: DataSourceStatus | null;
  onChangeTab: (tab: AppTab) => void;
  onOpenGroupPicker: () => void;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
}

export function Header({
  selectedGroup,
  activeTab,
  groupSubstitutionsCount,
  collegeTimeStr,
  theme,
  isTelegram,
  sourceStatus,
  onChangeTab,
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
          <h1 className="brand-title">
            <span className="brand-title-full">
              Расписание {COLLEGE_CONFIG.shortName}
            </span>
            <span className="brand-title-short" aria-hidden="true">
              {COLLEGE_CONFIG.shortName}
            </span>
          </h1>
          <p className="brand-subtitle">
            <span className="brand-subtitle-full">
              {COLLEGE_CONFIG.city} • СПб
            </span>
            <span className="brand-subtitle-short" aria-hidden="true">
              Расписание пар
            </span>
          </p>
        </div>
      </div>

      {/* Desktop macOS Liquid Glass Segmented Navigation */}
      <nav
        className="desktop-nav desktop-only"
        aria-label="Основная навигация"
      >
        <button
          id="desktop-tab-schedule"
          type="button"
          className={`desktop-nav-tab ${
            activeTab === 'schedule' ? 'desktop-nav-tab--active' : ''
          }`}
          onClick={() => onChangeTab('schedule')}
        >
          <CalendarRange size={15} />
          <span>Пары</span>
        </button>

        <button
          id="desktop-tab-bells"
          type="button"
          className={`desktop-nav-tab ${
            activeTab === 'bells' ? 'desktop-nav-tab--active' : ''
          }`}
          onClick={() => onChangeTab('bells')}
        >
          <Bell size={15} />
          <span>Звонки</span>
        </button>

        <button
          id="desktop-tab-substitutions"
          type="button"
          className={`desktop-nav-tab ${
            activeTab === 'substitutions' ? 'desktop-nav-tab--active' : ''
          }`}
          onClick={() => onChangeTab('substitutions')}
        >
          <RefreshCw size={15} />
          <span>Замены</span>
          {groupSubstitutionsCount > 0 && (
            <span className="desktop-nav-badge mono-num">
              {groupSubstitutionsCount}
            </span>
          )}
        </button>
      </nav>

      <div className="header-actions">
        <span
          className="header-clock-pill mono-num desktop-only"
          title="Текущее время в Санкт-Петербурге"
        >
          СПб {collegeTimeStr}
        </span>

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
