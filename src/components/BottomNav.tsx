import { Bell, CalendarRange, RefreshCw } from 'lucide-react';
import { hapticSelection } from '../services/telegram';
import type { AppTab } from '../types/schedule';

interface BottomNavProps {
  activeTab: AppTab;
  groupSubstitutionsCount: number;
  onChangeTab: (tab: AppTab) => void;
}

export function BottomNav({
  activeTab,
  groupSubstitutionsCount,
  onChangeTab,
}: BottomNavProps) {
  const select = (tab: AppTab) => {
    if (tab !== activeTab) {
      hapticSelection();
      onChangeTab(tab);
    }
  };

  return (
    <div className="mobile-dock-wrap">
      <div className="mobile-bottom-fade" aria-hidden="true" />
      <nav className="bottom-nav" aria-label="Основные разделы">
        <button
          id="tab-schedule"
          type="button"
          className={`nav-tab ${
            activeTab === 'schedule' ? 'nav-tab--active' : ''
          }`}
          onClick={() => select('schedule')}
        >
          <span className="nav-icon-wrap">
            <CalendarRange size={19} strokeWidth={2.1} />
          </span>
          <span>Пары</span>
        </button>

        <button
          id="tab-bells"
          type="button"
          className={`nav-tab ${activeTab === 'bells' ? 'nav-tab--active' : ''}`}
          onClick={() => select('bells')}
        >
          <span className="nav-icon-wrap">
            <Bell size={19} strokeWidth={2.1} />
          </span>
          <span>Звонки</span>
        </button>

        <button
          id="tab-substitutions"
          type="button"
          className={`nav-tab ${
            activeTab === 'substitutions' ? 'nav-tab--active' : ''
          }`}
          onClick={() => select('substitutions')}
        >
          <span className="nav-icon-wrap">
            <RefreshCw size={19} strokeWidth={2.1} />
            {groupSubstitutionsCount > 0 && (
              <span className="nav-badge mono-num">
                {groupSubstitutionsCount}
              </span>
            )}
          </span>
          <span>Замены</span>
        </button>
      </nav>
    </div>
  );
}
