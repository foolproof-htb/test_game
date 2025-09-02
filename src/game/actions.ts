// ゲームアクション（配置・前進・資源獲得）のロジック

import type { GameState, Tile, PlayerId } from './state';
import { TILE_CONFIGS } from './state';
import { removeCardFromHand } from './deck';

export interface PlaceCardAction {
  type: 'place';
  cardId: string;
  targetPlayerId: PlayerId;
}

export interface AdvanceAction {
  type: 'advance';
}

export interface GainResourceAction {
  type: 'gainA';
}

export type Action = PlaceCardAction | AdvanceAction | GainResourceAction;

// カード配置アクション
export function executePlace(gameState: GameState, action: PlaceCardAction): boolean {
  const currentPlayer = gameState.players[gameState.currentPlayer];
  const targetPlayer = gameState.players[action.targetPlayerId];

  // 手札から指定されたカードを見つける
  const card = currentPlayer.hand.find(c => c.id === action.cardId);
  if (!card) {
    gameState.log.push(`${currentPlayer.name}: カード${action.cardId}が手札にありません`);
    return false;
  }

  // コスト確認
  if (currentPlayer.A < card.costA) {
    gameState.log.push(`${currentPlayer.name}: 資源Aが不足しています（必要: ${card.costA}, 所持: ${currentPlayer.A}）`);
    return false;
  }

  // コストを支払い、カードを手札から削除
  currentPlayer.A -= card.costA;
  const removedCard = removeCardFromHand(currentPlayer, action.cardId);
  if (!removedCard) return false;

  // 配置者を設定
  removedCard.owner = currentPlayer.id;

  // 対象プレイヤーのルート末尾に配置
  targetPlayer.route.push(removedCard);

  const tileName = TILE_CONFIGS[card.type].name;
  const targetName = targetPlayer.id === currentPlayer.id ? "自分" : targetPlayer.name;
  gameState.log.push(
    `${currentPlayer.name}: ${tileName}を${targetName}のルートに配置（コスト: A-${card.costA}）`
  );

  return true;
}

// 前進アクション
export function executeAdvance(gameState: GameState): boolean {
  const currentPlayer = gameState.players[gameState.currentPlayer];

  // 1歩前進
  currentPlayer.pos += 1;

  // そのマスにタイルがあるかチェック
  const tile = currentPlayer.route[currentPlayer.pos - 1]; // pos=1が最初のタイル

  if (tile) {
    // タイル効果を解決
    resolveTileEffect(gameState, currentPlayer, tile);
  }

  gameState.log.push(`${currentPlayer.name}: 前進してマス${currentPlayer.pos}に到達`);
  return true;
}

// 資源A獲得アクション
export function executeGainA(gameState: GameState): boolean {
  const currentPlayer = gameState.players[gameState.currentPlayer];

  currentPlayer.A += 2;
  gameState.log.push(`${currentPlayer.name}: 資源A+2を獲得`);

  return true;
}

// タイル効果の解決
function resolveTileEffect(gameState: GameState, player: any, tile: Tile): void {
  const tileName = TILE_CONFIGS[tile.type].name;

  switch (tile.type) {
    case 'resource':
      player.A += 2;
      gameState.log.push(`${player.name}: ${tileName}の効果で資源A+2`);
      break;

    case 'score':
      player.score += 2;
      gameState.log.push(`${player.name}: ${tileName}の効果で得点+2`);
      break;

    case 'trap':
      const lostA = Math.min(player.A, 2);
      player.A -= lostA;
      gameState.log.push(`${player.name}: ${tileName}の効果で資源A-${lostA}`);
      break;

    case 'convert':
      // A×3 → B×1 変換（任意実行、今回は自動で実行）
      if (player.A >= 3) {
        player.A -= 3;
        player.B += 1;
        gameState.log.push(`${player.name}: ${tileName}の効果で資源A3→B1に変換`);
      } else {
        gameState.log.push(`${player.name}: ${tileName}の効果（変換するA資源が不足）`);
      }
      break;

    case 'engine':
      // エンジンマスは通過時には何もしない（ラウンド開始時に効果適用）
      gameState.log.push(`${player.name}: ${tileName}を通過`);
      break;
  }
}

// アクションが実行可能かチェック
export function canExecuteAction(gameState: GameState, action: Action): boolean {
  const currentPlayer = gameState.players[gameState.currentPlayer];

  switch (action.type) {
    case 'place':
      const card = currentPlayer.hand.find(c => c.id === action.cardId);
      return card ? currentPlayer.A >= card.costA : false;

    case 'advance':
      return true; // 前進は常に可能

    case 'gainA':
      return true; // 資源獲得は常に可能
  }
}
