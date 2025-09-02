// エントリポイント - ゲーム初期化とUI管理

import './style.css';
import type { GameState, GameConfig } from './game/state';
import { createGameState } from './game/state';
import { createRNG } from './game/rng';
import { initializeDeck, drawToHandLimit } from './game/deck';
import { createInitialHTML, updateUI } from './ui/dom';
import { setupEventListeners } from './ui/controls';
import { OnlineUI } from './p2p/onlineUI';

let gameState: GameState | null = null;
let onlineUI: OnlineUI | null = null;

// アプリケーション初期化
function initApp(): void {
  createInitialHTML();
  showModeSelection();
}

// モード選択画面
function showModeSelection(): void {
  const app = document.getElementById('app');
  if (!app) return;

  app.innerHTML = `
    <div class="start-screen">
      <h1>エンジン構築 × すごろく</h1>
      <div class="mode-selection">
        <h2>ゲームモードを選択</h2>
        <div class="mode-buttons">
          <button id="offline-mode" class="mode-button">
            <h3>オフライン</h3>
            <p>同じ画面で2-4人でプレイ</p>
          </button>
          <button id="online-mode" class="mode-button">
            <h3>オンライン</h3>
            <p>インターネット経由で友達とプレイ</p>
          </button>
        </div>
      </div>
    </div>
  `;

  // モード選択イベント
  document.getElementById('offline-mode')?.addEventListener('click', () => {
    showStartScreen();
  });

  document.getElementById('online-mode')?.addEventListener('click', () => {
    showOnlineMode();
  });
}

// オンラインモード表示
function showOnlineMode(): void {
  const app = document.getElementById('app');
  if (!app) return;

  // オンラインUI用のコンテナを作成
  app.innerHTML = `
    <div id="online-container"></div>
    <div id="game-container" style="display: none;"></div>
  `;

  const onlineContainer = document.getElementById('online-container');
  if (onlineContainer) {
    onlineUI = new OnlineUI(onlineContainer);
    onlineUI.show();
  }

  // オフラインゲーム開始のイベントリスナー
  document.addEventListener('startOfflineGame', () => {
    const gameContainer = document.getElementById('game-container');
    const onlineContainer = document.getElementById('online-container');

    if (gameContainer && onlineContainer) {
      onlineContainer.style.display = 'none';
      gameContainer.style.display = 'block';

      // ゲームコンテナに既存のゲーム画面を作成
      gameContainer.innerHTML = '<div id="app"></div>';
      const newApp = gameContainer.querySelector('#app') as HTMLElement;
      if (newApp) {
        createInitialHTML();
        showStartScreen();
      }
    }
  });
}

// スタート画面表示
function showStartScreen(): void {
  const app = document.getElementById('app');
  if (!app) return;

  app.innerHTML = `
    <div class="start-screen">
      <h1>エンジン構築 × すごろく</h1>
      <div class="start-form">
        <div class="form-group">
          <label for="player-count">プレイヤー数:</label>
          <select id="player-count">
            <option value="2">2人</option>
            <option value="3">3人</option>
            <option value="4">4人</option>
          </select>
        </div>
        <div class="form-group">
          <label for="seed-input">シード値:</label>
          <input type="number" id="seed-input" value="${Date.now() % 100000}" min="1" max="999999">
          <button id="random-seed">ランダム</button>
        </div>
        <button id="start-game">ゲーム開始</button>
      </div>
    </div>
  `;

  // イベントリスナー設定
  document.getElementById('random-seed')?.addEventListener('click', () => {
    const seedInput = document.getElementById('seed-input') as HTMLInputElement;
    if (seedInput) {
      seedInput.value = String(Math.floor(Math.random() * 999999) + 1);
    }
  });

  document.getElementById('start-game')?.addEventListener('click', startNewGame);
}

// 新規ゲーム開始
function startNewGame(): void {
  const playerCountSelect = document.getElementById('player-count') as HTMLSelectElement;
  const seedInput = document.getElementById('seed-input') as HTMLInputElement;

  if (!playerCountSelect || !seedInput) return;

  const playerCount = parseInt(playerCountSelect.value);
  const seed = parseInt(seedInput.value);

  if (isNaN(playerCount) || isNaN(seed) || playerCount < 2 || playerCount > 4) {
    alert('正しい値を入力してください');
    return;
  }

  const config: GameConfig = {
    maxRounds: 10,
    players: playerCount,
    seed: seed
  };

  const rng = createRNG(seed);
  gameState = createGameState(config, rng);

  // デッキを初期化
  gameState.deck = initializeDeck(rng);

  // 各プレイヤーに初期手札を配る
  for (const player of gameState.players) {
    drawToHandLimit(player, gameState.deck);
  }

  gameState.log.push(`${playerCount}人でゲームを開始しました（シード: ${seed}）`);

  // ゲーム画面に切り替え
  createInitialHTML();
  setupEventListeners(gameState, updateGameUI);
  updateGameUI();
}

// ゲームUI更新
function updateGameUI(): void {
  if (gameState) {
    updateUI(gameState);
  }
}

// アプリケーション開始
document.addEventListener('DOMContentLoaded', initApp);
