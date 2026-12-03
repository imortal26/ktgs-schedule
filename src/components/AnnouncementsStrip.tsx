import { AlertTriangle, Info, Megaphone, X } from 'lucide-react';
import { useState } from 'react';
import { normalizeGroupKey } from '../services/eiosParser';
import type { Announcement } from '../types/schedule';

interface AnnouncementsStripProps {
  announcements: Announcement[];
  activeGroupName?: string;
}

const DISMISSED_KEY = 'ktgs_dismissed_announcements_v1';

function loadDismissed(): string[] {
  try {
    const raw = window.localStorage.getItem(DISMISSED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

export function AnnouncementsStrip({
  announcements,
  activeGroupName,
}: AnnouncementsStripProps) {
  const [dismissedIds, setDismissedIds] = useState<string[]>(() =>
    loadDismissed(),
  );
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const severityWeight: Record<string, number> = {
    urgent: 3,
    warning: 2,
    info: 1,
  };

  const visible = announcements
    .filter((item) => {
      if (dismissedIds.includes(item.id)) return false;
      if (item.targetGroups && item.targetGroups.length > 0) {
        if (!activeGroupName) return false;
        const key = normalizeGroupKey(activeGroupName);
        const targeted = item.targetGroups.some(
          (g) => normalizeGroupKey(g) === key,
        );
        if (!targeted) return false;
      }
      return true;
    })
    .sort((a, b) => {
      const weightDiff =
        (severityWeight[b.severity] ?? 0) - (severityWeight[a.severity] ?? 0);
      if (weightDiff !== 0) return weightDiff;
      return Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));
    });

  if (visible.length === 0) return null;

  const dismiss = (id: string) => {
    const next = [...dismissedIds, id];
    setDismissedIds(next);
    try {
      window.localStorage.setItem(DISMISSED_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  return (
    <section
      className="announcements-list"
      aria-label="Важные объявления колледжа"
    >
      {visible.slice(0, 2).map((item) => {
        const isExpanded = expandedId === item.id;
        const isLong = item.body.length > 95;

        return (
          <article
            key={item.id}
            className={`announcement-card announcement-card--${item.severity}`}
          >
            <div
              className={`announcement-icon announcement-icon--${item.severity}`}
              aria-hidden="true"
            >
              {item.severity === 'urgent' ? (
                <Megaphone size={16} />
              ) : item.severity === 'warning' ? (
                <AlertTriangle size={16} />
              ) : (
                <Info size={16} />
              )}
            </div>

            <div className="announcement-content">
              <p className="announcement-title">{item.title}</p>
              <p className="announcement-body">
                {isLong && !isExpanded
                  ? `${item.body.slice(0, 92)}…`
                  : item.body}
              </p>
              {isLong && (
                <button
                  id={`btn-announcement-expand-${item.id}`}
                  type="button"
                  className="announcement-toggle"
                  onClick={() =>
                    setExpandedId(isExpanded ? null : item.id)
                  }
                >
                  {isExpanded ? 'Свернуть' : 'Подробнее'}
                </button>
              )}
            </div>

            <button
              id={`btn-announcement-dismiss-${item.id}`}
              type="button"
              className="announcement-dismiss"
              onClick={() => dismiss(item.id)}
              aria-label={`Скрыть объявление: ${item.title}`}
            >
              <X size={14} />
            </button>
          </article>
        );
      })}
    </section>
  );
}
