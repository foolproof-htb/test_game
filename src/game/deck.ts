// デッキ生成・シャッフル・ドロー処理

import type { Tile, TileType, RNG, DeckState, PlayerState } from './state';
import { TILE_CONFIGS } from './state';

// デッキ生成（5種類のカードを適量ずつ）
export function createDeck(): Tile[] {
  const deck: Tile[] = [];

  // 各カードタイプごとに適量作成（10ラウンド×4人プレイに十分な枚数）
  const cardCounts = {
    resource: 20,
    score: 15,
    trap: 12,
    convert: 15,
    engine: 10,
  };

  for (const [type, count] of Object.entries(cardCounts)) {
    for (let i = 0; i < count; i++) {
      deck.push({
        id: `${type}_${i}`,
        type: type as TileType,
        costA: TILE_CONFIGS[type as TileType].costA,
        owner: -1, // 未配置時は-1
      });
    }
  }

  return deck;
}

// デッキをシャッフル（Fisher-Yates）
export function shuffleDeck(deck: Tile[], rng: RNG): Tile[] {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = rng.nextInt(i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// プレイヤーに手札上限まで配る
export function drawToHandLimit(player: PlayerState, deckState: DeckState): void {
  const handLimit = 3;
  while (player.hand.length < handLimit && deckState.drawPile.length > 0) {
    const card = deckState.drawPile.pop();
    if (card) {
      player.hand.push(card);
    }
  }
}

// デッキ状態を初期化
export function initializeDeck(rng: RNG): DeckState {
  const deck = createDeck();
  const shuffled = shuffleDeck(deck, rng);

  return {
    drawPile: shuffled,
    discardPile: [],
  };
}

// 手札からカードを削除
export function removeCardFromHand(player: PlayerState, cardId: string): Tile | null {
  const cardIndex = player.hand.findIndex(card => card.id === cardId);
  if (cardIndex === -1) return null;

  return player.hand.splice(cardIndex, 1)[0];
}
