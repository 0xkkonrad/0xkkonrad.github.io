import { controls } from './replica.mjs'

let peerLibrary
function signalling() {
  return peerLibrary ??= new Promise((resolve,reject) => {
    const script = document.createElement('script')
    script.src = new URL('./vendor/peerjs.min.js',import.meta.url)
    script.onload = resolve
    script.onerror = reject
    document.head.append(script)
  })
}

// The player and mug messages changed shape in 2.1. Avoid pairing incompatible clients.
const prefix = 'fuchs-hall-3-'
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const codeForHost = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => alphabet[n % alphabet.length]).join('')
const options = {
  secure: true,
  config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] },
  referrerPolicy: 'no-referrer',
}

// PeerJS only handles signalling and the ordered WebRTC data channel.
// Never publish a player identity or profile on the signalling service.
export function connect({ code, onCode, onStart, onLost }) {
  const guest = !!code
  let peer,
    channel,
    started = false,
    closed = false,
    timer,
    heartbeat
  let last = Date.now()
  const room = {
    onData: null,
    fail: lost,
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
      if (!guest && data?.phase === 'play' && channel.dataChannel?.bufferedAmount > 65536) return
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

  function welcome() {
    clearTimeout(timer)
    started = true
    last = Date.now()
    heartbeat = setInterval(() => {
      if (Date.now() - last > 20000) return lost()
      write({ type: 'alive' })
    }, 3500)
    onStart(guest)
  }
  function receive(raw) {
    if (closed || typeof raw !== 'string' || raw.length > (guest ? 50000 : 512)) return
    let m
    try { m = JSON.parse(raw) } catch { return }
    if (!m || typeof m !== 'object') return
    if (!started) {
      if (m.type !== (guest ? 'welcome' : 'join')) return lost()
      if (!guest) write({ type: 'welcome' })
      if (!closed) welcome()
      return
    }
    last = Date.now()
    if (m.type !== (guest ? 'state' : 'input')) return
    const data = guest ? m.data : controls(m.data)
    if (data) room.onData?.(data)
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
      if (guest && !closed) write({ type: 'join' })
    })
  }
  function open() {
    if (closed) return
    code = guest ? String(code).trim().toUpperCase() : codeForHost()
    if (!/^[A-Z0-9]{8}$/.test(code)) return lost()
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
  signalling().then(open, lost)
  return room
}
