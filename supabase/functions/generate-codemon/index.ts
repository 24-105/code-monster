import { json, preferredAttribute, seedNumber, shaBytes, templates, userIdFor } from '../_shared/game.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return json({})
  try {
    const { supabase, userId } = await userIdFor(req)
    const { prompt } = await req.json()
    const { data: core } = await supabase.from('cores').select('id').eq('player_id', userId).eq('type', 'simple').limit(1).single()
    if (!core) return json({ error: 'シンプルなコアが足りないのじゃ。' }, 400)
    const bytes = await shaBytes(prompt)
    const favored = preferredAttribute(prompt)
    const candidates = favored ? templates.filter((item) => item.attribute === favored) : templates
    const template = candidates[seedNumber(bytes) % candidates.length]
    await supabase.from('cores').delete().eq('id', core.id)
    const { data, error } = await supabase
      .from('codemons')
      .insert({
        player_id: userId,
        name: template.name,
        attribute: template.attribute,
        hp: template.hp,
        attack: template.attack + (bytes[8] % 4),
        defense: template.defense + (bytes[9] % 4),
        prompt,
      })
      .select()
      .single()
    if (error) throw error
    return json({ codemon: data })
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'error' }, 500)
  }
})
