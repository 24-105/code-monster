import { actions, json, pickChoices, seedNumber, shaBytes, userIdFor } from '../_shared/game.ts'

type Fighter = {
  attack: number
  defense: number
}

const damage = (attacker: Fighter, defender: Fighter, action: string, boosted: boolean, guarded: boolean) => {
  if (action === 'ガード' || action === 'ブースト' || action === 'スキャン') return 0
  const base = action === 'アタック' ? attacker.attack : attacker.attack + 6
  const raw = Math.max(6, (boosted ? base + 8 : base) - Math.floor(defender.defense / 2))
  return guarded ? Math.ceil(raw / 2) : raw
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return json({})
  try {
    const { supabase } = await userIdFor(req)
    const { battle, action } = await req.json()
    const bytes = await shaBytes(`${battle.id}-${battle.turn}`)
    const enemyAction = actions[bytes[0] % actions.length]
    const playerDamage = damage(battle.playerCodemon, battle.enemyCodemon, action, battle.boostNext, enemyAction === 'ガード')
    const enemyHp = Math.max(0, battle.enemyHp - playerDamage)
    const playerHp = enemyHp <= 0 ? battle.playerHp : Math.max(0, battle.playerHp - damage(battle.enemyCodemon, battle.playerCodemon, enemyAction, false, action === 'ガード'))
    const victory = enemyHp <= 0
    const rewardBit = victory ? 120 + (bytes[3] % 81) : 0
    const rewardCore = victory && bytes[4] < 36
    if (victory) {
      const { data: player } = await supabase.from('players').select('bit').eq('id', battle.playerCodemon.player_id).single()
      await supabase.from('players').update({ bit: (player?.bit ?? battle.currentBit ?? 0) + rewardBit }).eq('id', battle.playerCodemon.player_id)
      if (rewardCore) await supabase.from('cores').insert({ player_id: battle.playerCodemon.player_id, type: 'simple' })
    }
    return json({
      battle: {
        ...battle,
        playerHp,
        enemyHp,
        turn: battle.turn + 1,
        choices: pickChoices(seedNumber(bytes, 8)),
        boostNext: action === 'ブースト',
        finished: victory || playerHp <= 0,
        victory,
        rewardBit,
        rewardCore,
      },
    })
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'error' }, 500)
  }
})
