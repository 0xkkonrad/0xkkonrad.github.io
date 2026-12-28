import { recipes } from './service.mjs'
import { target } from './map.mjs'

// A split-screen camera reads the actual second player's hands, orders,
// deadlines and timing meters. Only the visual state belongs to this view.
// Each document imports its own station and recipe objects, so resolve taps
// and aiming in this document for the HUD's identity comparisons.
export function secondView(host) {
  const runner = host.partner
  return Object.create(runner, {
    second:{value:true}, team:{value:null},
    effect:{value:()=>{}},
    visible:{value:new Set(),writable:true},
    frozen:{value:true,writable:true},
    hover:{value:null,writable:true}, snapped:{value:null,writable:true},
    aim:{get(){return target(this)}},
    taps:{get(){return runner.taps.map(t=>recipes[t.id])}},
    spout:{get(){return recipes[runner.tapKind]}},
    leak:{get(){return runner.leak ? {...runner.leak,tap:recipes[runner.leak.tap.id]} : null}},
  })
}
