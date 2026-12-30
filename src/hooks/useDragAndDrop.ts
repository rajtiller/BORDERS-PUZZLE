import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import type { BoardView, Region, Token } from "../types";
import {
  KEYBOARD_STEP,
  KEYBOARD_STEP_LARGE,
  TOUCH_DRAG_OFFSET_Y,
  clientToBoard,
  constrainToBoard,
  isPointInRect,
} from "../utils/gameHelpers";

const DRAG_THRESHOLD_PX = 6;
const BOARD_DROP_PADDING_PX = 16;

export interface ActiveDragState {
  tokenId: string;
  pointerType: string;
  /** Visual center of the dragged token in viewport CSS pixels. */
  clientX: number;
  clientY: number;
  /** Actual finger/pointer contact point in viewport CSS pixels. */
  pointerX: number;
  pointerY: number;
  /** Constrained logical board coordinates when hovering over the board, else null. */
  boardPos: { x: number; y: number } | null;
}

interface DragSession {
  pointerId: number;
  pointerType: string;
  tokenId: string;
  startClientX: number;
  startClientY: number;
  grabOffsetX: number;
  grabOffsetY: number;
  isDragging: boolean;
  boardPos: { x: number; y: number } | null;
}

interface UseDragAndDropOptions {
  tokens: Token[];
  setTokens: React.Dispatch<React.SetStateAction<Token[]>>;
  regions: Region[];
  boardView: BoardView;
  edgeMargin: number;
  boardRef: React.RefObject<HTMLDivElement | null>;
}

export function useDragAndDrop({
  tokens,
  setTokens,
  regions,
  boardView,
  edgeMargin,
  boardRef,
}: UseDragAndDropOptions) {
  const [selectedTokenId, setSelectedTokenId] = useState<string | null>(null);
  const [dragState, setDragState] = useState<ActiveDragState | null>(null);
  const [announcement, setAnnouncement] = useState<string>("");
  const sessionRef = useRef<DragSession | null>(null);
  const suppressNextClickRef = useRef(false);
  const selectedTokenIdRef = useRef<string | null>(null);

  useEffect(() => {
    selectedTokenIdRef.current = selectedTokenId;
  }, [selectedTokenId]);

  const announce = useCallback((message: string) => {
    setAnnouncement(message);
  }, []);

  const placeTokenAtBoardPos = useCallback(
    (tokenId: string, x: number, y: number, clearSelection = false) => {
      const constrained = constrainToBoard(x, y, boardView, edgeMargin);
      setTokens((prev) =>
        prev.map((t) =>
          t.id === tokenId
            ? { ...t, x: constrained.x, y: constrained.y, placed: true }
            : t
        )
      );
      if (clearSelection) {
        setSelectedTokenId(null);
      }
      if (!clearSelection) {
        requestAnimationFrame(() => {
          const btn = document.querySelector<HTMLButtonElement>(
            `[data-token-id="${tokenId}"]`
          );
          btn?.focus();
        });
      }
      const token = tokens.find((t) => t.id === tokenId);
      if (token) {
        const inside = regions
          .filter((r) => Math.hypot(constrained.x - r.x, constrained.y - r.y) <= r.radius)
          .map((r) => r.id);
        announce(
          inside.length > 0
            ? `Placed ${token.value} in ${inside.join(", ")}.`
            : `Placed ${token.value} outside all circles.`
        );
      }
    },
    [boardView, edgeMargin, regions, setTokens, tokens, announce]
  );

  const returnTokenToTray = useCallback(
    (tokenId: string) => {
      setTokens((prev) =>
        prev.map((t) => (t.id === tokenId ? { ...t, placed: false } : t))
      );
      setSelectedTokenId((prev) => (prev === tokenId ? null : prev));
      const token = tokens.find((t) => t.id === tokenId);
      if (token) {
        announce(`Returned ${token.value} to the tray.`);
      }
    },
    [setTokens, tokens, announce]
  );

  const selectToken = useCallback(
    (tokenId: string | null) => {
      setSelectedTokenId(tokenId);
      if (tokenId === null) {
        announce("Selection cleared.");
        return;
      }
      const token = tokens.find((t) => t.id === tokenId);
      if (token) {
        announce(
          token.placed === false
            ? `Selected ${token.value}. Tap the board or press arrow keys to place it.`
            : `Selected ${token.value}. Drag, tap a spot, use arrow keys to move, or press Delete to return it to the tray.`
        );
      }
    },
    [tokens, announce]
  );

  const computeBoardPosFromVisualCenter = useCallback(
    (centerX: number, centerY: number): { x: number; y: number } | null => {
      const boardEl = boardRef.current;
      if (!boardEl) return null;
      const rect = boardEl.getBoundingClientRect();
      if (!isPointInRect(centerX, centerY, rect, BOARD_DROP_PADDING_PX)) {
        return null;
      }
      const raw = clientToBoard(centerX, centerY, rect, boardView);
      return constrainToBoard(raw.x, raw.y, boardView, edgeMargin);
    },
    [boardRef, boardView, edgeMargin]
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>, tokenId: string) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;

      const el = e.currentTarget;
      const rect = el.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // Synthetic pointer events may not have an active capture target.
      }

      sessionRef.current = {
        pointerId: e.pointerId,
        pointerType: e.pointerType,
        tokenId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        grabOffsetX: centerX - e.clientX,
        grabOffsetY: centerY - e.clientY,
        isDragging: false,
        boardPos: null,
      };
    },
    []
  );

  useEffect(() => {
    const handleMove = (e: PointerEvent) => {
      const session = sessionRef.current;
      if (!session || e.pointerId !== session.pointerId) return;

      const dx = e.clientX - session.startClientX;
      const dy = e.clientY - session.startClientY;

      if (!session.isDragging) {
        if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
        session.isDragging = true;
        suppressNextClickRef.current = true;
        setSelectedTokenId(null);
      }

      e.preventDefault();

      const visualX =
        session.pointerType === "touch"
          ? e.clientX
          : e.clientX + session.grabOffsetX;
      const visualY =
        session.pointerType === "touch"
          ? e.clientY - TOUCH_DRAG_OFFSET_Y
          : e.clientY + session.grabOffsetY;

      const boardPos = computeBoardPosFromVisualCenter(visualX, visualY);
      session.boardPos = boardPos;

      setDragState({
        tokenId: session.tokenId,
        pointerType: session.pointerType,
        clientX: visualX,
        clientY: visualY,
        pointerX: e.clientX,
        pointerY: e.clientY,
        boardPos,
      });
    };

    const handleUp = (e: PointerEvent) => {
      const session = sessionRef.current;
      if (!session || e.pointerId !== session.pointerId) return;

      sessionRef.current = null;
      setDragState(null);

      if (!session.isDragging) {
        suppressNextClickRef.current = true;
        const next =
          selectedTokenIdRef.current === session.tokenId
            ? null
            : session.tokenId;
        setSelectedTokenId(next);
        const token = tokens.find((t) => t.id === session.tokenId);
        if (token) {
          announce(
            next === null
              ? `Deselected ${token.value}.`
              : token.placed === false
                ? `Selected ${token.value}. Tap the board or press arrow keys to place it.`
                : `Selected ${token.value}. Tap a new spot, use arrow keys to move, or press Delete to return.`
          );
        }
        return;
      }

      if (session.boardPos) {
        placeTokenAtBoardPos(
          session.tokenId,
          session.boardPos.x,
          session.boardPos.y,
          true
        );
      } else {
        returnTokenToTray(session.tokenId);
      }
    };

    const handleCancel = (e: PointerEvent) => {
      const session = sessionRef.current;
      if (!session || e.pointerId !== session.pointerId) return;
      sessionRef.current = null;
      setDragState(null);
      announce("Drag cancelled.");
    };

    window.addEventListener("pointermove", handleMove, { passive: false });
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleCancel);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleCancel);
    };
  }, [computeBoardPosFromVisualCenter, placeTokenAtBoardPos, returnTokenToTray, tokens, announce]);

  const handleTokenClick = useCallback(
    (tokenId: string) => {
      // If pointerup already toggled selection for this interaction, skip the trailing click.
      if (suppressNextClickRef.current) {
        suppressNextClickRef.current = false;
        return;
      }
      selectToken(selectedTokenId === tokenId ? null : tokenId);
    },
    [selectToken, selectedTokenId]
  );

  const handleBoardPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!selectedTokenId) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      // Ignore taps originating on a token button itself.
      if ((e.target as HTMLElement).closest("[data-token-id]")) return;

      const boardEl = boardRef.current;
      if (!boardEl) return;
      const rect = boardEl.getBoundingClientRect();
      const raw = clientToBoard(e.clientX, e.clientY, rect, boardView);
      placeTokenAtBoardPos(selectedTokenId, raw.x, raw.y, true);
    },
    [selectedTokenId, boardRef, boardView, placeTokenAtBoardPos]
  );

  const handleTrayTap = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!selectedTokenId) return;
      if ((e.target as HTMLElement).closest("[data-token-id]")) return;
      const token = tokens.find((t) => t.id === selectedTokenId);
      if (token && token.placed !== false) {
        returnTokenToTray(selectedTokenId);
      }
    },
    [selectedTokenId, tokens, returnTokenToTray]
  );

  const handleRegionSelect = useCallback(
    (region: Region) => {
      if (!selectedTokenId) return;
      placeTokenAtBoardPos(selectedTokenId, region.x, region.y, false);
    },
    [selectedTokenId, placeTokenAtBoardPos]
  );

  const nudgeSelectedToken = useCallback(
    (tokenId: string, dx: number, dy: number) => {
      const token = tokens.find((t) => t.id === tokenId);
      if (!token) return;
      const baseX =
        token.placed === false ? boardView.x + boardView.width / 2 : token.x;
      const baseY =
        token.placed === false ? boardView.y + boardView.height / 2 : token.y;
      placeTokenAtBoardPos(tokenId, baseX + dx, baseY + dy, false);
      setSelectedTokenId(tokenId);
    },
    [tokens, boardView, placeTokenAtBoardPos]
  );

  const handleTokenKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLElement>, tokenId: string) => {
      const step = e.shiftKey ? KEYBOARD_STEP_LARGE : KEYBOARD_STEP;
      switch (e.key) {
        case "ArrowLeft":
          e.preventDefault();
          nudgeSelectedToken(tokenId, -step, 0);
          return;
        case "ArrowRight":
          e.preventDefault();
          nudgeSelectedToken(tokenId, step, 0);
          return;
        case "ArrowUp":
          e.preventDefault();
          nudgeSelectedToken(tokenId, 0, -step);
          return;
        case "ArrowDown":
          e.preventDefault();
          nudgeSelectedToken(tokenId, 0, step);
          return;
        case "Backspace":
        case "Delete":
          e.preventDefault();
          returnTokenToTray(tokenId);
          return;
        case "Escape":
          e.preventDefault();
          selectToken(null);
          return;
        default: {
          const regionMatch = regions.find(
            (r) => r.id.toLowerCase() === e.key.toLowerCase()
          );
          if (regionMatch) {
            e.preventDefault();
            setSelectedTokenId(tokenId);
            placeTokenAtBoardPos(tokenId, regionMatch.x, regionMatch.y, false);
          }
        }
      }
    },
    [nudgeSelectedToken, returnTokenToTray, selectToken, regions, placeTokenAtBoardPos]
  );

  const resetInteraction = useCallback(() => {
    sessionRef.current = null;
    setDragState(null);
    setSelectedTokenId(null);
    announce("Puzzle reset.");
  }, [announce]);

  /** Tokens reflecting live drag preview so circle/sidebar sums update while dragging. */
  const displayTokens = useMemo(() => {
    if (!dragState) return tokens;
    return tokens.map((t) => {
      if (t.id !== dragState.tokenId) return t;
      if (dragState.boardPos) {
        return {
          ...t,
          x: dragState.boardPos.x,
          y: dragState.boardPos.y,
          placed: true,
        };
      }
      return { ...t, placed: false };
    });
  }, [tokens, dragState]);

  /** IDs of regions currently containing the actively dragged or selected token. */
  const activeRegionIds = useMemo(() => {
    const activeToken = dragState
      ? displayTokens.find((t) => t.id === dragState.tokenId)
      : selectedTokenId
        ? tokens.find((t) => t.id === selectedTokenId)
        : null;

    if (!activeToken || activeToken.placed === false) {
      return new Set<string>();
    }
    return new Set(
      regions
        .filter(
          (r) => Math.hypot(activeToken.x - r.x, activeToken.y - r.y) <= r.radius
        )
        .map((r) => r.id)
    );
  }, [dragState, displayTokens, selectedTokenId, tokens, regions]);

  return {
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
  };
}
