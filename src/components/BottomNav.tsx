import { Bell, CalendarRange, RefreshCw } from 'lucide-react';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { hapticLight, hapticSelection } from '../services/telegram';
import type { AppTab } from '../types/schedule';
import {
  computeDropletPosition,
  computeDropletStretch,
  TAB_ORDER,
} from '../utils/dropletNav';

interface BottomNavProps {
  activeTab: AppTab;
  groupSubstitutionsCount: number;
  onChangeTab: (tab: AppTab) => void;
}

interface DragState {
  pointerId: number | null;
  startX: number;
  lastX: number;
  isDragging: boolean;
  hoveredTab: AppTab;
  rectLeft: number;
  rectWidth: number;
}

export function BottomNav({
  activeTab,
  groupSubstitutionsCount,
  onChangeTab,
}: BottomNavProps) {
  const navRef = useRef<HTMLElement | null>(null);
  const dropletRef = useRef<HTMLDivElement | null>(null);
  const suppressClickRef = useRef(false);
  const suppressTimerRef = useRef<number | null>(null);
  const dragStateRef = useRef<DragState>({
    pointerId: null,
    startX: 0,
    lastX: 0,
    isDragging: false,
    hoveredTab: activeTab,
    rectLeft: 0,
    rectWidth: 0,
  });

  const [isDragging, setIsDragging] = useState(false);
  const [dragHoverTab, setDragHoverTab] = useState<AppTab | null>(null);

  useEffect(() => {
    return () => {
      if (suppressTimerRef.current !== null) {
        window.clearTimeout(suppressTimerRef.current);
      }
    };
  }, []);

  const visualTab = isDragging && dragHoverTab ? dragHoverTab : activeTab;
  const activeIndex = Math.max(0, TAB_ORDER.indexOf(activeTab));

  const select = (tab: AppTab) => {
    if (suppressClickRef.current) return;
    if (tab !== activeTab) {
      hapticSelection();
      onChangeTab(tab);
    }
  };

  const handlePointerDown = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const navEl = navRef.current;
    if (!navEl) return;

    const rect = navEl.getBoundingClientRect();
    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      lastX: e.clientX,
      isDragging: false,
      hoveredTab: activeTab,
      rectLeft: rect.left,
      rectWidth: rect.width,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLElement>) => {
    const drag = dragStateRef.current;
    if (drag.pointerId !== e.pointerId) return;

    if (!drag.isDragging) {
      if (Math.abs(e.clientX - drag.startX) < 6) return;
      drag.isDragging = true;
      try {
        navRef.current?.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported
      }
      hapticLight();
      setIsDragging(true);
    }

    const pos = computeDropletPosition(
      e.clientX,
      drag.rectLeft,
      drag.rectWidth,
      5,
      TAB_ORDER.length,
    );
    const stretch = computeDropletStretch(e.clientX - drag.lastX);
    drag.lastX = e.clientX;

    if (dropletRef.current) {
      dropletRef.current.style.transform = `translate3d(${pos.percentX.toFixed(2)}%, 0, 0) scale(${stretch.scaleX}, ${stretch.scaleY})`;
    }

    if (pos.hoveredTab !== drag.hoveredTab) {
      drag.hoveredTab = pos.hoveredTab;
      hapticSelection();
      setDragHoverTab(pos.hoveredTab);
    }
  };

  const finishDrag = (e: PointerEvent<HTMLElement>, commit: boolean) => {
    const drag = dragStateRef.current;
    if (drag.pointerId !== e.pointerId) return;

    const wasDragging = drag.isDragging;
    const finalTab = drag.hoveredTab;
    drag.pointerId = null;
    drag.isDragging = false;

    try {
      if (navRef.current?.hasPointerCapture?.(e.pointerId)) {
        navRef.current.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release failures
    }

    if (wasDragging) {
      suppressClickRef.current = true;
      if (suppressTimerRef.current !== null) {
        window.clearTimeout(suppressTimerRef.current);
      }
      suppressTimerRef.current = window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 120);

      const targetTab = commit ? finalTab : activeTab;
      const targetIndex = Math.max(0, TAB_ORDER.indexOf(targetTab));

      if (dropletRef.current) {
        dropletRef.current.classList.remove('bottom-nav-droplet--dragging');
        void dropletRef.current.offsetWidth;
        dropletRef.current.style.transform = `translate3d(${targetIndex * 100}%, 0, 0) scale(1, 1)`;
      }

      setIsDragging(false);
      setDragHoverTab(null);

      if (commit && finalTab !== activeTab) {
        onChangeTab(finalTab);
      }
    }
  };

  return (
    <div className="mobile-dock-wrap">
      <div className="mobile-bottom-fade" aria-hidden="true" />
      <nav
        ref={navRef}
        className={`bottom-nav ${isDragging ? 'bottom-nav--dragging' : ''}`}
        aria-label="Основные разделы"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => finishDrag(e, true)}
        onPointerCancel={(e) => finishDrag(e, false)}
      >
        <div
          ref={dropletRef}
          className={`bottom-nav-droplet ${
            isDragging ? 'bottom-nav-droplet--dragging' : ''
          }`}
          style={{
            transform: `translate3d(${activeIndex * 100}%, 0, 0) scale(1, 1)`,
          }}
          aria-hidden="true"
        />

        <button
          id="tab-schedule"
          type="button"
          className={`nav-tab ${
            visualTab === 'schedule' ? 'nav-tab--active' : ''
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
          className={`nav-tab ${visualTab === 'bells' ? 'nav-tab--active' : ''}`}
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
            visualTab === 'substitutions' ? 'nav-tab--active' : ''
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
