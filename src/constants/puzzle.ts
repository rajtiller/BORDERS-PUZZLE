import type { BoardView, Region, Token } from "../types";

/**
 * Overlapping target circles in logical board coordinates.
 * Checked by exhaustive solver: solvable with values 1-9 used once each
 * in real non-empty overlapping regions, so the original targets are unchanged.
 */
export const REGIONS: Region[] = [
  { id: "A", x: 500, y: 300, radius: 180, target: 20, color: "#ff3b30" },
  { id: "B", x: 650, y: 250, radius: 170, target: 15, color: "#5ac8fa" },
  { id: "C", x: 800, y: 350, radius: 175, target: 25, color: "#34c759" },
  { id: "D", x: 580, y: 450, radius: 160, target: 18, color: "#ff9500" },
  { id: "E", x: 720, y: 500, radius: 155, target: 12, color: "#af52de" },
  { id: "F", x: 900, y: 200, radius: 165, target: 22, color: "#ff2d92" },
];

/**
 * Logical viewport framing all circles (x: 320..1065, y: 35..655) with 20-unit padding
 * so no circle border is clipped on any screen size.
 */
export const BOARD_VIEW: BoardView = {
  x: 300,
  y: 15,
  width: 785,
  height: 660,
};

/** Margin kept between a placed token center and the outer edge of the board view. */
export const BOARD_EDGE_MARGIN = 20;

export const TOKEN_VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

export function createInitialTokens(): Token[] {
  const centerX = BOARD_VIEW.x + BOARD_VIEW.width / 2;
  const centerY = BOARD_VIEW.y + BOARD_VIEW.height / 2;
  return TOKEN_VALUES.map((value) => ({
    id: `t${value}`,
    value,
    x: centerX,
    y: centerY,
    placed: false,
  }));
}
