// Anyone who waits on the fuks keeps his face on him, however far he goes:
// an open order, a song call or a toast he hosts. The eks holds every eye too,
// except the one who lifts his own cup. Idle talk faces the table.
export function attending(state, g, { cup = 0, eks = null, hosting = 0, calling = false } = {}) {
  return !cup && !!state?.p && !!(eks || hosting || calling || g.order)
}

// The yaw that turns a figure at the guest's seat towards the fuks.
export const towards = (g, p) => Math.atan2(p.x - g.x, p.z - g.z)
