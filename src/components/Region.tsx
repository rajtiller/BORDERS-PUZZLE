import type { BoardView, Region as RegionType, Token } from "../types";
import { calculateRegionSum, isRegionComplete } from "../utils/gameHelpers";

interface RegionProps {
  region: RegionType;
  tokens: Token[];
  boardView: BoardView;
  isHighlighted: boolean;
}

export function RegionLabel({ region, tokens, boardView }: Omit<RegionProps, "isHighlighted">) {
  const currentSum = calculateRegionSum(tokens, region);
  const isComplete = isRegionComplete(tokens, region);
  const tooHigh = currentSum > region.target;

  const left = ((region.x - boardView.x) / boardView.width) * 100;
  const top = ((region.y - boardView.y) / boardView.height) * 100;

  return (
    <span
      className="region-label"
      style={{ left: `${left}%`, top: `${top}%` }}
    >
      <span
        className={
          isComplete
            ? "sum-complete"
            : tooHigh
              ? "sum-over"
              : "sum-pending"
        }
      >
        {currentSum}
      </span>
      <span className="sum-slash">/</span>
      <span className="sum-target">{region.target}</span>
    </span>
  );
}

export function Region({
  region,
  tokens,
  boardView,
  isHighlighted,
}: RegionProps) {
  const isComplete = isRegionComplete(tokens, region);

  const left = ((region.x - region.radius - boardView.x) / boardView.width) * 100;
  const top = ((region.y - region.radius - boardView.y) / boardView.height) * 100;
  const width = ((region.radius * 2) / boardView.width) * 100;
  const height = ((region.radius * 2) / boardView.height) * 100;

  return (
    <div
      className={`region-circle${isHighlighted ? " is-highlighted" : ""}${isComplete ? " is-complete" : ""}`}
      data-region-id={region.id}
      style={{
        left: `${left}%`,
        top: `${top}%`,
        width: `${width}%`,
        height: `${height}%`,
        borderColor: region.color,
        backgroundColor: isHighlighted ? `${region.color}30` : `${region.color}16`,
      }}
    />
  );
}
