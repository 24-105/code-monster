import { json, userIdFor } from '../_shared/game.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return json({})
  try {
    const { supabase, userId } = await userIdFor(req)
    const { materialId, targetId, code } = await req.json()
    if (materialId === targetId) return json({ error: '素材と継承先は別のコドモンにするのじゃ。' }, 400)
    const { data: item } = await supabase
      .from('inventory_items')
      .select('*')
      .eq('player_id', userId)
      .eq('item_type', code)
      .limit(1)
      .maybeSingle()
    if (!item || item.quantity <= 0) return json({ error: 'コードが足りないのじゃ。' }, 400)
    await supabase.from('codemons').delete().eq('player_id', userId).eq('id', materialId)
    await supabase.from('inventory_items').update({ quantity: item.quantity - 1 }).eq('id', item.id)
    return json({ targetId, code })
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'error' }, 500)
  }
})
