import { describe, expect, it } from 'vitest';
import {
  computeDropletPosition,
  computeDropletStretch,
} from '../dropletNav';

describe('dropletNav', () => {
  // navLeft = 0, navWidth = 310, padding = 5 -> innerWidth = 300, slotWidth = 100
  const NAV_LEFT = 0;
  const NAV_WIDTH = 310;
  const PADDING = 5;

  it('centers exactly at 0%, 100%, 200% for each tab center', () => {
    expect(computeDropletPosition(55, NAV_LEFT, NAV_WIDTH, PADDING)).toEqual({
      percentX: 0,
      hoveredIndex: 0,
      hoveredTab: 'schedule',
    });
    expect(computeDropletPosition(155, NAV_LEFT, NAV_WIDTH, PADDING)).toEqual({
      percentX: 100,
      hoveredIndex: 1,
      hoveredTab: 'bells',
    });
    expect(computeDropletPosition(255, NAV_LEFT, NAV_WIDTH, PADDING)).toEqual({
      percentX: 200,
      hoveredIndex: 2,
      hoveredTab: 'substitutions',
    });
  });

  it('tracks intermediate drag positions smoothly between tabs', () => {
    const mid = computeDropletPosition(105, NAV_LEFT, NAV_WIDTH, PADDING);
    expect(mid.percentX).toBe(50);
    expect(mid.hoveredIndex).toBe(1);
    expect(mid.hoveredTab).toBe('bells');
  });

  it('applies damped rubber-banding beyond left and right bounds', () => {
    const farLeft = computeDropletPosition(-200, NAV_LEFT, NAV_WIDTH, PADDING);
    expect(farLeft.percentX).toBe(-12);
    expect(farLeft.hoveredIndex).toBe(0);
    expect(farLeft.hoveredTab).toBe('schedule');

    const slightLeft = computeDropletPosition(35, NAV_LEFT, NAV_WIDTH, PADDING);
    // relX = 30 -> rawOffset = -20 -> clamped = -4.4 (-4.4%)
    expect(slightLeft.percentX).toBeCloseTo(-4.4, 2);
    expect(slightLeft.hoveredTab).toBe('schedule');

    const farRight = computeDropletPosition(600, NAV_LEFT, NAV_WIDTH, PADDING);
    expect(farRight.percentX).toBe(212);
    expect(farRight.hoveredIndex).toBe(2);
    expect(farRight.hoveredTab).toBe('substitutions');
  });

  it('computes liquid swell and velocity stretch cleanly', () => {
    expect(computeDropletStretch(0)).toEqual({
      scaleX: 1.07,
      scaleY: 1.13,
    });
    expect(computeDropletStretch(10)).toEqual({
      scaleX: 1.125,
      scaleY: 1.105,
    });
    expect(computeDropletStretch(-50)).toEqual({
      scaleX: 1.18,
      scaleY: 1.03,
    });
  });
});
