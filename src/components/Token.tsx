import type { CSSProperties } from "react";
import type { Token as TokenType } from "../types";

interface TokenProps {
  token: TokenType;
  isDragging: boolean;
  isSelected: boolean;
  isPlacedStyle?: boolean;
  style?: CSSProperties;
  onPointerDown: (e: React.PointerEvent<HTMLButtonElement>, tokenId: string) => void;
  onClick: (tokenId: string) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLButtonElement>, tokenId: string) => void;
}

export function Token({
  token,
  isDragging,
  isSelected,
  isPlacedStyle = false,
  style,
  onPointerDown,
  onClick,
  onKeyDown,
}: TokenProps) {
  const classes = [
    "token",
    isPlacedStyle ? "token-placed" : "token-tray",
    isDragging ? "is-dragging" : "",
    isSelected ? "is-selected" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type="button"
      className={classes}
      data-token-id={token.id}
      data-token-value={token.value}
      aria-label={
        token.placed === false
          ? `Number ${token.value}, in tray`
          : `Number ${token.value}, on board`
      }
      aria-pressed={isSelected}
      style={style}
      onPointerDown={(e) => onPointerDown(e, token.id)}
      onClick={() => onClick(token.id)}
      onKeyDown={(e) => onKeyDown(e, token.id)}
    >
      {token.value}
    </button>
  );
}
