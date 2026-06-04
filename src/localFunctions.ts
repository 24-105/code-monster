import { actionPool, codemonTemplates, errorTemplate, salvageItems } from './gameData'
import type {
  ActionType,
  Attribute,
  BattleState,
  CodeItem,
  Codemon,
  Core,
  GameState,
  InventoryItem,
  Player,
} from './types'

const storageKey = 'code-monster-mvp-state'

const uid = () =>
  crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`

const hashPrompt = async (prompt: string) => {
  const bytes = new TextEncoder().encode(prompt)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest))
}

const seedNumber = (bytes: number[], offset = 0) =>
  bytes.slice(offset, offset + 4).reduce((sum, byte) => sum * 256 + byte, 0)

const preferredAttribute = (prompt: string): Attribute | null => {
  if (/(雷|電気|稲妻)/.test(prompt)) return 'ボルト'
  if (/(炎|火|熱)/.test(prompt)) return 'ヒート'
  if (/(氷|雪|冷気)/.test(prompt)) return 'フロスト'
  if (/(剣|刀|斬撃)/.test(prompt)) return 'ブレード'
  return null
}

const pickChoices = (seed: number) => {
  const choices: ActionType[] = []
  let cursor = seed
  while (choices.length < 3) {
    const action = actionPool[cursor % actionPool.length]
    if (!choices.includes(action)) choices.push(action)
    cursor = Math.floor(cursor / 3) + 5
  }
  return choices
}

const simpleDamage = (attacker: Codemon, defender: Codemon, action: ActionType, boosted: boolean, guarded: boolean) => {
  if (action === 'ガード' || action === 'ブースト' || action === 'スキャン') return 0
  const base = action === 'アタック' ? attacker.attack : attacker.attack + 6
  const boostedDamage = boosted ? base + 8 : base
  const raw = Math.max(6, boostedDamage - Math.floor(defender.defense / 2))
  return guarded ? Math.ceil(raw / 2) : raw
}

export const createInitialState = (): GameState => {
  const player: Player = { id: uid(), bit: 1000, created_at: new Date().toISOString() }
  const cores: Core[] = Array.from({ length: 3 }, () => ({
    id: uid(),
    player_id: player.id,
    type: 'simple',
  }))
  return { player, cores, codemons: [], inventory: [] }
}

export const loadLocalState = () => {
  const saved = localStorage.getItem(storageKey)
  if (!saved) {
    const initial = createInitialState()
    localStorage.setItem(storageKey, JSON.stringify(initial))
    return initial
  }
  return JSON.parse(saved) as GameState
}

export const saveLocalState = (state: GameState) => {
  localStorage.setItem(storageKey, JSON.stringify(state))
}

export const generateCodemonLocal = async (state: GameState, prompt: string) => {
  const simpleCore = state.cores.find((core) => core.type === 'simple')
  if (!simpleCore) throw new Error('シンプルなコアが足りないのじゃ。')
  const bytes = await hashPrompt(prompt)
  const favored = preferredAttribute(prompt)
  const candidates = favored
    ? codemonTemplates.filter((template) => template.attribute === favored)
    : codemonTemplates
  const template = candidates[seedNumber(bytes) % candidates.length]
  const codemon: Codemon = {
    id: uid(),
    player_id: state.player.id,
    name: template.name,
    attribute: template.attribute,
    hp: template.hp,
    attack: template.attack + (bytes[8] % 4),
    defense: template.defense + (bytes[9] % 4),
    prompt,
    created_at: new Date().toISOString(),
  }
  return {
    ...state,
    cores: state.cores.filter((core) => core.id !== simpleCore.id),
    codemons: [codemon, ...state.codemons],
  }
}

export const startBattleLocal = async (state: GameState, codemonId: string, forceError = false) => {
  const playerCodemon = state.codemons.find((codemon) => codemon.id === codemonId)
  if (!playerCodemon) throw new Error('コドモンが見つからないのじゃ。')
  const bytes = await hashPrompt(`${codemonId}-${Date.now()}`)
  const errorEncounter = forceError || bytes[0] < 18
  const enemyCodemon: Codemon = errorEncounter
    ? { ...errorTemplate }
    : {
        id: uid(),
        player_id: 'enemy',
        ...codemonTemplates[seedNumber(bytes, 2) % codemonTemplates.length],
        prompt: 'ランダムコア',
        created_at: new Date().toISOString(),
      }
  const battle: BattleState = {
    id: uid(),
    playerCodemon,
    enemyCodemon,
    playerHp: 100,
    enemyHp: enemyCodemon.hp,
    turn: 1,
    choices: pickChoices(seedNumber(bytes, 6)),
    boostNext: false,
    playerGuard: false,
    enemyGuard: false,
    message: errorEncounter ? '……なんじゃ今のは。わらわのデータにも存在せぬぞ。' : 'バトル開始じゃ！',
    finished: false,
    victory: false,
    rewardBit: 0,
    rewardCore: false,
    errorEncounter,
  }
  return battle
}

export const processBattleLocal = async (state: GameState, battle: BattleState, action: ActionType) => {
  if (battle.finished) return { state, battle }
  const bytes = await hashPrompt(`${battle.id}-${battle.turn}`)
  const enemyAction = actionPool[bytes[0] % actionPool.length]
  const playerGuard = action === 'ガード'
  const enemyGuard = enemyAction === 'ガード'
  const playerDamage = simpleDamage(
    battle.playerCodemon,
    battle.enemyCodemon,
    action,
    battle.boostNext,
    enemyGuard,
  )
  const enemyDamage = simpleDamage(battle.enemyCodemon, battle.playerCodemon, enemyAction, false, playerGuard)
  const enemyHp = Math.max(0, battle.enemyHp - playerDamage)
  const playerHp = enemyHp <= 0 ? battle.playerHp : Math.max(0, battle.playerHp - enemyDamage)
  const victory = enemyHp <= 0
  const defeated = playerHp <= 0
  const rewardBit = victory ? 120 + (bytes[3] % 81) : 0
  const rewardCore = victory && bytes[4] < 36
  let nextState = state
  if (victory) {
    const newCores: Core[] = rewardCore
      ? [{ id: uid(), player_id: state.player.id, type: 'simple' }, ...state.cores]
      : state.cores
    nextState = {
      ...state,
      player: { ...state.player, bit: state.player.bit + rewardBit },
      cores: newCores,
    }
  }
  const scan = action === 'スキャン' ? ` 敵:${battle.enemyCodemon.name} HP${enemyHp} 攻撃${battle.enemyCodemon.attack} 防御${battle.enemyCodemon.defense}` : ''
  const nextBattle: BattleState = {
    ...battle,
    playerHp,
    enemyHp,
    turn: battle.turn + 1,
    choices: pickChoices(seedNumber(bytes, 8)),
    boostNext: action === 'ブースト',
    playerGuard,
    enemyGuard,
    finished: victory || defeated,
    victory,
    rewardBit,
    rewardCore,
    message: victory
      ? `勝利じゃ！ ${rewardBit}ビットを獲得したのじゃ。${rewardCore ? ' シンプルなコアも見つけたのじゃ！' : ''}`
      : defeated
        ? '負けてしまったのじゃ。もう一度いくのじゃ。'
        : `おぬしは${action}、敵は${enemyAction}。${scan}`,
  }
  return { state: nextState, battle: nextBattle }
}

export const salvageLocal = (state: GameState) => {
  if (state.player.bit < 100) throw new Error('ビットが足りないのじゃ。')
  const item = salvageItems[Math.floor(Math.random() * salvageItems.length)]
  const current = state.inventory.find((entry) => entry.item_type === item)
  const inventory: InventoryItem[] = current
    ? state.inventory.map((entry) =>
        entry.item_type === item ? { ...entry, quantity: entry.quantity + 1 } : entry,
      )
    : [{ id: uid(), player_id: state.player.id, item_type: item, quantity: 1 }, ...state.inventory]
  return {
    state: { ...state, player: { ...state.player, bit: state.player.bit - 100 }, inventory },
    item,
  }
}

export const rebuildLocal = (state: GameState, materialId: string, targetId: string, code: CodeItem) => {
  if (materialId === targetId) throw new Error('素材と継承先は別のコドモンにするのじゃ。')
  const material = state.codemons.find((codemon) => codemon.id === materialId)
  const target = state.codemons.find((codemon) => codemon.id === targetId)
  const item = state.inventory.find((entry) => entry.item_type === code)
  if (!material || !target || !item || item.quantity <= 0) throw new Error('リビルドできないのじゃ。')
  return {
    ...state,
    codemons: state.codemons
      .filter((codemon) => codemon.id !== materialId)
      .map((codemon) => (codemon.id === targetId ? { ...codemon, code } : codemon)),
    inventory: state.inventory.map((entry) =>
      entry.item_type === code ? { ...entry, quantity: entry.quantity - 1 } : entry,
    ),
  }
}
