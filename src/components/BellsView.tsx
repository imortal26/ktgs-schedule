import { Clock, Coffee, Utensils } from 'lucide-react';
import { useState } from 'react';
import { KTGS_BELLS, SHORTENED_BELLS } from '../config/bells';
import { COLLEGE_CONFIG } from '../config/college';
import { formatCountdown, parseTimeToMinutes } from '../utils/timeUtils';

interface BellsViewProps {
  nowMinutes: number;
  collegeTimeStr: string;
  weekday: number;
}

export function BellsView({
  nowMinutes,
  collegeTimeStr,
  weekday,
}: BellsViewProps) {
  const [preset, setPreset] = useState<'regular' | 'short'>('regular');
  const bells = preset === 'regular' ? KTGS_BELLS : SHORTENED_BELLS;
  const isStudyDay = weekday >= 1 && weekday <= 6;

  return (
    <section
      className="desktop-layout-grid"
      aria-label="Расписание звонков колледжа"
    >
      <aside className="layout-rail">
        <div className="view-header-card">
          <div>
            <h2 className="view-title">Расписание звонков</h2>
            <p className="view-subtitle">
              {COLLEGE_CONFIG.shortName} • {COLLEGE_CONFIG.city}
            </p>
          </div>
          <div
            className="clock-pill mono-num"
            aria-label="Текущее время в Санкт-Петербурге"
          >
            {collegeTimeStr}
          </div>
        </div>

        <div className="segmented-control" role="tablist" aria-label="Режим звонков">
          <button
            id="btn-bells-regular"
            type="button"
            role="tab"
            aria-selected={preset === 'regular'}
            className={`segment-btn ${
              preset === 'regular' ? 'segment-btn--active' : ''
            }`}
            onClick={() => setPreset('regular')}
          >
            Обычные (90 мин)
          </button>
          <button
            id="btn-bells-short"
            type="button"
            role="tab"
            aria-selected={preset === 'short'}
            className={`segment-btn ${
              preset === 'short' ? 'segment-btn--active' : ''
            }`}
            onClick={() => setPreset('short')}
          >
            Сокращённые (60 мин)
          </button>
        </div>

        <div className="glass-info-card desktop-only">
          <div className="glass-info-row">
            <Clock size={15} color="var(--accent-ink)" />
            <span>
              {preset === 'regular'
                ? 'Стандартная пара длится 90 минут без перерыва внутри.'
                : 'Сокращённый график для предпраздничных дней: пары по 60 минут.'}
            </span>
          </div>
          <div className="glass-info-row">
            <Utensils size={15} color="var(--amber-ink)" />
            <span>
              {preset === 'regular'
                ? 'Обеденная перемена после 2-й пары — 40 минут (12:10–12:50).'
                : 'Сокращённый обед после 2-й пары — 20 минут (11:10–11:30).'}
            </span>
          </div>
        </div>
      </aside>

      <div className="layout-stage">
        <div className="bells-list">
          {bells.map((slot, index) => {
            const startMin = parseTimeToMinutes(slot.startTime);
            const endMin = parseTimeToMinutes(slot.endTime);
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
                      {isPairActive && (
                        <p className="bell-status-note">
                          Идёт сейчас • осталось {formatCountdown(remainingPairMin)}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="bell-time mono-num">
                    {slot.startTime} – {slot.endTime}
                  </span>
                </div>

                {nextSlot && slot.breakLabel && (
                  <div
                    className={`bell-break-row ${
                      slot.isLunchBreak ? 'bell-break-row--lunch' : ''
                    } ${isBreakActive ? 'bell-break-row--active' : ''}`}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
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
