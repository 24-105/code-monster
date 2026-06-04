import type { ActionType, Attribute, CodeItem, Codemon } from './types'

export type CodemonTemplate = {
  name: string
  attribute: Attribute
  hp: number
  attack: number
  defense: number
}

export const codemonTemplates: CodemonTemplate[] = [
  { name: 'サンダードレイク', attribute: 'ボルト', hp: 100, attack: 28, defense: 12 },
  { name: 'ブレードキャット', attribute: 'ブレード', hp: 100, attack: 24, defense: 14 },
  { name: 'フロストウルフ', attribute: 'フロスト', hp: 100, attack: 22, defense: 17 },
  { name: 'ヒートタンク', attribute: 'ヒート', hp: 100, attack: 20, defense: 21 },
  { name: 'スパークホーク', attribute: 'ボルト', hp: 100, attack: 26, defense: 11 },
  { name: 'メタルラビット', attribute: 'ブレード', hp: 100, attack: 18, defense: 22 },
  { name: 'オメガエンジェル', attribute: 'フロスト', hp: 100, attack: 25, defense: 16 },
  { name: 'デスアラクネ', attribute: 'ブレード', hp: 100, attack: 27, defense: 10 },
  { name: 'ボルトビー', attribute: 'ボルト', hp: 100, attack: 21, defense: 13 },
  { name: 'ヒートリザード', attribute: 'ヒート', hp: 100, attack: 24, defense: 15 },
  { name: 'フロストペンギン', attribute: 'フロスト', hp: 100, attack: 18, defense: 23 },
  { name: 'ブレードマンティス', attribute: 'ブレード', hp: 100, attack: 29, defense: 9 },
  { name: 'プラズマベア', attribute: 'ボルト', hp: 100, attack: 25, defense: 18 },
  { name: 'マグマゴーレム', attribute: 'ヒート', hp: 100, attack: 23, defense: 22 },
  { name: 'アイスジェリー', attribute: 'フロスト', hp: 100, attack: 19, defense: 19 },
  { name: 'ソードバード', attribute: 'ブレード', hp: 100, attack: 26, defense: 12 },
  { name: 'ライトニングコア', attribute: 'ボルト', hp: 100, attack: 23, defense: 17 },
  { name: 'フレアマウス', attribute: 'ヒート', hp: 100, attack: 21, defense: 14 },
  { name: 'スノーナイト', attribute: 'フロスト', hp: 100, attack: 24, defense: 20 },
  { name: 'エッジシャーク', attribute: 'ブレード', hp: 100, attack: 28, defense: 13 },
]

export const codemonDesigns: Record<string, { motif: string; design: number }> = {
  サンダードレイク: { motif: '発電機ドラゴン', design: 0 },
  ブレードキャット: { motif: 'カッタープリンター', design: 1 },
  フロストウルフ: { motif: '冷凍庫ウルフ', design: 2 },
  ヒートタンク: { motif: 'ストーブタンク', design: 3 },
  スパークホーク: { motif: '監視ドローン', design: 4 },
  メタルラビット: { motif: 'トースターラビット', design: 5 },
  オメガエンジェル: { motif: '空気清浄ユニット', design: 6 },
  デスアラクネ: { motif: '配線ハブスパイダー', design: 7 },
  ボルトビー: { motif: '電池ビーコン', design: 8 },
  ヒートリザード: { motif: 'ドライヤーリザード', design: 9 },
  フロストペンギン: { motif: '製氷機ペンギン', design: 10 },
  ブレードマンティス: { motif: '裁断機マンティス', design: 11 },
  プラズマベア: { motif: '大型バッテリー', design: 12 },
  マグマゴーレム: { motif: '溶接ロボット', design: 13 },
  アイスジェリー: { motif: '給水サーバー', design: 14 },
  ソードバード: { motif: '換気扇バード', design: 15 },
  ライトニングコア: { motif: '変圧器コア', design: 16 },
  フレアマウス: { motif: '小型ヒーター', design: 17 },
  スノーナイト: { motif: '除雪マシン', design: 18 },
  エッジシャーク: { motif: '電動ノコギリシャーク', design: 19 },
  'ERRØR-404': { motif: '破損端末', design: 20 },
}

export const errorTemplate: Codemon = {
  id: 'error-404',
  player_id: 'system',
  name: 'ERRØR-404',
  title: 'Lost Code',
  attribute: 'ブレード',
  hp: 150,
  attack: 34,
  defense: 18,
  prompt: 'Lost Code',
  created_at: new Date(0).toISOString(),
}

export const actionPool: ActionType[] = [
  'アタック',
  'ガード',
  'ブースト',
  'スキャン',
  'ボルト',
  'ヒート',
  'フロスト',
  'ブレード',
]

export const salvageItems: CodeItem[] = [
  'ボルトコード',
  'ヒートコード',
  'フロストコード',
  'ブレードコード',
  'ブーストコード',
]

export const attributeText: Record<Attribute, string> = {
  ボルト: 'text-cyan-200 border-cyan-300/40 bg-cyan-300/10',
  ヒート: 'text-rose-200 border-rose-300/40 bg-rose-300/10',
  フロスト: 'text-sky-100 border-sky-200/40 bg-sky-200/10',
  ブレード: 'text-lime-100 border-lime-200/40 bg-lime-200/10',
}
