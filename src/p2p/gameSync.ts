// ゲーム状態同期管理

import { PeerManager } from './peerManager';
import type { GameState } from '../game/state';
import type { Action } from '../game/actions';
import type { P2PMessage } from './types';

export interface OnlinePlayer {
  id: string;
  name: string;
  peerId: string;
  isHost: boolean;
  isReady: boolean;
}

export class GameSync {
  private peerManager: PeerManager;
  private gameState: GameState | null = null;
  private players: Map<string, OnlinePlayer> = new Map();
  private isHost: boolean = false;
  private localPlayerId: string;
  private onStateUpdateCallback?: (state: GameState) => void;
  private onPlayersUpdateCallback?: (players: OnlinePlayer[]) => void;

  constructor(peerManager: PeerManager) {
    this.peerManager = peerManager;
    this.localPlayerId = this.generatePlayerId();
    this.setupMessageHandlers();
  }

  // メッセージハンドラーの設定
  private setupMessageHandlers(): void {
    this.peerManager.onMessage('PLAYER_JOIN', (message) => {
      this.handlePlayerJoin(message);
    });

    this.peerManager.onMessage('PLAYER_LEAVE', (message) => {
      this.handlePlayerLeave(message);
    });

    this.peerManager.onMessage('GAME_STATE_UPDATE', (message) => {
      this.handleGameStateUpdate(message);
    });

    this.peerManager.onMessage('GAME_ACTION', (message) => {
      this.handleGameAction(message);
    });

    this.peerManager.onMessage('PLAYER_READY', (message) => {
      this.handlePlayerReady(message);
    });

    this.peerManager.onMessage('GAME_START', (message) => {
      this.handleGameStart(message);
    });
  }

  // ホストとして部屋を作成
  async createRoom(playerName: string): Promise<string> {
    const roomId = await this.peerManager.createRoom();
    this.isHost = true;

    // ホストプレイヤーを追加
    this.players.set(this.localPlayerId, {
      id: this.localPlayerId,
      name: playerName,
      peerId: roomId,
      isHost: true,
      isReady: false
    });

    this.notifyPlayersUpdate();
    return roomId;
  }

  // クライアントとして部屋に参加
  async joinRoom(roomId: string, playerName: string): Promise<boolean> {
    const success = await this.peerManager.joinRoom(roomId, playerName);
    if (success) {
      this.isHost = false;

      // ローカルプレイヤーを追加
      this.players.set(this.localPlayerId, {
        id: this.localPlayerId,
        name: playerName,
        peerId: this.peerManager.getMyPeerId() || '',
        isHost: false,
        isReady: false
      });
    }
    return success;
  }

  // プレイヤー参加の処理
  private handlePlayerJoin(message: P2PMessage): void {
    const { playerName, playerId } = message.data;
    const player: OnlinePlayer = {
      id: playerId,
      name: playerName,
      peerId: message.senderId!,
      isHost: false,
      isReady: false
    };

    this.players.set(playerId, player);
    console.log(`Player joined: ${playerName}`);

    if (this.isHost) {
      // ホストは現在のプレイヤーリストを新しいプレイヤーに送信
      this.sendPlayersList(message.senderId!);
      // 他のプレイヤーにも通知
      this.broadcastPlayersUpdate();
    }

    this.notifyPlayersUpdate();
  }

  // プレイヤー離脱の処理
  private handlePlayerLeave(message: P2PMessage): void {
    const { peerId } = message.data;

    // peerIdから該当プレイヤーを見つけて削除
    for (const [playerId, player] of this.players.entries()) {
      if (player.peerId === peerId) {
        this.players.delete(playerId);
        console.log(`Player left: ${player.name}`);
        break;
      }
    }

    this.notifyPlayersUpdate();
  }

  // ゲーム状態更新の処理
  private handleGameStateUpdate(message: P2PMessage): void {
    if (!this.isHost) {
      this.gameState = message.data;
      this.notifyStateUpdate();
    }
  }

  // ゲームアクションの処理
  private handleGameAction(message: P2PMessage): void {
    if (this.isHost && this.gameState) {
      const action: Action = message.data;
      // ここでアクションを実行してゲーム状態を更新
      // 実際の実装では game/actions.ts の executeAction を使用
      console.log('Received action:', action);

      // 更新された状態を全員に送信
      this.broadcastGameState();
    }
  }

  // プレイヤー準備完了の処理
  private handlePlayerReady(message: P2PMessage): void {
    const { playerId, isReady } = message.data;
    const player = this.players.get(playerId);
    if (player) {
      player.isReady = isReady;
      this.notifyPlayersUpdate();
    }
  }

  // ゲーム開始の処理
  private handleGameStart(message: P2PMessage): void {
    if (!this.isHost) {
      this.gameState = message.data;
      this.notifyStateUpdate();
    }
  }

  // プレイヤーリストを特定のピアに送信
  private sendPlayersList(peerId: string): void {
    const playersArray = Array.from(this.players.values());
    this.peerManager.sendMessageTo(peerId, 'PLAYERS_LIST', playersArray);
  }

  // プレイヤー更新をブロードキャスト
  private broadcastPlayersUpdate(): void {
    const playersArray = Array.from(this.players.values());
    this.peerManager.sendMessage('PLAYERS_UPDATE', playersArray);
  }

  // ゲーム状態をブロードキャスト
  private broadcastGameState(): void {
    if (this.isHost && this.gameState) {
      this.peerManager.sendMessage('GAME_STATE_UPDATE', this.gameState);
    }
  }

  // アクションを送信（クライアント用）
  sendAction(action: Action): void {
    if (!this.isHost) {
      this.peerManager.sendMessage('GAME_ACTION', action);
    }
  }

  // プレイヤー準備状態を更新
  setPlayerReady(isReady: boolean): void {
    const player = this.players.get(this.localPlayerId);
    if (player) {
      player.isReady = isReady;
      this.peerManager.sendMessage('PLAYER_READY', {
        playerId: this.localPlayerId,
        isReady: isReady
      });
      this.notifyPlayersUpdate();
    }
  }

  // ゲーム開始（ホスト用）
  startGame(initialState: GameState): void {
    if (this.isHost) {
      this.gameState = initialState;
      this.peerManager.sendMessage('GAME_START', initialState);
      this.notifyStateUpdate();
    }
  }

  // ゲーム状態を更新（ホスト用）
  updateGameState(newState: GameState): void {
    if (this.isHost) {
      this.gameState = newState;
      this.broadcastGameState();
      this.notifyStateUpdate();
    }
  }

  // コールバック設定
  onStateUpdate(callback: (state: GameState) => void): void {
    this.onStateUpdateCallback = callback;
  }

  onPlayersUpdate(callback: (players: OnlinePlayer[]) => void): void {
    this.onPlayersUpdateCallback = callback;
  }

  // 通知メソッド
  private notifyStateUpdate(): void {
    if (this.onStateUpdateCallback && this.gameState) {
      this.onStateUpdateCallback(this.gameState);
    }
  }

  private notifyPlayersUpdate(): void {
    if (this.onPlayersUpdateCallback) {
      const playersArray = Array.from(this.players.values());
      this.onPlayersUpdateCallback(playersArray);
    }
  }

  // ユーティリティメソッド
  private generatePlayerId(): string {
    return 'player-' + Date.now() + '-' + Math.random().toString(36).substring(2, 8);
  }

  getPlayers(): OnlinePlayer[] {
    return Array.from(this.players.values());
  }

  getLocalPlayer(): OnlinePlayer | undefined {
    return this.players.get(this.localPlayerId);
  }

  isGameReady(): boolean {
    const players = Array.from(this.players.values());
    return players.length >= 2 && players.every(p => p.isReady);
  }

  disconnect(): void {
    this.peerManager.disconnect();
    this.players.clear();
    this.gameState = null;
  }
}
