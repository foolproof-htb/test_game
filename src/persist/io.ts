// JSON Import/Export機能

import type { GameState } from '../game/state';

// ゲーム状態をJSONとしてエクスポート
export function exportGameState(gameState: GameState): void {
  const jsonString = JSON.stringify(gameState, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = `engine-sugoroku-save-${Date.now()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// JSONファイルからゲーム状態をインポート
export function importGameState(file: File): Promise<GameState> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (event) => {
      try {
        const jsonString = event.target?.result as string;
        const gameState = JSON.parse(jsonString) as GameState;

        // 基本的なバリデーション
        if (!validateGameState(gameState)) {
          reject(new Error('不正なゲーム状態ファイルです'));
          return;
        }

        resolve(gameState);
      } catch (error) {
        reject(new Error('ファイルの読み込みに失敗しました'));
      }
    };

    reader.onerror = () => {
      reject(new Error('ファイルの読み込みに失敗しました'));
    };

    reader.readAsText(file);
  });
}

// ゲーム状態の基本的なバリデーション
function validateGameState(gameState: any): gameState is GameState {
  return (
    gameState &&
    typeof gameState.round === 'number' &&
    typeof gameState.currentPlayer === 'number' &&
    Array.isArray(gameState.players) &&
    Array.isArray(gameState.log) &&
    gameState.config &&
    typeof gameState.config.maxRounds === 'number' &&
    typeof gameState.config.players === 'number' &&
    typeof gameState.config.seed === 'number'
  );
}
