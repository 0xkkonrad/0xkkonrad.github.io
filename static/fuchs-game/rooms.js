import { profile as validProfile, valid, validRules } from './config.js'
import { seats } from './map.mjs'

const prefix = 'fuchs-night-1-'
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const codeForHost = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => alphabet[n % alphabet.length]).join('')
const options = {
  secure: true,
  config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] },
  referrerPolicy: 'no-referrer',
}
const index = (i, length) => Number.isInteger(i) && i >= 0 && i < length
const bounded = (x, bound) => Number.isFinite(x) && Math.abs(x) <= bound
const position = (p) => p && bounded(p.x, 32) && bounded(p.z, 32)
const list = (a, max, check) => Array.isArray(a) && a.length <= max && a.every(check)
const character = ({ name, id, jacket }) => ({ name, id, jacket })
const setting = ({ colors, wall, hat, house, shield }) => ({ colors, wall, hat, house, shield })
const mode = ({ seconds, speed, patience, spills, music }) => ({ seconds, speed, patience, spills, music })

// Only controls cross from guest to host. Reconstruct the small input object
// so extra properties on a packet can never affect the simulation.
function controls(a, count) {
  if (!a || !bounded(a.x ?? 0, 1) || !bounded(a.z ?? 0, 1)) return
  const key = (v) => v == null || typeof v === 'boolean' || v === 0 || v === 1
  if (!key(a.a) || !key(a.dash)) return
  const data = { x: a.x ?? 0, z: a.z ?? 0, a: !!a.a, dash: !!a.dash }
  if (a.pass === true) data.pass = true
  if (a.go != null && index(a.go, 6 + count)) data.go = a.go
  if (a.choice != null && index(a.choice, 3)) data.choice = a.choice
  if (position(a.floor)) data.floor = { x: a.floor.x, z: a.floor.z }
  return data
}

// Host snapshots are for rendering only. In particular, validate every
// index used for a guest, drink, song, or ongoing gauge before dispatch.
function snapshot(s, count, outside, rules) {
  const meter = (b) =>
    b === null ||
    (index(b?.id, count + 6) &&
      bounded(b.duration, 4) &&
      b.duration > 0 &&
      ['at', 'skill', 'phase', 'rate', 'boost'].every((k) => bounded(b.timing?.[k], 1e5)))
  const player = (p) =>
    position(p) &&
    bounded(p.angle, 7) &&
    meter(p.busy) &&
    ['flash', 'dirty', 'perfect', 'points', 'served', 'dash', 'slip'].every((k) => bounded(p[k], 1e6)) &&
    (p.aim === -1 || index(p.aim, count + 6)) &&
    (p.toss == null || (position(p.toss) && bounded(p.toss.at, 1e4))) &&
    (p.pass == null || (position(p.pass) && index(p.pass.seat, count) && bounded(p.pass.at, 1e4))) &&
    typeof p.note === 'string' &&
    /^[a-z+0-9]{0,20}$/.test(p.note) &&
    list(p.hands, 3, (h) => index(h?.drink, 5) && typeof h.perfect === 'boolean')
  const order = (o) =>
    index(o?.seat, count) &&
    index(o.drink, 5) &&
    index(o.id, 1e6) &&
    bounded(o.end, 1e4) &&
    bounded(o.limit, 1e4) &&
    o.limit > 0
  if (
    s?.outside !== outside ||
    s.players?.length !== 2 ||
    !list(s.players, 2, player) ||
    !list(s.orders, count, order) ||
    !list(s.pools, 16, (o) => position(o) && bounded(o.at, 1e4)) ||
    !['t', 'time', 'score', 'clean', 'served', 'miss', 'best', 'combo', 'songs', 'pressure'].every((k) =>
      bounded(s[k], 1e6),
    )
  )
    return
  const pot = s.kettle
  if (
    !['idle', 'heating', 'ready'].includes(pot?.phase) ||
    (pot.phase !== 'idle' && (!bounded(pot.readyAt, 1e4) || !bounded(pot.boilAt, 1e4)))
  )
    return
  const e = s.event
  if (
    e !== null &&
    (!e ||
      !(e.song === null || index(e.song, 5)) ||
      !index(e.answer, 3) ||
      !bounded(e.total, 60) ||
      !bounded(e.left, 60) ||
      !list(e.picks, 2, (x) => x == null || typeof x === 'boolean'))
  )
    return
  s.mod = rules
  return s
}

// PeerJS only handles signalling and the ordered WebRTC data channel. The
// host owns the night. The UI drives send() at its snapshot/input cadence.
export function connect({ code, profile, config, rules, outside, onCode, onStart, onLost }) {
  const guest = !!code
  let peer,
    channel,
    started = false,
    closed = false,
    timer,
    heartbeat,
    count
  let last = Date.now()
  const room = {
    onData: null,
    close() {
      if (closed) return
      closed = true
      clearTimeout(timer)
      clearInterval(heartbeat)
      channel?.close()
      peer?.destroy()
    },
    send(data) {
      if (!started || closed) return
      // Prefer a fresh frame to a long queue of superseded positions.
      if (!guest && data?.time > 0 && channel.dataChannel?.bufferedAmount > 65536) return
      write({ type: guest ? 'input' : 'state', data })
    },
  }
  function lost() {
    if (closed) return
    room.close()
    onLost()
  }
  function waitForConnection() {
    clearTimeout(timer)
    timer = setTimeout(lost, 25000)
  }
  function write(packet) {
    if (!channel?.open || closed) return lost()
    try {
      channel.send(JSON.stringify(packet))
    } catch {
      lost()
    }
  }
  function welcome(other) {
    if (closed) return
    clearTimeout(timer)
    started = true
    count = seats(outside).length
    const team = guest ? [other, profile] : [profile, other]
    // Background tabs and the end screen can stop animation frames.
    heartbeat = setInterval(() => {
      if (Date.now() - last > 20000) return lost()
      write({ type: 'alive' })
    }, 3500)
    onStart({ guest, team: team.map(character), config, rules, outside })
  }
  function receive(raw) {
    if (closed || typeof raw !== 'string' || raw.length > (guest ? 16384 : 1024)) return
    let m
    try {
      m = JSON.parse(raw)
    } catch {
      return
    }
    if (!m || typeof m !== 'object') return
    if (!started) {
      if (m.type !== (guest ? 'welcome' : 'join') || !validProfile(m.profile)) return lost()
      if (guest) {
        if (!valid(m.config) || !validRules(m.rules) || typeof m.outside !== 'boolean') return lost()
        config = setting(m.config)
        rules = mode(m.rules)
        outside = m.outside
      } else {
        write({ type: 'welcome', profile: character(profile), config, rules, outside })
      }
      last = Date.now()
      welcome(m.profile)
      return
    }
    if (m.type === 'alive') {
      last = Date.now()
      return
    }
    if (m.type !== (guest ? 'state' : 'input')) return
    const data = guest ? snapshot(m.data, count, outside, rules) : controls(m.data, count)
    if (!data) return
    last = Date.now()
    room.onData?.(data)
  }
  function attach(c) {
    if (!c) return lost()
    if (channel || closed || c.serialization !== 'raw') return c.close()
    channel = c
    waitForConnection()
    c.on('data', receive)
    c.on('error', lost)
    c.on('close', lost)
    c.on('open', () => {
      if (guest && !closed) write({ type: 'join', profile: character(profile) })
    })
  }
  function open() {
    if (closed) return
    code = guest ? String(code).trim().toUpperCase() : codeForHost()
    if (!/^[A-Z0-9]{8}$/.test(code) || !validProfile(profile)) return lost()
    if (!guest) {
      if (!valid(config) || !validRules(rules) || typeof outside !== 'boolean') return lost()
      // Keep local-only fields such as support credentials off the wire.
      config = setting(config)
      rules = mode(rules)
    }
    try {
      peer = guest ? new Peer(options) : new Peer(prefix + code, options)
      waitForConnection()
      peer.on('error', (error) => {
        if (started && ['network', 'socket-error', 'socket-closed', 'peer-unavailable'].includes(error?.type))
          return
        lost()
      })
      // A signalling outage leaves an established data channel usable.
      peer.on('disconnected', () => {
        if (!started) lost()
      })
      peer.on('close', lost)
      peer.on('connection', (c) => (guest ? c.close() : attach(c)))
      peer.on('open', () => {
        if (closed || channel) return
        clearTimeout(timer)
        if (!guest) return onCode(code)
        attach(peer.connect(prefix + code, { reliable: true, serialization: 'raw' }))
      })
    } catch {
      lost()
    }
  }
  // Errors, including a missing PeerJS script, follow the async UI contract.
  queueMicrotask(open)
  return room
}
