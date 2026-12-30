import type { BoardView, Region, Token } from "../types";
import { areAllRegionsComplete, getRegionMask } from "./gameHelpers.ts";

export interface ExistingMaskInfo {
  mask: number;
  sampleX: number;
  sampleY: number;
  /** Minimum distance (in board units) from the sample point to any circle boundary. */
  margin: number;
}

export interface SolveOptions {
  /** Allow placing tokens outside all circles (mask 0). Defaults to false. */
  allowOutside?: boolean;
  /** Minimum boundary clearance in board units for a region to be considered usable. */
  minMargin?: number;
  /** Sampling step size in board units. Defaults to 2. */
  step?: number;
}

export interface PuzzleSolution {
  /** Assignment indexed by token value (1..9). */
  assignments: Array<{
    value: number;
    mask: number;
    x: number;
    y: number;
  }>;
  /** Real token objects placed at the sample coordinates. */
  tokens: Token[];
}

/**
 * Finds every distinct region-membership bitmask that actually exists inside
 * the constrained board area, along with the deepest interior point for each.
 */
export function discoverExistingMasks(
  regions: Region[],
  boardView: BoardView,
  edgeMargin = 20,
  step = 2
): ExistingMaskInfo[] {
  const best = new Map<number, ExistingMaskInfo>();

  const minX = boardView.x + edgeMargin;
  const maxX = boardView.x + boardView.width - edgeMargin;
  const minY = boardView.y + edgeMargin;
  const maxY = boardView.y + boardView.height - edgeMargin;

  for (let y = minY; y <= maxY; y += step) {
    for (let x = minX; x <= maxX; x += step) {
      const mask = getRegionMask(x, y, regions);
      let minDist = Infinity;
      for (let i = 0; i < regions.length; i++) {
        const r = regions[i];
        const d = Math.hypot(x - r.x, y - r.y);
        const clearance = (mask & (1 << i)) !== 0 ? r.radius - d : d - r.radius;
        if (clearance < minDist) minDist = clearance;
      }
      const prev = best.get(mask);
      if (!prev || minDist > prev.margin) {
        best.set(mask, { mask, sampleX: x, sampleY: y, margin: minDist });
      }
    }
  }

  return [...best.values()].sort((a, b) => a.mask - b.mask);
}

/**
 * Solves a puzzle by assigning each value in `values` once to an actually existing
 * region bitmask on the board so every region sums exactly to its target.
 */
export function solvePuzzle(
  regions: Region[],
  boardView: BoardView,
  values: readonly number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9],
  edgeMargin = 20,
  options: SolveOptions = {}
): PuzzleSolution | null {
  const { allowOutside = false, minMargin = 0, step = 2 } = options;

  const discovered = discoverExistingMasks(regions, boardView, edgeMargin, step);
  const usable = discovered.filter(
    (entry) => (allowOutside || entry.mask !== 0) && entry.margin >= minMargin
  );

  const maskLookup = new Map<number, ExistingMaskInfo>();
  for (const entry of usable) maskLookup.set(entry.mask, entry);
  const allowedMasks = usable.map((entry) => entry.mask);

  return solveWithMasks(regions, allowedMasks, maskLookup, values);
}

function solveWithMasks(
  regions: Region[],
  allowedMasks: number[],
  maskLookup: Map<number, ExistingMaskInfo>,
  values: readonly number[]
): PuzzleSolution | null {
  const n = regions.length;
  const sortedValues = [...values].sort((a, b) => b - a);
  const remaining = regions.map((r) => r.target);

  // Maximum possible sum achievable from sortedValues[idx..]
  const maxRemainingSum = new Array<number>(sortedValues.length + 1).fill(0);
  for (let i = sortedValues.length - 1; i >= 0; i--) {
    maxRemainingSum[i] = maxRemainingSum[i + 1] + sortedValues[i];
  }

  const chosenMask = new Array<number>(sortedValues.length).fill(0);

  function dfs(idx: number): boolean {
    if (idx === sortedValues.length) {
      for (let i = 0; i < n; i++) {
        if (remaining[i] !== 0) return false;
      }
      return true;
    }

    const maxSum = maxRemainingSum[idx];
    for (let i = 0; i < n; i++) {
      if (remaining[i] < 0 || remaining[i] > maxSum) return false;
    }

    const val = sortedValues[idx];
    for (const mask of allowedMasks) {
      let fits = true;
      for (let i = 0; i < n; i++) {
        if ((mask & (1 << i)) !== 0 && remaining[i] - val < 0) {
          fits = false;
          break;
        }
      }
      if (!fits) continue;

      for (let i = 0; i < n; i++) {
        if ((mask & (1 << i)) !== 0) remaining[i] -= val;
      }
      chosenMask[idx] = mask;

      if (dfs(idx + 1)) return true;

      for (let i = 0; i < n; i++) {
        if ((mask & (1 << i)) !== 0) remaining[i] += val;
      }
    }
    return false;
  }

  if (!dfs(0)) return null;

  const assignments = sortedValues
    .map((value, idx) => {
      const mask = chosenMask[idx];
      const info = maskLookup.get(mask);
      return {
        value,
        mask,
        x: info ? info.sampleX : 0,
        y: info ? info.sampleY : 0,
      };
    })
    .sort((a, b) => a.value - b.value);

  const tokens: Token[] = assignments.map((a) => ({
    id: `t${a.value}`,
    value: a.value,
    x: a.x,
    y: a.y,
    placed: true,
  }));

  if (!areAllRegionsComplete(tokens, regions)) {
    return null;
  }

  return { assignments, tokens };
}
