// ログ整形ユーティリティ

import type { GameState } from '../game/state';

// ログをHTMLフォーマットで出力
export function formatLog(gameState: GameState): string {
  return gameState.log
    .map((entry, index) => `<div class="log-entry">${index + 1}. ${entry}</div>`)
    .join('');
}

// 最新のログエントリを取得
export function getLatestLogEntry(gameState: GameState): string {
  return gameState.log[gameState.log.length - 1] || '';
}

// ログをクリア
export function clearLog(gameState: GameState): void {
  gameState.log = ['ゲームを再開しました'];
}
