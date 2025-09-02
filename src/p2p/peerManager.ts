// PeerJS接続管理

import Peer from 'peerjs';
import type { P2PMessage, ConnectionState, P2PConfig } from './types';

export class PeerManager {
  private peer: Peer | null = null;
  private connections: Map<string, any> = new Map();
  private messageHandlers: Map<string, (message: P2PMessage) => void> = new Map();
  private connectionState: ConnectionState = 'disconnected';
  private config: P2PConfig;

  constructor(config: Partial<P2PConfig> = {}) {
    this.config = {
      maxPlayers: 4,
      enableChat: true,
      autoReconnect: true,
      pingInterval: 30000,
      ...config
    };
  }

  // メッセージハンドラーの登録
  onMessage(type: string, handler: (message: P2PMessage) => void): void {
    this.messageHandlers.set(type, handler);
  }

  // 接続状態の取得
  getConnectionState(): ConnectionState {
    return this.connectionState;
  }

  // 接続されているピア数
  getConnectedPeerCount(): number {
    return this.connections.size;
  }

  // ホストとして部屋を作成
  async createRoom(): Promise<string> {
    return new Promise((resolve, reject) => {
      try {
        // ランダムなルームIDを生成
        const roomId = this.generateRoomId();

        this.peer = new Peer(roomId, {
          debug: 2,
          config: {
            iceServers: [
              { urls: 'stun:stun.l.google.com:19302' },
              { urls: 'stun:stun1.l.google.com:19302' }
            ]
          }
        });

        this.peer.on('open', (id) => {
          console.log('Room created with ID:', id);
          this.connectionState = 'connected';
          resolve(id);
        });

        this.peer.on('connection', (conn) => {
          this.handleIncomingConnection(conn);
        });

        this.peer.on('error', (error) => {
          console.error('Peer error:', error);
          this.connectionState = 'error';
          reject(error);
        });

        this.peer.on('disconnected', () => {
          console.log('Peer disconnected');
          this.connectionState = 'disconnected';
        });

      } catch (error) {
        reject(error);
      }
    });
  }

  // クライアントとして部屋に参加
  async joinRoom(roomId: string, playerName: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
      try {
        this.peer = new Peer({
          debug: 2,
          config: {
            iceServers: [
              { urls: 'stun:stun.l.google.com:19302' },
              { urls: 'stun:stun1.l.google.com:19302' }
            ]
          }
        });

        this.peer.on('open', () => {
          console.log('Connecting to room:', roomId);
          this.connectionState = 'connecting';

          const conn = this.peer!.connect(roomId);
          this.setupConnection(conn);

          conn.on('open', () => {
            console.log('Connected to host');
            this.connectionState = 'connected';

            // 参加メッセージを送信
            this.sendMessage('PLAYER_JOIN', {
              playerName: playerName,
              playerId: Date.now() // 簡易的なID生成
            });

            resolve(true);
          });

          conn.on('error', (error) => {
            console.error('Connection error:', error);
            this.connectionState = 'error';
            reject(error);
          });
        });

        this.peer.on('error', (error) => {
          console.error('Peer error:', error);
          this.connectionState = 'error';
          reject(error);
        });

      } catch (error) {
        reject(error);
      }
    });
  }

  // 受信接続の処理
  private handleIncomingConnection(conn: any): void {
    console.log('Incoming connection from:', conn.peer);

    // 最大接続数チェック
    if (this.connections.size >= this.config.maxPlayers - 1) {
      console.log('Room is full, rejecting connection');
      conn.close();
      return;
    }

    this.setupConnection(conn);
  }

  // 接続の設定
  private setupConnection(conn: any): void {
    this.connections.set(conn.peer, conn);

    conn.on('data', (data: any) => {
      this.handleMessage(data as P2PMessage, conn.peer);
    });

    conn.on('close', () => {
      console.log('Connection closed:', conn.peer);
      this.connections.delete(conn.peer);
      this.notifyPlayerLeave(conn.peer);
    });

    conn.on('error', (error: any) => {
      console.error('Connection error:', error);
      this.connections.delete(conn.peer);
    });
  }

  // メッセージの処理
  private handleMessage(message: P2PMessage, senderId: string): void {
    console.log('Received message:', message.type, 'from:', senderId);

    message.senderId = senderId;

    const handler = this.messageHandlers.get(message.type);
    if (handler) {
      handler(message);
    } else {
      console.warn('No handler for message type:', message.type);
    }
  }

  // メッセージ送信（全員に）
  sendMessage(type: string, data: any): void {
    const message: P2PMessage = {
      type: type as any,
      data: data,
      timestamp: Date.now()
    };

    this.connections.forEach((conn) => {
      if (conn.open) {
        conn.send(message);
      }
    });
  }

  // メッセージ送信（特定の相手に）
  sendMessageTo(peerId: string, type: string, data: any): void {
    const connection = this.connections.get(peerId);
    if (connection && connection.open) {
      const message: P2PMessage = {
        type: type as any,
        data: data,
        timestamp: Date.now()
      };
      connection.send(message);
    }
  }

  // プレイヤー離脱の通知
  private notifyPlayerLeave(peerId: string): void {
    const handler = this.messageHandlers.get('PLAYER_LEAVE');
    if (handler) {
      handler({
        type: 'PLAYER_LEAVE',
        data: { peerId },
        timestamp: Date.now(),
        senderId: peerId
      });
    }
  }

  // 接続を閉じる
  disconnect(): void {
    this.connections.forEach((conn) => {
      conn.close();
    });
    this.connections.clear();

    if (this.peer) {
      this.peer.destroy();
      this.peer = null;
    }

    this.connectionState = 'disconnected';
  }

  // ルームID生成
  private generateRoomId(): string {
    return 'room-' + Math.random().toString(36).substring(2, 8);
  }

  // 現在の接続リスト取得
  getConnectedPeers(): string[] {
    return Array.from(this.connections.keys());
  }

  // 自分のピアIDを取得
  getMyPeerId(): string | null {
    return this.peer?.id || null;
  }
}
