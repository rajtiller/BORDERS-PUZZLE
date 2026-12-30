export type Token = {
  id: string;
  value: number;
  /** Logical board x coordinate (only meaningful when placed is true). */
  x: number;
  /** Logical board y coordinate (only meaningful when placed is true). */
  y: number;
  /** Whether the token is currently placed on the board (false = in the tray). */
  placed?: boolean;
};

export type Region = {
  id: string;
  x: number;
  y: number;
  radius: number;
  target: number;
  color: string;
};

export type BoardView = {
  x: number;
  y: number;
  width: number;
  height: number;
};
