// P2P通信の型定義

import type { GameState } from '../game/state';
import type { Action } from '../game/actions';

export interface P2PMessage {
  type: P2PMessageType;
  data: any;
  timestamp: number;
  senderId?: string;
}

export type P2PMessageType =
  | 'GAME_STATE_SYNC'
  | 'PLAYER_ACTION'
  | 'PLAYER_JOIN'
  | 'PLAYER_LEAVE'
  | 'ROOM_READY'
  | 'GAME_START'
  | 'CHAT_MESSAGE'
  | 'PING'
  | 'PONG';

export interface GameStateSyncMessage extends P2PMessage {
  type: 'GAME_STATE_SYNC';
  data: {
    gameState: GameState;
    isFullSync: boolean;
  };
}

export interface PlayerActionMessage extends P2PMessage {
  type: 'PLAYER_ACTION';
  data: {
    action: Action;
    playerId: number;
  };
}

export interface PlayerJoinMessage extends P2PMessage {
  type: 'PLAYER_JOIN';
  data: {
    playerName: string;
    playerId: number;
  };
}

export interface ChatMessage extends P2PMessage {
  type: 'CHAT_MESSAGE';
  data: {
    message: string;
    playerName: string;
  };
}

export interface RoomInfo {
  id: string;
  hostName: string;
  players: PlayerInfo[];
  maxPlayers: number;
  isGameStarted: boolean;
}

export interface PlayerInfo {
  id: string;
  name: string;
  isHost: boolean;
  isConnected: boolean;
}

export type ConnectionState = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface P2PConfig {
  maxPlayers: number;
  enableChat: boolean;
  autoReconnect: boolean;
  pingInterval: number;
}
