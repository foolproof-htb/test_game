// クリックハンドラ・入力制御

import type { GameState } from '../game/state';
import { executePlace, executeAdvance, executeGainA, canExecuteAction } from '../game/actions';
import { drawToHandLimit } from '../game/deck';
import { applyEngineIncome } from '../game/engine';
import { exportGameState, importGameState } from '../persist/io';

let selectedCardId: string | null = null;
let selectedTargetPlayerId: number | null = null;

// イベントリスナーの設定
export function setupEventListeners(gameState: GameState, updateCallback: () => void): void {
  // カード選択
  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;

    if (target.classList.contains('card')) {
      const cardId = target.dataset.cardId;
      if (cardId) {
        selectCard(cardId);
      }
    }

    // 対象プレイヤー選択
    if (target.classList.contains('target-player')) {
      const playerId = parseInt(target.dataset.playerId || '-1');
      if (playerId >= 0) {
        selectTargetPlayer(playerId);
      }
    }
  });

  // アクションボタン
  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;

    if (target.id === 'action-place') {
      showPlaceUI();
    }

    if (target.id === 'action-advance') {
      executePlayerAction(gameState, { type: 'advance' }, updateCallback);
    }

    if (target.id === 'action-gain-a') {
      executePlayerAction(gameState, { type: 'gainA' }, updateCallback);
    }

    if (target.id === 'execute-place') {
      if (selectedCardId && selectedTargetPlayerId !== null) {
        executePlayerAction(gameState, {
          type: 'place',
          cardId: selectedCardId,
          targetPlayerId: selectedTargetPlayerId
        }, updateCallback);
      }
    }

    if (target.id === 'cancel-place') {
      hidePlaceUI();
    }
  });

  // Import/Export
  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;

    if (target.id === 'export-btn') {
      exportGameState(gameState);
    }

    if (target.id === 'import-btn') {
      const fileInput = document.getElementById('import-file') as HTMLInputElement;
      fileInput?.click();
    }
  });

  document.addEventListener('change', async (e) => {
    const target = e.target as HTMLInputElement;

    if (target.id === 'import-file' && target.files?.[0]) {
      try {
        const importedState = await importGameState(target.files[0]);
        Object.assign(gameState, importedState);
        gameState.log.push('ゲーム状態を読み込みました');
        updateCallback();
      } catch (error) {
        alert(`インポートに失敗しました: ${error instanceof Error ? error.message : '不明なエラー'}`);
      }
      target.value = ''; // ファイル選択をリセット
    }
  });
}

// カード選択
function selectCard(cardId: string): void {
  selectedCardId = cardId;

  // 選択状態の表示更新
  document.querySelectorAll('.card').forEach(card => {
    card.classList.remove('selected');
  });

  const selectedCard = document.querySelector(`[data-card-id="${cardId}"]`);
  selectedCard?.classList.add('selected');

  // 選択中カード表示更新
  const selectedCardDisplay = document.getElementById('selected-card');
  if (selectedCardDisplay && selectedCard) {
    const cardNameElement = selectedCard.querySelector('.card-name');
    const cardName = cardNameElement?.textContent || 'なし';
    selectedCardDisplay.textContent = cardName;
  }

  updatePlaceButton();
}

// 対象プレイヤー選択
function selectTargetPlayer(playerId: number): void {
  selectedTargetPlayerId = playerId;

  // 選択状態の表示更新
  document.querySelectorAll('.target-player').forEach(btn => {
    btn.classList.remove('selected');
  });

  const selectedBtn = document.querySelector(`[data-player-id="${playerId}"]`);
  selectedBtn?.classList.add('selected');

  updatePlaceButton();
}

// 配置ボタンの状態更新
function updatePlaceButton(): void {
  const executeBtn = document.getElementById('execute-place') as HTMLButtonElement;
  if (executeBtn) {
    executeBtn.disabled = !(selectedCardId && selectedTargetPlayerId !== null);
  }
}

// 配置UI表示
function showPlaceUI(): void {
  const placeUI = document.getElementById('place-ui');
  if (placeUI) {
    placeUI.style.display = 'block';
  }

  // 選択状態をリセット（カードは保持、対象プレイヤーのみリセット）
  selectedTargetPlayerId = null;

  // 選択中カード表示を更新
  const selectedCardDisplay = document.getElementById('selected-card');
  if (selectedCardDisplay) {
    selectedCardDisplay.textContent = 'カードを選択してください';
  }

  updatePlaceButton();
}

// 配置UI非表示
function hidePlaceUI(): void {
  const placeUI = document.getElementById('place-ui');
  if (placeUI) {
    placeUI.style.display = 'none';
  }

  // 選択状態をリセット
  selectedCardId = null;
  selectedTargetPlayerId = null;

  // カードの選択状態をクリア
  document.querySelectorAll('.card').forEach(card => {
    card.classList.remove('selected');
  });

  document.querySelectorAll('.target-player').forEach(btn => {
    btn.classList.remove('selected');
  });

  // 選択中カード表示をリセット
  const selectedCardDisplay = document.getElementById('selected-card');
  if (selectedCardDisplay) {
    selectedCardDisplay.textContent = 'なし';
  }
}

// プレイヤーアクションの実行
function executePlayerAction(
  gameState: GameState,
  action: any,
  updateCallback: () => void
): void {
  if (!canExecuteAction(gameState, action)) {
    return;
  }

  let success = false;

  switch (action.type) {
    case 'place':
      success = executePlace(gameState, action);
      if (success) {
        hidePlaceUI();
      }
      break;
    case 'advance':
      success = executeAdvance(gameState);
      break;
    case 'gainA':
      success = executeGainA(gameState);
      break;
  }

  if (success) {
    nextTurn(gameState);
    updateCallback();
  }
}

// 次のターンに進む
function nextTurn(gameState: GameState): void {
  // 次のプレイヤーに移行
  gameState.currentPlayer = (gameState.currentPlayer + 1) % gameState.players.length;

  // 全員が手番を終えたらラウンド終了
  if (gameState.currentPlayer === 0) {
    nextRound(gameState);
  }

  // 現在プレイヤーの手札を補充
  drawToHandLimit(gameState.players[gameState.currentPlayer], gameState.deck);
}

// 次のラウンドに進む
function nextRound(gameState: GameState): void {
  gameState.round++;

  if (gameState.round <= gameState.config.maxRounds) {
    // エンジン収入適用
    applyEngineIncome(gameState);
    gameState.log.push(`--- ラウンド ${gameState.round} 開始 ---`);
  } else {
    // ゲーム終了
    gameState.log.push('--- ゲーム終了 ---');
    calculateFinalScores(gameState);
  }
}

// 最終得点計算
function calculateFinalScores(gameState: GameState): void {
  for (const player of gameState.players) {
    const finalScore = player.score + player.B; // A=0点、B=1点
    gameState.log.push(
      `${player.name}: 得点${player.score} + 資源B${player.B} = 合計${finalScore}点`
    );
  }
}
