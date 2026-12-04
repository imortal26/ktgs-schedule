import { Clock, Coffee, Utensils } from 'lucide-react';
import { useState } from 'react';
import { SHORTENED_BELLS } from '../config/bells';
import { COLLEGE_CONFIG } from '../config/college';
import type { Group, ResolvedBellSchedule } from '../types/schedule';
import { formatLunchSummary } from '../utils/bellUtils';
import { formatCountdown, parseTimeToMinutes } from '../utils/timeUtils';

interface BellsViewProps {
  nowMinutes: number;
  collegeTimeStr: string;
  weekday: number;
  selectedGroup: Group | null;
  bellSchedule: ResolvedBellSchedule;
}

export function BellsView({
  nowMinutes,
  collegeTimeStr,
  weekday,
  selectedGroup,
  bellSchedule,
}: BellsViewProps) {
  const [preset, setPreset] = useState<'today' | 'group' | 'short'>('group');
  const effectivePreset =
    preset === 'today' && !bellSchedule.hasTodayVariant ? 'group' : preset;

  const bells =
    effectivePreset === 'short'
      ? SHORTENED_BELLS
      : effectivePreset === 'today'
        ? bellSchedule.todaySlots
        : bellSchedule.slots;

  const isStudyDay = weekday >= 1 && weekday <= 6;

  const subtitle =
    effectivePreset === 'short'
      ? `Сокращённый день (60 мин) • ${COLLEGE_CONFIG.shortName}`
      : effectivePreset === 'today'
        ? `Гр. ${selectedGroup?.name ?? ''} • график на сегодня`
        : bellSchedule.source === 'group-live' && selectedGroup
          ? `Гр. ${selectedGroup.name} • по расписанию ЭИОС`
          : bellSchedule.source === 'group-cache' && selectedGroup
            ? `Гр. ${selectedGroup.name} • из кэша ЭИОС`
            : `${selectedGroup ? `Гр. ${selectedGroup.name} • ` : ''}базовый шаблон ${COLLEGE_CONFIG.shortName}`;

  const durations = bells.map(
    (slot) =>
      slot.durationMinutes ??
      parseTimeToMinutes(slot.endTime) - parseTimeToMinutes(slot.startTime),
  );
  const minD = durations.length > 0 ? Math.min(...durations) : 90;
  const maxD = durations.length > 0 ? Math.max(...durations) : 90;

  const durationText =
    effectivePreset === 'short'
      ? `Сокращённый график для предпраздничных дней: пары по ${minD} мин.`
      : minD === maxD
        ? `Пара длится ${minD} мин.${
            bellSchedule.source === 'default'
              ? ' При подключении к ЭИОС график автоматически подстроится под группу.'
              : ''
          }`
        : `Длительность пар: ${minD}–${maxD} мин.${
            bellSchedule.source === 'default'
              ? ' При подключении к ЭИОС график автоматически подстроится под группу.'
              : ''
          }`;

  const lunchText =
    formatLunchSummary(bells) ??
    'Перемены рассчитаны автоматически по интервалам между парами группы.';

  return (
    <section
      className="desktop-layout-grid"
      aria-label="Расписание звонков колледжа"
    >
      <aside className="layout-rail">
        <div className="view-header-card">
          <div>
            <h2 className="view-title">Расписание звонков</h2>
            <p className="view-subtitle">{subtitle}</p>
          </div>
          <div
            className="clock-pill mono-num"
            aria-label="Текущее время в Санкт-Петербурге"
          >
            {collegeTimeStr}
          </div>
        </div>

        <div
          className={`segmented-control ${
            bellSchedule.hasTodayVariant ? 'segmented-control--three' : ''
          }`}
          role="tablist"
          aria-label="Режим звонков"
        >
          {bellSchedule.hasTodayVariant && (
            <button
              id="btn-bells-today"
              type="button"
              role="tab"
              aria-selected={effectivePreset === 'today'}
              className={`segment-btn ${
                effectivePreset === 'today' ? 'segment-btn--active' : ''
              }`}
              onClick={() => setPreset('today')}
            >
              Сегодня
            </button>
          )}
          <button
            id="btn-bells-regular"
            type="button"
            role="tab"
            aria-selected={effectivePreset === 'group'}
            className={`segment-btn ${
              effectivePreset === 'group' ? 'segment-btn--active' : ''
            }`}
            onClick={() => setPreset('group')}
          >
            {selectedGroup ? `Гр. ${selectedGroup.name}` : 'Обычные'}
          </button>
          <button
            id="btn-bells-short"
            type="button"
            role="tab"
            aria-selected={effectivePreset === 'short'}
            className={`segment-btn ${
              effectivePreset === 'short' ? 'segment-btn--active' : ''
            }`}
            onClick={() => setPreset('short')}
          >
            Сокращённые
          </button>
        </div>

        <div className="glass-info-card">
          <div className="glass-info-row">
            <Clock size={15} color="var(--accent-ink)" />
            <span>{durationText}</span>
          </div>
          <div className="glass-info-row">
            <Utensils size={15} color="var(--amber-ink)" />
            <span>{lunchText}</span>
          </div>
        </div>
      </aside>

      <div className="layout-stage">
        <div className="bells-list">
          {bells.map((slot, index) => {
            const startMin = parseTimeToMinutes(slot.startTime);
            const endMin = parseTimeToMinutes(slot.endTime);
            const durationMin = slot.durationMinutes ?? endMin - startMin;
            const isPairActive =
              isStudyDay && nowMinutes >= startMin && nowMinutes < endMin;
            const remainingPairMin = endMin - nowMinutes;

            const nextSlot = bells[index + 1];
            const nextStartMin = nextSlot
              ? parseTimeToMinutes(nextSlot.startTime)
              : -1;
            const isBreakActive =
              isStudyDay &&
              nextSlot &&
              nextSlot.pairNumber === slot.pairNumber + 1 &&
              nowMinutes >= endMin &&
              nowMinutes < nextStartMin;
            const remainingBreakMin = nextStartMin - nowMinutes;

            return (
              <div key={slot.pairNumber} style={{ display: 'contents' }}>
                <div
                  id={`bell-pair-${slot.pairNumber}`}
                  className={`bell-row ${isPairActive ? 'bell-row--active' : ''}`}
                >
                  <div className="bell-row-left">
                    <span className="bell-num mono-num">{slot.pairNumber}</span>
                    <div>
                      <p className="bell-label">{slot.pairNumber}-я пара</p>
                      {isPairActive ? (
                        <p className="bell-status-note">
                          Идёт сейчас • осталось {formatCountdown(remainingPairMin)}
                        </p>
                      ) : (
                        <p className="bell-duration-note mono-num">
                          {durationMin} мин
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="bell-time mono-num">
                    {slot.startTime} – {slot.endTime}
                  </span>
                </div>

                {nextSlot &&
                  nextSlot.pairNumber === slot.pairNumber + 1 &&
                  slot.breakLabel &&
                  (slot.breakAfterMinutes ?? 0) > 0 && (
                    <div
                      className={`bell-break-row ${
                        slot.isLunchBreak ? 'bell-break-row--lunch' : ''
                      } ${isBreakActive ? 'bell-break-row--active' : ''}`}
                    >
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        {slot.isLunchBreak ? (
                          <Utensils size={13} />
                        ) : (
                          <Coffee size={13} />
                        )}
                        {slot.breakLabel}
                      </span>
                      <span className="mono-num">
                        {isBreakActive
                          ? `Ещё ${formatCountdown(remainingBreakMin)}`
                          : `${slot.endTime}–${nextSlot.startTime}`}
                      </span>
                    </div>
                  )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
