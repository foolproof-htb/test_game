// 型定義とゲーム状態管理

export type PlayerId = number; // 0..n-1

export type TileType = "resource" | "score" | "trap" | "convert" | "engine";

export interface Tile {
  id: string;
  type: TileType;
  costA: number;
  // 配置者の識別（エンジン配当のため）
  owner: PlayerId;
}

export interface PlayerState {
  id: PlayerId;
  name: string;
  pos: number;
  A: number;
  B: number;
  score: number;
  hand: Tile[]; // 手札（タイルカード概念）
  route: Tile[]; // 自分のルート（盤面）
}

export interface DeckState {
  drawPile: Tile[];
  discardPile: Tile[]; // 今回は未使用でも型は用意
}

export interface GameConfig {
  maxRounds: number; // 10
  players: number; // 2..4
  seed: number; // 乱数シード
}

export interface RNG {
  next(): number; // [0,1)
  nextInt(maxExclusive: number): number;
}

export interface GameState {
  config: GameConfig;
  round: number; // 1..maxRounds
  currentPlayer: PlayerId; // 手番
  deck: DeckState;
  players: PlayerState[];
  log: string[]; // テキストログ
  rng: RNG; // シード RNG
}

// カードタイプごとのコストと効果の定数
export const TILE_CONFIGS = {
  resource: { costA: 2, name: "資源マス" },
  score: { costA: 3, name: "得点マス" },
  trap: { costA: 1, name: "トラップマス" },
  convert: { costA: 2, name: "変換マス" },
  engine: { costA: 4, name: "エンジンマス" },
} as const;

// プレイヤー初期化
export function createPlayer(id: PlayerId, name: string): PlayerState {
  return {
    id,
    name,
    pos: 0,
    A: 4, // 初期資源A
    B: 0, // 初期資源B
    score: 0,
    hand: [],
    route: [],
  };
}

// ゲーム状態初期化
export function createGameState(config: GameConfig, rng: RNG): GameState {
  const players: PlayerState[] = [];
  for (let i = 0; i < config.players; i++) {
    players.push(createPlayer(i, `Player ${i + 1}`));
  }

  return {
    config,
    round: 1,
    currentPlayer: 0,
    deck: { drawPile: [], discardPile: [] },
    players,
    log: ["ゲームを開始しました"],
    rng,
  };
}
