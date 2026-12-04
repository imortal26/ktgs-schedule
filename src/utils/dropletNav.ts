import type { AppTab } from '../types/schedule';

export const TAB_ORDER: readonly AppTab[] = [
  'schedule',
  'bells',
  'substitutions',
] as const;

export interface DropletPosition {
  percentX: number;
  hoveredIndex: number;
  hoveredTab: AppTab;
}

export function computeDropletPosition(
  clientX: number,
  navLeft: number,
  navWidth: number,
  paddingPx: number,
  tabCount = TAB_ORDER.length,
): DropletPosition {
  const innerWidth = Math.max(1, navWidth - paddingPx * 2);
  const slotWidth = innerWidth / tabCount;
  const relX = clientX - navLeft - paddingPx;
  const rawOffsetPx = relX - slotWidth / 2;
  const maxOffsetPx = innerWidth - slotWidth;

  let clampedPx = rawOffsetPx;
  if (rawOffsetPx < 0) {
    clampedPx = Math.max(-slotWidth * 0.12, rawOffsetPx * 0.22);
  } else if (rawOffsetPx > maxOffsetPx) {
    clampedPx =
      maxOffsetPx +
      Math.min(slotWidth * 0.12, (rawOffsetPx - maxOffsetPx) * 0.22);
  }

  const percentX = (clampedPx / slotWidth) * 100;
  const hoveredIndex = Math.min(
    tabCount - 1,
    Math.max(0, Math.floor(relX / slotWidth)),
  );
  const hoveredTab = TAB_ORDER[hoveredIndex] ?? 'schedule';

  return {
    percentX,
    hoveredIndex,
    hoveredTab,
  };
}

export function computeDropletStretch(velocityPx: number): {
  scaleX: number;
  scaleY: number;
} {
  const absV = Math.abs(velocityPx);
  const scaleX = Math.min(1.18, 1.07 + absV * 0.0055);
  const scaleY = Math.max(1.03, 1.13 - absV * 0.0025);

  return {
    scaleX: Number(scaleX.toFixed(3)),
    scaleY: Number(scaleY.toFixed(3)),
  };
}
