import { json, pickChoices, seedNumber, shaBytes, templates, userIdFor } from '../_shared/game.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return json({})
  try {
    const { supabase, userId } = await userIdFor(req)
    const { codemonId, forceError } = await req.json()
    const { data: playerCodemon } = await supabase
      .from('codemons')
      .select('*')
      .eq('player_id', userId)
      .eq('id', codemonId)
      .single()
    if (!playerCodemon) return json({ error: 'コドモンが見つからないのじゃ。' }, 404)
    const bytes = await shaBytes(`${codemonId}-${Date.now()}`)
    const errorEncounter = forceError || bytes[0] < 18
    const enemyCodemon = errorEncounter
      ? { id: 'error-404', name: 'ERRØR-404', title: 'Lost Code', attribute: 'ブレード', hp: 150, attack: 34, defense: 18, prompt: 'Lost Code' }
      : templates[seedNumber(bytes, 2) % templates.length]
    return json({
      battle: {
        id: crypto.randomUUID(),
        playerCodemon,
        enemyCodemon,
        playerHp: 100,
        enemyHp: enemyCodemon.hp,
        turn: 1,
        choices: pickChoices(seedNumber(bytes, 6)),
        boostNext: false,
        finished: false,
        errorEncounter,
      },
    })
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'error' }, 500)
  }
})
