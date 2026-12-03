import { Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { POPULAR_KTGS_GROUPS } from '../data/ktgsSnapshot';
import { normalizeGroupKey } from '../services/eiosParser';
import { hapticLight } from '../services/telegram';
import type { Group } from '../types/schedule';

interface GroupPickerSheetProps {
  mode: 'welcome' | 'sheet';
  isOpen: boolean;
  groups: Group[];
  selectedGroup: Group | null;
  recentGroupNames: string[];
  onSelectGroup: (group: Group) => void;
  onClose: () => void;
}

export function GroupPickerSheet({
  mode,
  isOpen,
  groups,
  selectedGroup,
  recentGroupNames,
  onSelectGroup,
  onClose,
}: GroupPickerSheetProps) {
  const [query, setQuery] = useState('');
  const [courseFilter, setCourseFilter] = useState<number | 'all'>('all');

  const availableCourses = useMemo(() => {
    const set = new Set<number>();
    for (const g of groups) {
      if (g.course >= 1 && g.course <= 6) set.add(g.course);
    }
    return Array.from(set).sort((a, b) => a - b);
  }, [groups]);

  const filteredGroups = useMemo(() => {
    const q = normalizeGroupKey(query);
    return groups.filter((g) => {
      if (courseFilter !== 'all' && g.course !== courseFilter) return false;
      if (!q) return true;
      return (
        normalizeGroupKey(g.name).includes(q) ||
        g.department.toLowerCase().includes(query.trim().toLowerCase())
      );
    });
  }, [groups, query, courseFilter]);

  const groupedByDepartment = useMemo(() => {
    const map = new Map<string, Group[]>();
    for (const g of filteredGroups) {
      const dep = g.department || 'Другие отделения';
      const arr = map.get(dep) ?? [];
      arr.push(g);
      map.set(dep, arr);
    }
    return Array.from(map.entries());
  }, [filteredGroups]);

  const quickGroups = useMemo(() => {
    const targetNames =
      recentGroupNames.length > 0 ? recentGroupNames : POPULAR_KTGS_GROUPS;
    return targetNames
      .map((name) =>
        groups.find((g) => normalizeGroupKey(g.name) === normalizeGroupKey(name)),
      )
      .filter((g): g is Group => Boolean(g));
  }, [groups, recentGroupNames]);

  const handlePick = (group: Group) => {
    hapticLight();
    setQuery('');
    onSelectGroup(group);
  };

  const pickerBody = (
    <>
      <div className="search-box">
        <Search size={16} color="var(--text-muted)" />
        <input
          id="input-group-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Номер группы, например 220д или 211..."
          aria-label="Поиск группы по номеру"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Очистить поиск"
          >
            <X size={15} />
          </button>
        )}
      </div>

      {!query && quickGroups.length > 0 && (
        <div>
          <p className="picker-section-label">
            {recentGroupNames.length > 0
              ? 'Недавние группы'
              : 'Быстрый выбор'}
          </p>
          <div className="chips-row">
            {quickGroups.map((g) => (
              <button
                key={`quick-${g.id}`}
                id={`btn-quick-group-${g.name}`}
                type="button"
                className={`filter-chip ${
                  selectedGroup?.id === g.id ? 'filter-chip--active' : ''
                }`}
                onClick={() => handlePick(g)}
              >
                {g.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {availableCourses.length > 1 && (
        <div className="chips-row" role="group" aria-label="Фильтр по курсу">
          <button
            id="btn-course-all"
            type="button"
            className={`filter-chip ${
              courseFilter === 'all' ? 'filter-chip--active' : ''
            }`}
            onClick={() => setCourseFilter('all')}
          >
            Все курсы
          </button>
          {availableCourses.map((course) => (
            <button
              key={course}
              id={`btn-course-${course}`}
              type="button"
              className={`filter-chip ${
                courseFilter === course ? 'filter-chip--active' : ''
              }`}
              onClick={() => setCourseFilter(course)}
            >
              {course} курс
            </button>
          ))}
        </div>
      )}

      {groupedByDepartment.length === 0 ? (
        <div className="empty-state-card">
          <p className="empty-state-title">Группа не найдена</p>
          <p className="empty-state-desc">
            Попробуйте убрать фильтр курса или проверьте номер группы.
          </p>
        </div>
      ) : (
        groupedByDepartment.map(([department, depGroups]) => (
          <div key={department}>
            <p className="picker-section-label">{department}</p>
            <div className="groups-grid">
              {depGroups.map((g) => (
                <button
                  key={g.id}
                  id={`btn-select-group-${g.name}`}
                  type="button"
                  className={`group-btn ${
                    selectedGroup?.id === g.id ? 'group-btn--selected' : ''
                  }`}
                  onClick={() => handlePick(g)}
                >
                  {g.name}
                </button>
              ))}
            </div>
          </div>
        ))
      )}
    </>
  );

  if (mode === 'welcome') {
    return (
      <section className="welcome-picker-card" aria-label="Выбор группы при первом запуске">
        <div>
          <h2 className="welcome-title">Выберите свою группу</h2>
          <p className="welcome-desc">
            Приложение запомнит группу для быстрого запуска в Telegram и сразу
            покажет пары, время до звонка и актуальные замены.
          </p>
        </div>
        {pickerBody}
      </section>
    );
  }

  if (!isOpen) return null;

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="group-sheet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sheet-panel">
        <div className="sheet-handle" aria-hidden="true" />
        <div className="sheet-header">
          <h2 id="group-sheet-title" className="sheet-title">
            Выбор учебной группы
          </h2>
          <button
            id="btn-close-group-sheet"
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Закрыть выбор группы"
          >
            <X size={16} />
          </button>
        </div>
        <div className="sheet-body">{pickerBody}</div>
      </div>
    </div>
  );
}
