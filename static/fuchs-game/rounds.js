// Public GoatCounter /count URL for this game only. An empty value sends nothing.
const endpoint = ''
const playing = new WeakSet()

async function count(event) {
  if (!endpoint || location.origin !== 'https://fuchsgame.com' || navigator.webdriver ||
      navigator.doNotTrack === '1' || navigator.globalPrivacyControl) return
  try {
    // ns counts a replay as a separate event. No referrer, page URL, player
    // names, house code, checkout data, cookies or persistent game identifier.
    await fetch(endpoint + '?p=fuchs-' + event + '&e=1&ns=1', {
      mode:'no-cors', credentials:'omit', referrerPolicy:'no-referrer',
      cache:'no-store', keepalive:true,
    })
  } catch { /* Offline play and blocked counters must work the same. */ }
}

export function roundStarted(night) {
  if (night.lesson || night.second || playing.has(night)) return
  playing.add(night)
  count('play')
}

export function resultShown(night) {
  if (playing.delete(night)) count('result')
}
