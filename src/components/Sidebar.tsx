import type { Region, Token } from "../types";
import { calculateRegionSum, isRegionComplete } from "../utils/gameHelpers";

interface SidebarProps {
  regions: Region[];
  tokens: Token[];
  activeRegionIds: Set<string>;
  selectedToken: Token | null;
  onReset: () => void;
  onReturnSelected: () => void;
  onSelectRegion: (region: Region) => void;
  allComplete: boolean;
}

export function Sidebar({
  regions,
  tokens,
  activeRegionIds,
  selectedToken,
  onReset,
  onReturnSelected,
  onSelectRegion,
  allComplete,
}: SidebarProps) {
  const canPlaceInRegion = Boolean(selectedToken);

  return (
    <aside className="sidebar" aria-label="Circle sums and controls">
      <h2 className="sidebar-title">Regions</h2>
      <div className="region-list">
        {regions.map((region) => {
          const sum = calculateRegionSum(tokens, region);
          const complete = isRegionComplete(tokens, region);
          const tooHigh = sum > region.target;
          const highlighted = activeRegionIds.has(region.id);

          return (
            <button
              key={region.id}
              type="button"
              className={`region-item${complete ? " is-complete" : ""}${highlighted ? " is-highlighted" : ""}${canPlaceInRegion ? " is-clickable" : ""}`}
              style={{ borderColor: region.color }}
              disabled={!canPlaceInRegion}
              onClick={() => onSelectRegion(region)}
              aria-label={`Region ${region.id}: ${sum} of ${region.target}${complete ? ", complete" : tooHigh ? ", too high" : ""}${canPlaceInRegion ? `. Click to place ${selectedToken?.value} here.` : ""}`}
            >
              <span className="region-item-id">{region.id}</span>
              <span className="region-item-sum">
                <span
                  className={
                    complete
                      ? "sum-complete"
                      : tooHigh
                        ? "sum-over"
                        : "sum-pending"
                  }
                >
                  {sum}
                </span>
                <span className="sum-slash">/</span>
                <span className="sum-target">{region.target}</span>
              </span>
            </button>
          );
        })}
      </div>

      {allComplete && (
        <div className="solved-banner" role="status" aria-live="polite">
          Puzzle Complete! Every circle hits its target.
        </div>
      )}

      <div className="sidebar-actions">
        {selectedToken && selectedToken.placed !== false && (
          <button
            type="button"
            className="return-button"
            onClick={onReturnSelected}
          >
            Return {selectedToken.value}
          </button>
        )}
        <button type="button" className="reset-button" onClick={onReset}>
          Reset
        </button>
      </div>
    </aside>
  );
}
