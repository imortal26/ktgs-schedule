import { ExternalLink, MapPin, Megaphone, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { COLLEGE_CONFIG } from '../config/college';
import { normalizeGroupKey } from '../services/eiosParser';
import { openExternalUrl } from '../services/telegram';
import type { Announcement, Group, SubstitutionItem } from '../types/schedule';
import { formatRussianDateWithWeekday } from '../utils/timeUtils';

interface SubstitutionsViewProps {
  selectedGroup: Group | null;
  substitutions: SubstitutionItem[];
  announcements: Announcement[];
}

export function SubstitutionsView({
  selectedGroup,
  substitutions,
  announcements,
}: SubstitutionsViewProps) {
  const [scope, setScope] = useState<'group' | 'all'>(
    selectedGroup ? 'group' : 'all',
  );

  const selectedKey = selectedGroup ? normalizeGroupKey(selectedGroup.name) : '';
  const groupSubs = selectedGroup
    ? substitutions.filter((s) => normalizeGroupKey(s.groupName) === selectedKey)
    : [];

  const visibleSubs = scope === 'group' && selectedGroup ? groupSubs : substitutions;

  const groupedByDate = visibleSubs.reduce<Record<string, SubstitutionItem[]>>(
    (acc, item) => {
      if (!acc[item.date]) acc[item.date] = [];
      acc[item.date].push(item);
      return acc;
    },
    {},
  );
  const sortedDates = Object.keys(groupedByDate).sort();

  const announcementsBlock = announcements.length > 0 && (
    <div className="sub-date-group">
      <h3 className="sub-date-heading">Объявления учебной части</h3>
      {announcements.map((item) => (
        <article
          key={item.id}
          className={`announcement-card announcement-card--${item.severity}`}
        >
          <div
            className={`announcement-icon announcement-icon--${item.severity}`}
            aria-hidden="true"
          >
            <Megaphone size={16} />
          </div>
          <div className="announcement-content">
            <p className="announcement-title">{item.title}</p>
            <p className="announcement-body">{item.body}</p>
          </div>
        </article>
      ))}
    </div>
  );

  const officialButton = (
    <button
      id="btn-open-official-zameni"
      type="button"
      className="official-link-btn"
      onClick={() => openExternalUrl(COLLEGE_CONFIG.ktgsZameniUrl)}
    >
      <ExternalLink size={15} />
      Открыть замены на ktgs.ru
    </button>
  );

  return (
    <section
      className="desktop-layout-grid"
      aria-label="Замены и объявления колледжа"
    >
      <aside className="layout-rail">
        <div className="view-header-card">
          <div>
            <h2 className="view-title">Замены и объявления</h2>
            <p className="view-subtitle">
              Оперативные изменения с сайта ktgs.ru и ЭИОС
            </p>
          </div>
        </div>

        {selectedGroup && (
          <div className="segmented-control" role="tablist" aria-label="Фильтр замен">
            <button
              id="btn-subs-my-group"
              type="button"
              role="tab"
              aria-selected={scope === 'group'}
              className={`segment-btn ${
                scope === 'group' ? 'segment-btn--active' : ''
              }`}
              onClick={() => setScope('group')}
            >
              Группа {selectedGroup.name} ({groupSubs.length})
            </button>
            <button
              id="btn-subs-all"
              type="button"
              role="tab"
              aria-selected={scope === 'all'}
              className={`segment-btn ${
                scope === 'all' ? 'segment-btn--active' : ''
              }`}
              onClick={() => setScope('all')}
            >
              Весь колледж ({substitutions.length})
            </button>
          </div>
        )}

        {officialButton}
        {announcementsBlock}
      </aside>

      <div className="layout-stage">
        {sortedDates.length === 0 ? (
          <div className="empty-state-card">
            <div className="empty-state-icon" aria-hidden="true">
              <RefreshCw size={20} />
            </div>
            <p className="empty-state-title">
              {scope === 'group' && selectedGroup
                ? `Для группы ${selectedGroup.name} замен нет`
                : 'Актуальных замен не найдено'}
            </p>
            <p className="empty-state-desc">
              {scope === 'group' && selectedGroup
                ? 'Занятия проходят по основному расписанию. Вы можете переключиться на весь колледж или открыть страницу замен на сайте.'
                : 'Проверьте обновления позже или откройте официальный раздел замен на сайте колледжа.'}
            </p>
          </div>
        ) : (
          sortedDates.map((dateStr) => (
            <div key={dateStr} className="sub-date-group">
              <h3 className="sub-date-heading">
                {formatRussianDateWithWeekday(dateStr)}
              </h3>
              {groupedByDate[dateStr]
                .slice()
                .sort((a, b) => a.pairNumber - b.pairNumber)
                .map((sub) => (
                  <article key={sub.id} className="sub-card">
                    <div className="sub-card-top">
                      <div className="sub-card-badges">
                        <span className="sub-group-badge">Гр. {sub.groupName}</span>
                        <span className="sub-pair-badge mono-num">
                          {sub.pairNumber}-я пара
                        </span>
                      </div>
                      {sub.room && (
                        <span className="lesson-room">
                          <MapPin size={12} />
                          {sub.room}
                        </span>
                      )}
                    </div>

                    {sub.originalSubject && (
                      <p className="sub-old">{sub.originalSubject}</p>
                    )}
                    <p className="sub-new">{sub.newSubject}</p>
                  </article>
                ))}
            </div>
          ))
        )}
      </div>
    </section>
  );
}
