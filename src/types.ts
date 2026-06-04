export type Attribute = 'ボルト' | 'ヒート' | 'フロスト' | 'ブレード'
export type CoreType = 'simple' | 'high' | 'ultra' | 'error'
export type ActionType =
  | 'アタック'
  | 'ガード'
  | 'ブースト'
  | 'スキャン'
  | 'ボルト'
  | 'ヒート'
  | 'フロスト'
  | 'ブレード'

export type CodeItem =
  | 'ボルトコード'
  | 'ヒートコード'
  | 'フロストコード'
  | 'ブレードコード'
  | 'ブーストコード'

export type Codemon = {
  id: string
  player_id: string
  name: string
  attribute: Attribute
  hp: number
  attack: number
  defense: number
  prompt: string
  created_at: string
  code?: CodeItem
  title?: string
}

export type Player = {
  id: string
  bit: number
  created_at: string
}

export type Core = {
  id: string
  player_id: string
  type: CoreType
}

export type InventoryItem = {
  id: string
  player_id: string
  item_type: CodeItem
  quantity: number
}

export type BattleState = {
  id: string
  playerCodemon: Codemon
  enemyCodemon: Codemon
  playerHp: number
  enemyHp: number
  turn: number
  choices: ActionType[]
  boostNext: boolean
  playerGuard: boolean
  enemyGuard: boolean
  message: string
  finished: boolean
  victory: boolean
  rewardBit: number
  rewardCore: boolean
  errorEncounter: boolean
}

export type GameState = {
  player: Player
  cores: Core[]
  codemons: Codemon[]
  inventory: InventoryItem[]
}
