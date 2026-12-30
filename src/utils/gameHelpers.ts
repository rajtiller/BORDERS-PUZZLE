import type { BoardView, Region, Token } from "../types";

/** Vertical offset (CSS px) to lift a token above a finger during touch dragging. */
export const TOUCH_DRAG_OFFSET_Y = 58;

/** Keyboard movement step in logical board coordinates. */
export const KEYBOARD_STEP = 16;
export const KEYBOARD_STEP_LARGE = 48;

export function isTokenPlaced(token: Token): boolean {
  return token.placed !== false;
}

export function isTokenInRegion(token: Token, region: Region): boolean {
  if (!isTokenPlaced(token)) return false;
  const dx = token.x - region.x;
  const dy = token.y - region.y;
  return Math.hypot(dx, dy) <= region.radius;
}

export function getRegionsContainingPoint(
  x: number,
  y: number,
  regions: Region[]
): Region[] {
  return regions.filter((region) => Math.hypot(x - region.x, y - region.y) <= region.radius);
}

export function getRegionMask(x: number, y: number, regions: Region[]): number {
  let mask = 0;
  for (let i = 0; i < regions.length; i++) {
    const r = regions[i];
    if (Math.hypot(x - r.x, y - r.y) <= r.radius) {
      mask |= 1 << i;
    }
  }
  return mask;
}

export function calculateRegionSum(tokens: Token[], region: Region): number {
  return tokens
    .filter((token) => isTokenInRegion(token, region))
    .reduce((sum, token) => sum + token.value, 0);
}

export function isRegionComplete(tokens: Token[], region: Region): boolean {
  return calculateRegionSum(tokens, region) === region.target;
}

export function areAllRegionsComplete(
  tokens: Token[],
  regions: Region[]
): boolean {
  return regions.every((region) => isRegionComplete(tokens, region));
}

export function constrainToBoard(
  x: number,
  y: number,
  boardView: BoardView,
  margin: number
): { x: number; y: number } {
  const minX = boardView.x + margin;
  const maxX = boardView.x + boardView.width - margin;
  const minY = boardView.y + margin;
  const maxY = boardView.y + boardView.height - margin;

  return {
    x: Math.max(minX, Math.min(maxX, x)),
    y: Math.max(minY, Math.min(maxY, y)),
  };
}

export function clientToBoard(
  clientX: number,
  clientY: number,
  rect: Pick<DOMRect, "left" | "top" | "width" | "height">,
  boardView: BoardView
): { x: number; y: number } {
  const normX = rect.width > 0 ? (clientX - rect.left) / rect.width : 0.5;
  const normY = rect.height > 0 ? (clientY - rect.top) / rect.height : 0.5;
  return {
    x: boardView.x + normX * boardView.width,
    y: boardView.y + normY * boardView.height,
  };
}

export function boardToPercent(
  x: number,
  y: number,
  boardView: BoardView
): { left: string; top: string } {
  return {
    left: `${((x - boardView.x) / boardView.width) * 100}%`,
    top: `${((y - boardView.y) / boardView.height) * 100}%`,
  };
}

export function isPointInRect(
  clientX: number,
  clientY: number,
  rect: Pick<DOMRect, "left" | "right" | "top" | "bottom">,
  padding = 0
): boolean {
  return (
    clientX >= rect.left - padding &&
    clientX <= rect.right + padding &&
    clientY >= rect.top - padding &&
    clientY <= rect.bottom + padding
  );
}
