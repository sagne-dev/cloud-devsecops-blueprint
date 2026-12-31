/**
 * Where everything stands in the drawing of the lock flight.
 *
 * `progress` counts gates: 2.5 means that the ship is halfway through the third one.
 * In each lock the water rises first, then the gate opens, then the ship moves on.
 */
export const chamberWidth = 560;
export const rise = 96;
export const depth = 88;
const shipOffset = 268;
const gateLift = 322;

const clamp = (value: number, low = 0, high = 1): number => Math.min(high, Math.max(low, value));
const smooth = (value: number): number => value * value * (3 - 2 * value);
const phase = (value: number, start: number, end: number): number =>
  smooth(clamp((value - start) / (end - start)));

/** How far the water in a chamber has risen, from 0 to 1. */
export const waterRise = (chamber: number, progress: number): number =>
  phase(progress - chamber, 0.12, 0.5);

/** How far a gate is raised, from 0 to 1. It closes again behind the ship. */
export const gateOpening = (gate: number, progress: number): number =>
  phase(progress - gate, 0.5, 0.64) * (1 - phase(progress - gate, 1.02, 1.2));

export const gateOffset = (gate: number, progress: number): number =>
  -gateLift * gateOpening(gate, progress);

/** Water level in a chamber. Smaller is higher, as in SVG. */
export const waterLevel = (chamber: number, progress: number): number =>
  -rise * (chamber + waterRise(chamber, progress));

/** The ship never passes the first gate that has not been opened in real life. */
export function shipPosition(progress: number, openGates: number): { x: number; y: number } {
  const reached = clamp(progress, 0, openGates);
  const chamber = Math.floor(reached);
  const travelled = phase(reached - chamber, 0.64, 1);
  return {
    x: (chamber + travelled) * chamberWidth + shipOffset,
    y: waterLevel(chamber, reached),
  };
}

/** The camera follows the ship, then moves on alone to show the gates that are still closed. */
export function cameraPosition(progress: number, gateCount: number): { x: number; y: number } {
  const reached = clamp(progress, 0, gateCount - 0.5);
  const chamber = Math.floor(reached);
  const along = chamber + phase(reached - chamber, 0.55, 1);
  return { x: along * chamberWidth + shipOffset, y: -rise * (along + 0.4) };
}

/** Turns the reading position into progress, given the top and height of each step. */
export function progressAt(
  line: number,
  steps: readonly { top: number; height: number }[],
): number {
  let progress = 0;
  for (const step of steps) progress += clamp((line - step.top) / step.height);
  return progress;
}
