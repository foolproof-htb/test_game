// ラウンド開始時のエンジン処理

import type { GameState } from './state';

// 各ラウンド開始時にエンジンマスの効果を適用
export function applyEngineIncome(gameState: GameState): void {
  for (const player of gameState.players) {
    // 各プレイヤーの全ルートを確認し、エンジンマスの数をカウント
    const engineTileCount = countEngineTiles(player.id, gameState);

    if (engineTileCount > 0) {
      player.B += engineTileCount;
      gameState.log.push(
        `${player.name}: エンジンマス×${engineTileCount}により資源B+${engineTileCount}`
      );
    }
  }
}

// 指定プレイヤーが所有するエンジンマスの総数をカウント
function countEngineTiles(playerId: number, gameState: GameState): number {
  let count = 0;

  // 全プレイヤーのルートを確認
  for (const player of gameState.players) {
    for (const tile of player.route) {
      if (tile.type === 'engine' && tile.owner === playerId) {
        count++;
      }
    }
  }

  return count;
}
