import type { Token as TokenType } from "../types";
import { Token } from "./Token";

interface NumberTrayProps {
  tokens: TokenType[];
  draggedTokenId: string | null;
  selectedTokenId: string | null;
  onPointerDownToken: (e: React.PointerEvent<HTMLButtonElement>, tokenId: string) => void;
  onClickToken: (tokenId: string) => void;
  onKeyDownToken: (e: React.KeyboardEvent<HTMLButtonElement>, tokenId: string) => void;
  onTrayTap: (e: React.MouseEvent<HTMLDivElement>) => void;
}

export function NumberTray({
  tokens,
  draggedTokenId,
  selectedTokenId,
  onPointerDownToken,
  onClickToken,
  onKeyDownToken,
  onTrayTap,
}: NumberTrayProps) {
  const selectedToken = selectedTokenId
    ? tokens.find((t) => t.id === selectedTokenId)
    : null;
  const canReturnSelected = Boolean(selectedToken && selectedToken.placed !== false);

  return (
    <section
      className={`number-tray${canReturnSelected ? " can-return" : ""}`}
      aria-label="Numbers tray"
      onClick={onTrayTap}
    >
      <div className="tray-grid">
        {tokens.map((token) => {
          const isInTray = token.placed === false;
          const isDragging = draggedTokenId === token.id;

          return (
            <div key={token.id} className="tray-slot">
              {isInTray ? (
                <Token
                  token={token}
                  isDragging={isDragging}
                  isSelected={selectedTokenId === token.id}
                  style={{ opacity: isDragging ? 0.25 : 1 }}
                  onPointerDown={onPointerDownToken}
                  onClick={onClickToken}
                  onKeyDown={onKeyDownToken}
                />
              ) : (
                <span className="tray-placeholder" aria-hidden="true">
                  {token.value}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
