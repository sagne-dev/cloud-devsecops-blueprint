import { describe, expect, it } from 'vitest';
import {
  cameraPosition,
  chamberWidth,
  gateOffset,
  gateOpening,
  progressAt,
  rise,
  shipPosition,
  waterLevel,
} from '../src/lib/lock-flight.ts';

describe('lock flight', () => {
  it('keeps the gate shut until the water is level', () => {
    for (let progress = 0; progress < 0.5; progress += 0.01) {
      expect(gateOpening(0, progress)).toBe(0);
    }
    expect(waterLevel(0, 0.5)).toBeCloseTo(waterLevel(1, 0.5));
  });

  it('never moves the ship through a gate that is not fully open', () => {
    const start = shipPosition(0, 3).x;
    for (let progress = 0; progress < 1; progress += 0.01) {
      const moving = shipPosition(progress, 3).x > start;
      if (moving) expect(gateOpening(0, progress)).toBe(1);
    }
  });

  it('raises the ship by one step per gate, without jumps', () => {
    expect(shipPosition(2, 5)).toEqual({
      x: shipPosition(0, 5).x + 2 * chamberWidth,
      y: -2 * rise,
    });
    const before = shipPosition(1.9999, 5);
    const after = shipPosition(2.0001, 5);
    expect(Math.abs(after.x - before.x)).toBeLessThan(1);
    expect(Math.abs(after.y - before.y)).toBeLessThan(1);
  });

  it('holds the ship at the first gate that has never opened', () => {
    expect(shipPosition(9.7, 8)).toEqual(shipPosition(8, 8));
    expect(gateOffset(8, 8)).toBeCloseTo(0);
  });

  it('lets the camera go on to the last gate, and no further', () => {
    expect(cameraPosition(9.4, 10).x).toBeGreaterThan(shipPosition(9.4, 8).x);
    expect(cameraPosition(50, 10)).toEqual(cameraPosition(9.5, 10));
  });

  it('counts the steps that were read', () => {
    const steps = [
      { top: -500, height: 400 },
      { top: -100, height: 400 },
      { top: 300, height: 400 },
    ];
    expect(progressAt(100, steps)).toBe(1.5);
    expect(progressAt(-900, steps)).toBe(0);
    expect(progressAt(2000, steps)).toBe(3);
  });
});
