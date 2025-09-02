// DOM生成・更新（状態→描画）

import type { GameState, PlayerState, Tile } from '../game/state';
import { TILE_CONFIGS } from '../game/state';
import { formatLog } from '../util/log';

// カード効果の説明を取得
function getTileEffectDescription(type: string): string {
  const effects = {
    resource: '通過時: A+2',
    score: '通過時: 得点+2',
    trap: '通過時: A-2',
    convert: '通過時: A3→B1',
    engine: 'ラウンド開始: B+1'
  };
  return effects[type as keyof typeof effects] || '';
}

// メインのUI更新
export function updateUI(gameState: GameState): void {
  updateHeader(gameState);
  updateDeckInfo(gameState);
  updateLog(gameState);
  updateCurrentPlayerArea(gameState);
  updatePlayersStatus(gameState);
}

// ヘッダー情報の更新
function updateHeader(gameState: GameState): void {
  const headerElement = document.getElementById('header');
  if (!headerElement) return;

  const isGameOver = gameState.round > gameState.config.maxRounds;
  const winner = isGameOver ? getWinner(gameState) : null;

  headerElement.innerHTML = `
    <h1>エンジン構築 × すごろく</h1>
    <div class="game-info">
      <span>ラウンド: ${gameState.round}/${gameState.config.maxRounds}</span>
      <span>現在のプレイヤー: ${gameState.players[gameState.currentPlayer]?.name || 'N/A'}</span>
      <span>シード: ${gameState.config.seed}</span>
      ${winner ? `<span class="winner">勝者: ${winner.name} (${winner.score + winner.B}点)</span>` : ''}
    </div>
    <div class="controls">
      <button id="export-btn">エクスポート</button>
      <input type="file" id="import-file" accept=".json" style="display: none;">
      <button id="import-btn">インポート</button>
    </div>
  `;
}

// デッキ情報の更新
function updateDeckInfo(gameState: GameState): void {
  const deckElement = document.getElementById('deck-info');
  if (!deckElement) return;

  // 手札の総枚数を計算
  const totalCardsInHands = gameState.players.reduce((total, player) => total + player.hand.length, 0);

  // 配置済みカードの総枚数を計算
  const totalCardsOnField = gameState.players.reduce((total, player) => total + player.route.length, 0);

  deckElement.innerHTML = `
    <h3>デッキ情報</h3>
    <div>山札残り: ${gameState.deck.drawPile.length}枚</div>
    <div>捨て札: ${gameState.deck.discardPile.length}枚</div>
    <div>手札合計: ${totalCardsInHands}枚</div>
    <div>場のカード: ${totalCardsOnField}枚</div>
    <div>総カード数: ${gameState.deck.drawPile.length + gameState.deck.discardPile.length + totalCardsInHands + totalCardsOnField}枚</div>
  `;
}

// ログの更新
function updateLog(gameState: GameState): void {
  const logElement = document.getElementById('log');
  if (!logElement) return;

  logElement.innerHTML = `
    <h3>ゲームログ</h3>
    <div class="log-content">${formatLog(gameState)}</div>
  `;

  // 最新のログにスクロール
  const logContent = logElement.querySelector('.log-content');
  if (logContent) {
    logContent.scrollTop = logContent.scrollHeight;
  }
}

// 現在プレイヤーエリアの更新
function updateCurrentPlayerArea(gameState: GameState): void {
  const playerAreaElement = document.getElementById('current-player');
  if (!playerAreaElement) return;

  const isGameOver = gameState.round > gameState.config.maxRounds;
  if (isGameOver) {
    playerAreaElement.innerHTML = '<h3>ゲーム終了</h3>';
    return;
  }

  const currentPlayer = gameState.players[gameState.currentPlayer];

  playerAreaElement.innerHTML = `
    <h3>${currentPlayer.name}の手番</h3>
    <div class="player-resources">
      <span class="resource-a">資源A: ${currentPlayer.A}</span>
      <span>資源B: ${currentPlayer.B}</span>
      <span>得点: ${currentPlayer.score}</span>
      <span>位置: ${currentPlayer.pos}</span>
    </div>
    <div class="resource-status">
      ${(() => {
        const minCostInHand = currentPlayer.hand.length > 0 ?
          Math.min(...currentPlayer.hand.map(card => card.costA)) : 0;
        const maxCostInHand = currentPlayer.hand.length > 0 ?
          Math.max(...currentPlayer.hand.map(card => card.costA)) : 0;

        if (currentPlayer.hand.length === 0) {
          return '<span class="status-info">手札がありません</span>';
        } else if (currentPlayer.A < minCostInHand) {
          return `<span class="status-warning">⚠️ 手札のカードを配置するには最低A${minCostInHand}必要です</span>`;
        } else if (currentPlayer.A >= maxCostInHand) {
          return '<span class="status-good">✅ すべてのカードを配置可能です</span>';
        } else {
          const affordableCount = currentPlayer.hand.filter(card => currentPlayer.A >= card.costA).length;
          return `<span class="status-partial">📊 ${currentPlayer.hand.length}枚中${affordableCount}枚のカードが配置可能です</span>`;
        }
      })()}
    </div>
    <div class="current-player-route">
      <h4>自分のルート (${currentPlayer.route.length}マス)</h4>
      <div class="route-tiles">
        ${formatRoute(currentPlayer.route)}
      </div>
    </div>
    <div class="hand">
      <h4>手札 ${currentPlayer.hand.length > 0 ? `(${currentPlayer.hand.length}枚)` : '(0枚 - 山札枚数確認!)'}</h4>
      <div class="cards">
        ${currentPlayer.hand.length > 0 ?
          currentPlayer.hand.map(card => {
            const canAfford = currentPlayer.A >= card.costA;
            return `
              <button class="card ${canAfford ? '' : 'unaffordable'}" data-card-id="${card.id}" ${canAfford ? '' : 'disabled'}>
                <div class="card-name">${TILE_CONFIGS[card.type].name}</div>
                <div class="card-cost ${canAfford ? '' : 'insufficient'}">コスト: A${card.costA} ${canAfford ? '' : '(不足!)'}</div>
                <div class="card-effect">${getTileEffectDescription(card.type)}</div>
              </button>
            `;
          }).join('') :
          '<div class="no-cards">手札がありません</div>'
        }
      </div>
    </div>
    <div class="actions">
      <h4>行動選択</h4>
      ${(() => {
        const hasCards = currentPlayer.hand.length > 0;
        const hasAffordableCards = currentPlayer.hand.some(card => currentPlayer.A >= card.costA);
        let buttonText = 'カード配置';
        let buttonDisabled = false;

        if (!hasCards) {
          buttonText = 'カード配置 (手札なし)';
          buttonDisabled = true;
        } else if (!hasAffordableCards) {
          buttonText = 'カード配置 (資源A不足)';
          buttonDisabled = true;
        }

        return `<button id="action-place" ${buttonDisabled ? 'disabled' : ''}>${buttonText}</button>`;
      })()}
      <button id="action-advance">前進</button>
      <button id="action-gain-a">資源A+2</button>
    </div>
    <div id="place-ui" class="place-ui" style="display: none;">
      <h4>配置設定</h4>
      <div>選択中のカード: <span id="selected-card">なし</span></div>
      <div class="target-players">
        <h5>配置先:</h5>
        ${gameState.players.map(player => `
          <button class="target-player" data-player-id="${player.id}">
            ${player.name}のルート
          </button>
        `).join('')}
      </div>
      <button id="execute-place" disabled>配置実行</button>
      <button id="cancel-place">キャンセル</button>
    </div>
  `;
}

// 全プレイヤーの状態表示
function updatePlayersStatus(gameState: GameState): void {
  const statusElement = document.getElementById('players-status');
  if (!statusElement) return;

  statusElement.innerHTML = `
    <h3>プレイヤー状況</h3>
    ${gameState.players.map(player => `
      <div class="player-status ${player.id === gameState.currentPlayer ? 'current' : ''}">
        <h4>${player.name}</h4>
        <div class="player-info">
          <span>位置: ${player.pos}</span>
          <span>A: ${player.A}</span>
          <span>B: ${player.B}</span>
          <span>得点: ${player.score}</span>
          <span>合計: ${player.score + player.B}</span>
        </div>
        <div class="route-container">
          <h5>ルート (${player.route.length}マス):</h5>
          <div class="route-tiles">
            ${formatRoute(player.route)}
          </div>
        </div>
      </div>
    `).join('')}
  `;
}

// ルートの詳細表示
function formatRoute(route: Tile[]): string {
  if (route.length === 0) return '<span class="empty-route">(空)</span>';

  return route.map((tile) => {
    const config = TILE_CONFIGS[tile.type];
    const effectDesc = getTileEffectDescription(tile.type);
    const ownerInfo = tile.owner >= 0 ? ` (所有:P${tile.owner + 1})` : '';

    return `
      <div class="route-tile" title="${config.name} - ${effectDesc}${ownerInfo}">
        <span class="tile-name">${config.name}</span>
        <span class="tile-effect">${effectDesc}</span>
        ${tile.owner >= 0 ? `<span class="tile-owner">P${tile.owner + 1}</span>` : ''}
      </div>
    `;
  }).join('');
}

// 勝者を決定
function getWinner(gameState: GameState): PlayerState | null {
  if (gameState.players.length === 0) return null;

  let winner = gameState.players[0];
  let maxScore = winner.score + winner.B;

  for (const player of gameState.players) {
    const totalScore = player.score + player.B;
    if (totalScore > maxScore) {
      maxScore = totalScore;
      winner = player;
    }
  }

  return winner;
}

// 初期HTML構造を作成
export function createInitialHTML(): void {
  const app = document.getElementById('app');
  if (!app) return;

  app.innerHTML = `
    <div id="header"></div>
    <div class="game-container">
      <div class="left-panel">
        <div id="deck-info"></div>
        <div id="log"></div>
      </div>
      <div class="center-panel">
        <div id="current-player"></div>
      </div>
      <div class="right-panel">
        <div id="players-status"></div>
      </div>
    </div>
  `;
}
