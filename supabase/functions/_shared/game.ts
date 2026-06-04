import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

export type Attribute = 'ボルト' | 'ヒート' | 'フロスト' | 'ブレード'
export type ActionType =
  | 'アタック'
  | 'ガード'
  | 'ブースト'
  | 'スキャン'
  | 'ボルト'
  | 'ヒート'
  | 'フロスト'
  | 'ブレード'

export const templates = [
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
] as const

export const actions: ActionType[] = ['アタック', 'ガード', 'ブースト', 'スキャン', 'ボルト', 'ヒート', 'フロスト', 'ブレード']
export const salvageItems = ['ボルトコード', 'ヒートコード', 'フロストコード', 'ブレードコード', 'ブーストコード'] as const

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

export const shaBytes = async (text: string) => {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(digest))
}

export const seedNumber = (bytes: number[], offset = 0) =>
  bytes.slice(offset, offset + 4).reduce((sum, byte) => sum * 256 + byte, 0)

export const preferredAttribute = (prompt: string): Attribute | null => {
  if (/(雷|電気|稲妻)/.test(prompt)) return 'ボルト'
  if (/(炎|火|熱)/.test(prompt)) return 'ヒート'
  if (/(氷|雪|冷気)/.test(prompt)) return 'フロスト'
  if (/(剣|刀|斬撃)/.test(prompt)) return 'ブレード'
  return null
}

export const pickChoices = (seed: number) => {
  const choices: ActionType[] = []
  let cursor = seed
  while (choices.length < 3) {
    const action = actions[cursor % actions.length]
    if (!choices.includes(action)) choices.push(action)
    cursor = Math.floor(cursor / 3) + 5
  }
  return choices
}

export const clientFor = (req: Request) =>
  createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  })

export const userIdFor = async (req: Request) => {
  const supabase = clientFor(req)
  const { data, error } = await supabase.auth.getUser()
  if (error || !data.user) throw new Error('Unauthorized')
  await supabase.from('players').upsert({ id: data.user.id, bit: 1000 }, { onConflict: 'id', ignoreDuplicates: true })
  const { data: existing } = await supabase.from('cores').select('id').eq('player_id', data.user.id).limit(1)
  if (!existing?.length) {
    await supabase.from('cores').insert(
      Array.from({ length: 3 }, () => ({ player_id: data.user.id, type: 'simple' })),
    )
  }
  return { supabase, userId: data.user.id }
}
