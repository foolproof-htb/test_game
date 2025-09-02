// オンライン対戦UI

import { PeerManager } from './peerManager';
import { GameSync, type OnlinePlayer } from './gameSync';
import type { GameState } from '../game/state';

export class OnlineUI {
  private peerManager: PeerManager;
  private gameSync: GameSync;
  private container: HTMLElement;
  private currentScreen: 'menu' | 'lobby' | 'game' = 'menu';

  constructor(container: HTMLElement) {
    this.container = container;
    this.peerManager = new PeerManager();
    this.gameSync = new GameSync(this.peerManager);

    this.setupEventHandlers();
    this.showMenuScreen();
  }

  private setupEventHandlers(): void {
    this.gameSync.onPlayersUpdate((players) => {
      this.updatePlayersDisplay(players);
    });

    this.gameSync.onStateUpdate((state) => {
      this.handleGameStateUpdate(state);
    });
  }

  private showMenuScreen(): void {
    this.currentScreen = 'menu';
    this.container.innerHTML = `
      <div class="online-menu">
        <h2>オンライン対戦</h2>
        <div class="menu-buttons">
          <button id="create-room-btn" class="menu-button">部屋を作成</button>
          <button id="join-room-btn" class="menu-button">部屋に参加</button>
          <button id="offline-mode-btn" class="menu-button">オフライン</button>
        </div>

        <div id="create-room-form" class="form-container" style="display: none;">
          <h3>部屋を作成</h3>
          <input type="text" id="host-name" placeholder="あなたの名前" maxlength="20">
          <button id="create-confirm-btn" class="action-button">作成</button>
          <button id="back-to-menu-btn" class="action-button secondary">戻る</button>
        </div>

        <div id="join-room-form" class="form-container" style="display: none;">
          <h3>部屋に参加</h3>
          <input type="text" id="room-id" placeholder="部屋ID" maxlength="20">
          <input type="text" id="player-name" placeholder="あなたの名前" maxlength="20">
          <button id="join-confirm-btn" class="action-button">参加</button>
          <button id="back-to-menu2-btn" class="action-button secondary">戻る</button>
        </div>

        <div id="connection-status" class="status-display"></div>
      </div>
    `;

    this.bindMenuEvents();
  }

  private bindMenuEvents(): void {
    // 部屋作成ボタン
    document.getElementById('create-room-btn')?.addEventListener('click', () => {
      this.showCreateRoomForm();
    });

    // 部屋参加ボタン
    document.getElementById('join-room-btn')?.addEventListener('click', () => {
      this.showJoinRoomForm();
    });

    // オフラインボタン
    document.getElementById('offline-mode-btn')?.addEventListener('click', () => {
      this.startOfflineMode();
    });

    // 作成確認ボタン
    document.getElementById('create-confirm-btn')?.addEventListener('click', () => {
      this.createRoom();
    });

    // 参加確認ボタン
    document.getElementById('join-confirm-btn')?.addEventListener('click', () => {
      this.joinRoom();
    });

    // 戻るボタン
    document.getElementById('back-to-menu-btn')?.addEventListener('click', () => {
      this.showMenuButtons();
    });

    document.getElementById('back-to-menu2-btn')?.addEventListener('click', () => {
      this.showMenuButtons();
    });
  }

  private showCreateRoomForm(): void {
    (document.querySelector('.menu-buttons') as HTMLElement).style.display = 'none';
    document.getElementById('create-room-form')!.style.display = 'block';
  }

  private showJoinRoomForm(): void {
    (document.querySelector('.menu-buttons') as HTMLElement).style.display = 'none';
    document.getElementById('join-room-form')!.style.display = 'block';
  }

  private showMenuButtons(): void {
    (document.querySelector('.menu-buttons') as HTMLElement).style.display = 'block';
    document.getElementById('create-room-form')!.style.display = 'none';
    document.getElementById('join-room-form')!.style.display = 'none';
  }

  private async createRoom(): Promise<void> {
    const hostNameInput = document.getElementById('host-name') as HTMLInputElement;
    const hostName = hostNameInput.value.trim();

    if (!hostName) {
      this.showStatus('名前を入力してください', 'error');
      return;
    }

    try {
      this.showStatus('部屋を作成中...', 'info');
      const roomId = await this.gameSync.createRoom(hostName);
      this.showLobbyScreen(roomId, true);
    } catch (error) {
      console.error('Room creation failed:', error);
      this.showStatus('部屋の作成に失敗しました', 'error');
    }
  }

  private async joinRoom(): Promise<void> {
    const roomIdInput = document.getElementById('room-id') as HTMLInputElement;
    const playerNameInput = document.getElementById('player-name') as HTMLInputElement;

    const roomId = roomIdInput.value.trim();
    const playerName = playerNameInput.value.trim();

    if (!roomId || !playerName) {
      this.showStatus('部屋IDと名前を入力してください', 'error');
      return;
    }

    try {
      this.showStatus('部屋に参加中...', 'info');
      const success = await this.gameSync.joinRoom(roomId, playerName);

      if (success) {
        this.showLobbyScreen(roomId, false);
      } else {
        this.showStatus('部屋への参加に失敗しました', 'error');
      }
    } catch (error) {
      console.error('Room join failed:', error);
      this.showStatus('接続エラーが発生しました', 'error');
    }
  }

  private showLobbyScreen(roomId: string, isHost: boolean): void {
    this.currentScreen = 'lobby';
    this.container.innerHTML = `
      <div class="online-lobby">
        <h2>待機ロビー</h2>
        <div class="room-info">
          <p><strong>部屋ID:</strong> <span class="room-id">${roomId}</span></p>
          <button id="copy-room-id" class="copy-button">コピー</button>
        </div>

        <div class="players-section">
          <h3>参加プレイヤー (最大4人)</h3>
          <div id="players-list" class="players-list"></div>
        </div>

        <div class="lobby-controls">
          <label class="ready-checkbox">
            <input type="checkbox" id="ready-toggle">
            準備完了
          </label>

          ${isHost ? `
            <button id="start-game-btn" class="action-button" disabled>ゲーム開始</button>
          ` : ''}

          <button id="leave-room-btn" class="action-button secondary">退室</button>
        </div>

        <div id="lobby-status" class="status-display"></div>
      </div>
    `;

    this.bindLobbyEvents(isHost);
  }

  private bindLobbyEvents(isHost: boolean): void {
    // 部屋IDコピー
    document.getElementById('copy-room-id')?.addEventListener('click', () => {
      const roomIdElement = document.querySelector('.room-id') as HTMLElement;
      navigator.clipboard.writeText(roomIdElement.textContent || '');
      this.showLobbyStatus('部屋IDをコピーしました', 'info');
    });

    // 準備状態切り替え
    document.getElementById('ready-toggle')?.addEventListener('change', (e) => {
      const isReady = (e.target as HTMLInputElement).checked;
      this.gameSync.setPlayerReady(isReady);
    });

    // ゲーム開始（ホストのみ）
    if (isHost) {
      document.getElementById('start-game-btn')?.addEventListener('click', () => {
        this.startOnlineGame();
      });
    }

    // 退室
    document.getElementById('leave-room-btn')?.addEventListener('click', () => {
      this.leaveRoom();
    });
  }

  private updatePlayersDisplay(players: OnlinePlayer[]): void {
    const playersListElement = document.getElementById('players-list');
    if (!playersListElement) return;

    playersListElement.innerHTML = players.map(player => `
      <div class="player-item ${player.isReady ? 'ready' : 'not-ready'}">
        <span class="player-name">${player.name}</span>
        ${player.isHost ? '<span class="host-badge">ホスト</span>' : ''}
        <span class="ready-status">${player.isReady ? '✓ 準備完了' : '待機中'}</span>
      </div>
    `).join('');

    // ゲーム開始ボタンの状態更新（ホストのみ）
    const startButton = document.getElementById('start-game-btn') as HTMLButtonElement;
    if (startButton) {
      const canStart = this.gameSync.isGameReady();
      startButton.disabled = !canStart;
    }
  }

  private startOnlineGame(): void {
    // ここで実際のゲーム状態を初期化してゲーム開始
    // 今回は簡易実装として、オフラインゲームに移行
    this.showLobbyStatus('ゲームを開始します...', 'info');
    setTimeout(() => {
      this.startOfflineMode(); // 実際のゲーム画面に切り替え
    }, 1000);
  }

  private startOfflineMode(): void {
    // オフラインモードでゲーム開始
    // main.tsの既存の機能を呼び出し
    this.container.style.display = 'none';

    // 既存のゲーム開始処理を呼び出し
    const event = new CustomEvent('startOfflineGame');
    document.dispatchEvent(event);
  }

  private leaveRoom(): void {
    this.gameSync.disconnect();
    this.showMenuScreen();
  }

  private handleGameStateUpdate(state: GameState): void {
    // ゲーム状態が更新された時の処理
    console.log('Game state updated:', state);
    // 実際のゲーム画面に状態を反映
  }

  private showStatus(message: string, type: 'info' | 'error' | 'success'): void {
    const statusElement = document.getElementById('connection-status');
    if (statusElement) {
      statusElement.textContent = message;
      statusElement.className = `status-display ${type}`;

      if (type !== 'error') {
        setTimeout(() => {
          statusElement.textContent = '';
          statusElement.className = 'status-display';
        }, 3000);
      }
    }
  }

  private showLobbyStatus(message: string, type: 'info' | 'error' | 'success'): void {
    const statusElement = document.getElementById('lobby-status');
    if (statusElement) {
      statusElement.textContent = message;
      statusElement.className = `status-display ${type}`;

      if (type !== 'error') {
        setTimeout(() => {
          statusElement.textContent = '';
          statusElement.className = 'status-display';
        }, 3000);
      }
    }
  }

  // 外部から呼び出し可能なメソッド
  show(): void {
    this.container.style.display = 'block';
    if (this.currentScreen === 'menu') {
      this.showMenuScreen();
    }
  }

  hide(): void {
    this.container.style.display = 'none';
  }
}
