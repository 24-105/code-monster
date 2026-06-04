import { json, salvageItems, userIdFor } from '../_shared/game.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return json({})
  try {
    const { supabase, userId } = await userIdFor(req)
    const { data: player } = await supabase.from('players').select('bit').eq('id', userId).single()
    if (!player || player.bit < 100) return json({ error: 'ビットが足りないのじゃ。' }, 400)
    const item = salvageItems[Math.floor(Math.random() * salvageItems.length)]
    const { data: current } = await supabase
      .from('inventory_items')
      .select('*')
      .eq('player_id', userId)
      .eq('item_type', item)
      .limit(1)
      .maybeSingle()
    await supabase.from('players').update({ bit: player.bit - 100 }).eq('id', userId)
    if (current) {
      await supabase.from('inventory_items').update({ quantity: current.quantity + 1 }).eq('id', current.id)
    } else {
      await supabase.from('inventory_items').insert({ player_id: userId, item_type: item, quantity: 1 })
    }
    return json({ item })
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'error' }, 500)
  }
})
