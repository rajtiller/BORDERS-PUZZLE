import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  BOARD_EDGE_MARGIN,
  BOARD_VIEW,
  REGIONS,
  createInitialTokens,
} from "../src/constants/puzzle.ts";
import {
  areAllRegionsComplete,
  boardToPercent,
  calculateRegionSum,
  clientToBoard,
  constrainToBoard,
  getRegionMask,
  getRegionsContainingPoint,
  isRegionComplete,
  isTokenInRegion,
} from "../src/utils/gameHelpers.ts";

describe("gameHelpers", () => {
  it("ignores unplaced tokens when checking membership and summing", () => {
    const tokens = createInitialTokens();
    for (const region of REGIONS) {
      assert.equal(calculateRegionSum(tokens, region), 0);
      assert.equal(isRegionComplete(tokens, region), false);
    }
    assert.equal(areAllRegionsComplete(tokens, REGIONS), false);
  });

  it("checks circle boundary inclusively and excludes outside points", () => {
    const regionA = REGIONS[0];
    const inside = { id: "t1", value: 4, x: regionA.x, y: regionA.y, placed: true };
    const onEdge = {
      id: "t2",
      value: 6,
      x: regionA.x + regionA.radius,
      y: regionA.y,
      placed: true,
    };
    const outside = {
      id: "t3",
      value: 9,
      x: regionA.x + regionA.radius + 1,
      y: regionA.y,
      placed: true,
    };

    assert.equal(isTokenInRegion(inside, regionA), true);
    assert.equal(isTokenInRegion(onEdge, regionA), true);
    assert.equal(isTokenInRegion(outside, regionA), false);
    assert.equal(calculateRegionSum([inside, onEdge, outside], regionA), 10);
  });

  it("counts a token in every overlapping circle it sits inside", () => {
    // Point clearly inside both A (500,300,r180) and B (650,250,r170)
    const token = { id: "t5", value: 5, x: 560, y: 215, placed: true };
    const inside = getRegionsContainingPoint(token.x, token.y, REGIONS).map(
      (r) => r.id
    );
    assert.deepEqual(inside, ["A", "B"]);
    assert.equal(getRegionMask(token.x, token.y, REGIONS), 0b000011);
    assert.equal(calculateRegionSum([token], REGIONS[0]), 5);
    assert.equal(calculateRegionSum([token], REGIONS[1]), 5);
    assert.equal(calculateRegionSum([token], REGIONS[2]), 0);
  });

  it("maps client coordinates to board coordinates and back consistently across resizes", () => {
    const phoneRect = { left: 8, top: 60, width: 344, height: 289 };
    const desktopRect = { left: 160, top: 80, width: 785, height: 660 };

    const logicalPoint = { x: 650, y: 250 };
    const pct = boardToPercent(logicalPoint.x, logicalPoint.y, BOARD_VIEW);
    const normX = Number.parseFloat(pct.left) / 100;
    const normY = Number.parseFloat(pct.top) / 100;

    const fromPhone = clientToBoard(
      phoneRect.left + normX * phoneRect.width,
      phoneRect.top + normY * phoneRect.height,
      phoneRect,
      BOARD_VIEW
    );
    const fromDesktop = clientToBoard(
      desktopRect.left + normX * desktopRect.width,
      desktopRect.top + normY * desktopRect.height,
      desktopRect,
      BOARD_VIEW
    );

    assert.ok(Math.abs(fromPhone.x - logicalPoint.x) < 1e-6);
    assert.ok(Math.abs(fromPhone.y - logicalPoint.y) < 1e-6);
    assert.ok(Math.abs(fromDesktop.x - logicalPoint.x) < 1e-6);
    assert.ok(Math.abs(fromDesktop.y - logicalPoint.y) < 1e-6);

    // Membership stays identical on both viewport sizes
    assert.equal(
      getRegionMask(fromPhone.x, fromPhone.y, REGIONS),
      getRegionMask(fromDesktop.x, fromDesktop.y, REGIONS)
    );
  });

  it("constrains coordinates cleanly inside the board margin", () => {
    const topLeft = constrainToBoard(-500, -500, BOARD_VIEW, BOARD_EDGE_MARGIN);
    assert.deepEqual(topLeft, {
      x: BOARD_VIEW.x + BOARD_EDGE_MARGIN,
      y: BOARD_VIEW.y + BOARD_EDGE_MARGIN,
    });

    const bottomRight = constrainToBoard(5000, 5000, BOARD_VIEW, BOARD_EDGE_MARGIN);
    assert.deepEqual(bottomRight, {
      x: BOARD_VIEW.x + BOARD_VIEW.width - BOARD_EDGE_MARGIN,
      y: BOARD_VIEW.y + BOARD_VIEW.height - BOARD_EDGE_MARGIN,
    });
  });

  it("detects when all regions match their exact targets", () => {
    const miniRegions = [
      { id: "A", x: 100, y: 100, radius: 50, target: 5, color: "#f00" },
      { id: "B", x: 140, y: 100, radius: 50, target: 8, color: "#00f" },
    ];
    const almostSolved = [
      { id: "t2", value: 2, x: 120, y: 100, placed: true }, // in A & B
      { id: "t3", value: 3, x: 75, y: 100, placed: true },  // only A
      { id: "t5", value: 5, x: 170, y: 100, placed: true }, // only B
    ];
    assert.equal(isRegionComplete(almostSolved, miniRegions[0]), true);
    assert.equal(isRegionComplete(almostSolved, miniRegions[1]), false);
    assert.equal(areAllRegionsComplete(almostSolved, miniRegions), false);

    const solved = [
      { id: "t2", value: 2, x: 120, y: 100, placed: true }, // in A & B
      { id: "t3", value: 3, x: 75, y: 100, placed: true },  // only A -> 5
      { id: "t6", value: 6, x: 170, y: 100, placed: true }, // only B -> 8
    ];
    assert.equal(areAllRegionsComplete(solved, miniRegions), true);
  });
});
