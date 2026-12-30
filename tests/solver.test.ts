import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  BOARD_EDGE_MARGIN,
  BOARD_VIEW,
  REGIONS,
  TOKEN_VALUES,
} from "../src/constants/puzzle.ts";
import {
  areAllRegionsComplete,
  calculateRegionSum,
  getRegionMask,
} from "../src/utils/gameHelpers.ts";
import { discoverExistingMasks, solvePuzzle } from "../src/utils/solver.ts";

describe("solver", () => {
  it("discovers only real existing board regions inside the constrained play area", () => {
    const masks = discoverExistingMasks(REGIONS, BOARD_VIEW, BOARD_EDGE_MARGIN, 2);
    const nonZero = masks.filter((m) => m.mask !== 0);

    // Every reported sample point actually produces its claimed bitmask
    for (const entry of masks) {
      assert.equal(getRegionMask(entry.sampleX, entry.sampleY, REGIONS), entry.mask);
      assert.ok(entry.sampleX >= BOARD_VIEW.x + BOARD_EDGE_MARGIN);
      assert.ok(entry.sampleX <= BOARD_VIEW.x + BOARD_VIEW.width - BOARD_EDGE_MARGIN);
      assert.ok(entry.sampleY >= BOARD_VIEW.y + BOARD_EDGE_MARGIN);
      assert.ok(entry.sampleY <= BOARD_VIEW.y + BOARD_VIEW.height - BOARD_EDGE_MARGIN);
    }

    // Non-overlapping pair A & F (bits 0 and 5) must NOT exist anywhere on the board
    const impossibleAF = (1 << 0) | (1 << 5);
    assert.equal(
      nonZero.some((m) => (m.mask & impossibleAF) === impossibleAF),
      false
    );
  });

  it("solves the current puzzle with 1-9 used once each in real regions with comfortable clearance", () => {
    const solution = solvePuzzle(
      REGIONS,
      BOARD_VIEW,
      TOKEN_VALUES,
      BOARD_EDGE_MARGIN,
      { allowOutside: false, minMargin: 10, step: 2 }
    );

    assert.ok(solution, "Expected the puzzle to have a valid solution");
    assert.equal(solution.tokens.length, 9);

    // Each number 1..9 appears exactly once
    const usedValues = solution.tokens.map((t) => t.value).sort((a, b) => a - b);
    assert.deepEqual(usedValues, [1, 2, 3, 4, 5, 6, 7, 8, 9]);

    // Every token lands inside at least one real circle and satisfies every target
    for (const token of solution.tokens) {
      assert.notEqual(getRegionMask(token.x, token.y, REGIONS), 0);
    }
    for (const region of REGIONS) {
      assert.equal(calculateRegionSum(solution.tokens, region), region.target);
    }
    assert.equal(areAllRegionsComplete(solution.tokens, REGIONS), true);
  });

  it("returns null for an impossible target", () => {
    const impossible = REGIONS.map((r, i) =>
      i === 0 ? { ...r, target: 999 } : r
    );
    const solution = solvePuzzle(
      impossible,
      BOARD_VIEW,
      TOKEN_VALUES,
      BOARD_EDGE_MARGIN,
      { allowOutside: true, step: 4 }
    );
    assert.equal(solution, null);
  });
});
