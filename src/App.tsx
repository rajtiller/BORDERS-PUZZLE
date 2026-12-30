import { useEffect, useRef, useState } from "react";
import "./App.css";
import type { Token as TokenType } from "./types";
import {
  BOARD_EDGE_MARGIN,
  BOARD_VIEW,
  REGIONS,
  createInitialTokens,
} from "./constants/puzzle";
import { useDragAndDrop } from "./hooks/useDragAndDrop";
import { areAllRegionsComplete } from "./utils/gameHelpers";
import { GameBoard } from "./components/GameBoard";
import { NumberTray } from "./components/NumberTray";
import { Sidebar } from "./components/Sidebar";

function App() {
  const [tokens, setTokens] = useState<TokenType[]>(createInitialTokens);
  const boardRef = useRef<HTMLDivElement | null>(null);

  const {
    dragState,
    selectedTokenId,
    displayTokens,
    activeRegionIds,
    announcement,
    selectToken,
    handlePointerDown,
    handleTokenClick,
    handleTokenKeyDown,
    handleBoardPointerDown,
    handleTrayTap,
    handleRegionSelect,
    placeTokenAtBoardPos,
    returnTokenToTray,
    resetInteraction,
  } = useDragAndDrop({
    tokens,
    setTokens,
    regions: REGIONS,
    boardView: BOARD_VIEW,
    edgeMargin: BOARD_EDGE_MARGIN,
    boardRef,
  });

  const allComplete = areAllRegionsComplete(tokens, REGIONS);
  const selectedToken = selectedTokenId
    ? tokens.find((t) => t.id === selectedTokenId) ?? null
    : null;
  const draggedTokenObj = dragState
    ? tokens.find((t) => t.id === dragState.tokenId) ?? null
    : null;

  const handleReset = () => {
    setTokens(createInitialTokens());
    resetInteraction();
  };

  // Global keyboard shortcuts:
  // - 1-9 selects a number (and focuses it)
  // - When a number is selected: Arrows nudge, A-F jump to circle, Delete/Backspace returns to tray, Escape clears selection
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key >= "1" && e.key <= "9" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const tokenId = `t${e.key}`;
        selectToken(tokenId);
        requestAnimationFrame(() => {
          const btn = document.querySelector<HTMLButtonElement>(
            `[data-token-id="${tokenId}"]`
          );
          btn?.focus();
        });
        return;
      }

      if (e.key === "Escape") {
        selectToken(null);
        return;
      }

      if (!selectedTokenId) return;

      // Avoid double-handling when the event originated on a token button itself.
      if (target?.closest("[data-token-id]")) return;

      if (
        e.key === "ArrowLeft" ||
        e.key === "ArrowRight" ||
        e.key === "ArrowUp" ||
        e.key === "ArrowDown" ||
        e.key === "Backspace" ||
        e.key === "Delete" ||
        REGIONS.some((r) => r.id.toLowerCase() === e.key.toLowerCase())
      ) {
        handleTokenKeyDown(
          e as unknown as React.KeyboardEvent<HTMLButtonElement>,
          selectedTokenId
        );
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectToken, selectedTokenId, handleTokenKeyDown]);

  const handleBoardCenterPlace = () => {
    if (!selectedTokenId) return;
    placeTokenAtBoardPos(
      selectedTokenId,
      BOARD_VIEW.x + BOARD_VIEW.width / 2,
      BOARD_VIEW.y + BOARD_VIEW.height / 2,
      false
    );
  };

  return (
    <main className="app">
      <header className="app-header">
        <h1 className="app-title">Borders Puzzle</h1>
        <p className="how-to-play">
          Drag numbers 1–9 into the circles (or tap/use arrow keys) so each circle adds up to its target.
        </p>
      </header>

      <div className="play-layout">
        <div className="tray-column">
          <NumberTray
            tokens={tokens}
            draggedTokenId={dragState?.tokenId ?? null}
            selectedTokenId={selectedTokenId}
            onPointerDownToken={handlePointerDown}
            onClickToken={handleTokenClick}
            onKeyDownToken={handleTokenKeyDown}
            onTrayTap={handleTrayTap}
          />
        </div>

        <div className="board-column">
          <GameBoard
            boardRef={boardRef}
            boardView={BOARD_VIEW}
            tokens={tokens}
            displayTokens={displayTokens}
            regions={REGIONS}
            activeRegionIds={activeRegionIds}
            dragState={dragState}
            selectedTokenId={selectedTokenId}
            allComplete={allComplete}
            onPointerDownToken={handlePointerDown}
            onClickToken={handleTokenClick}
            onKeyDownToken={handleTokenKeyDown}
            onBoardPointerDown={handleBoardPointerDown}
            onBoardCenterPlace={handleBoardCenterPlace}
          />
        </div>

        <div className="sidebar-column">
          <Sidebar
            regions={REGIONS}
            tokens={displayTokens}
            activeRegionIds={activeRegionIds}
            selectedToken={selectedToken}
            onReset={handleReset}
            onReturnSelected={() => {
              if (selectedTokenId) returnTokenToTray(selectedTokenId);
            }}
            onSelectRegion={handleRegionSelect}
            allComplete={allComplete}
          />
        </div>
      </div>

      {/* Subtle screen-reader live region for keyboard/tap feedback */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {/* Floating drag ghost (rendered above all panels so dragging from tray never clips) */}
      {dragState && draggedTokenObj && (
        <>
          {dragState.pointerType === "touch" && (
            <>
              <div
                className="touch-tether"
                aria-hidden="true"
                style={{
                  left: dragState.pointerX,
                  top: dragState.clientY,
                  height: Math.max(0, dragState.pointerY - dragState.clientY),
                }}
              />
              <div
                className="touch-contact-dot"
                aria-hidden="true"
                style={{
                  left: dragState.pointerX,
                  top: dragState.pointerY,
                }}
              />
            </>
          )}
          <div
            className={`drag-ghost${dragState.boardPos ? " over-board" : " over-tray"}`}
            aria-hidden="true"
            style={{
              left: dragState.clientX,
              top: dragState.clientY,
            }}
          >
            {draggedTokenObj.value}
          </div>
        </>
      )}
    </main>
  );
}

export default App;
