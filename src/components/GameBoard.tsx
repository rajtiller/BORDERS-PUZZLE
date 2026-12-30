import type { BoardView, Region as RegionType, Token as TokenType } from "../types";
import type { ActiveDragState } from "../hooks/useDragAndDrop";
import { boardToPercent } from "../utils/gameHelpers";
import { Region, RegionLabel } from "./Region";
import { Token } from "./Token";

interface GameBoardProps {
  boardRef: React.RefObject<HTMLDivElement | null>;
  boardView: BoardView;
  tokens: TokenType[];
  displayTokens: TokenType[];
  regions: RegionType[];
  activeRegionIds: Set<string>;
  dragState: ActiveDragState | null;
  selectedTokenId: string | null;
  allComplete: boolean;
  onPointerDownToken: (e: React.PointerEvent<HTMLButtonElement>, tokenId: string) => void;
  onClickToken: (tokenId: string) => void;
  onKeyDownToken: (e: React.KeyboardEvent<HTMLButtonElement>, tokenId: string) => void;
  onBoardPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
  onBoardCenterPlace: () => void;
}

export function GameBoard({
  boardRef,
  boardView,
  tokens,
  displayTokens,
  regions,
  activeRegionIds,
  dragState,
  selectedTokenId,
  allComplete,
  onPointerDownToken,
  onClickToken,
  onKeyDownToken,
  onBoardPointerDown,
  onBoardCenterPlace,
}: GameBoardProps) {
  const placedTokens = tokens.filter((t) => t.placed !== false);
  const landingPos =
    dragState && dragState.boardPos
      ? boardToPercent(dragState.boardPos.x, dragState.boardPos.y, boardView)
      : null;

  return (
    <div
      ref={boardRef}
      className={`game-board${selectedTokenId ? " awaiting-placement" : ""}${allComplete ? " is-solved" : ""}`}
      style={{ aspectRatio: `${boardView.width} / ${boardView.height}` }}
      role="application"
      aria-label="Puzzle board with overlapping target circles"
      onPointerDown={onBoardPointerDown}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && selectedTokenId && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onBoardCenterPlace();
        }
      }}
      tabIndex={selectedTokenId ? 0 : -1}
    >
      {regions.map((region) => (
        <Region
          key={region.id}
          region={region}
          tokens={displayTokens}
          boardView={boardView}
          isHighlighted={activeRegionIds.has(region.id)}
        />
      ))}

      {regions.map((region) => (
        <RegionLabel
          key={`label-${region.id}`}
          region={region}
          tokens={displayTokens}
          boardView={boardView}
        />
      ))}

      {landingPos && (
        <div
          className="landing-reticle"
          aria-hidden="true"
          style={{ left: landingPos.left, top: landingPos.top }}
        />
      )}

      {placedTokens.map((token) => {
        const isBeingDragged = dragState?.tokenId === token.id;
        const pos = boardToPercent(token.x, token.y, boardView);
        return (
          <Token
            key={token.id}
            token={token}
            isDragging={isBeingDragged}
            isSelected={selectedTokenId === token.id}
            isPlacedStyle
            style={{
              left: pos.left,
              top: pos.top,
              opacity: isBeingDragged ? 0 : 1,
            }}
            onPointerDown={onPointerDownToken}
            onClick={onClickToken}
            onKeyDown={onKeyDownToken}
          />
        );
      })}
    </div>
  );
}
