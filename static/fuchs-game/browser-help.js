// An app can also open a regular browser tab with its normal user agent.
// Only offer the automatic tip when the browser itself gives us a signal.
export function browserContext(ua, touchPoints = 0) {
  const apple = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && touchPoints > 1)
  const android = /\bAndroid\b/i.test(ua)
  const app = /\b(?:FBAN|FB_IAB)\/(?:MessengerForiOS|Orca-Android|MESSENGER|MessengerLite|FBIOS|FB4A)\b|\b(?:WhatsApp(?:Business)?|Messenger)\//i.test(ua)
  const webview = android && /;\s*wv\)/i.test(ua)
  return { apple, mobile: apple || android || app, embedded: app || webview }
}

export function browserHelp(tr, apple) {
  const title = apple
    ? tr('Play in Safari|In Safari spielen|Zagraj w Safari|Spēlē pārlūkā Safari|Mängi Safaris')
    : tr('Play in your browser|Im Browser spielen|Zagraj w przeglądarce|Spēlē pārlūkā|Mängi brauseris')
  const steps = apple
    ? tr('Tap ⋯ or Share, then choose “Open in Safari”.|Tippe auf ⋯ oder „Teilen“ und dann auf „In Safari öffnen“.|Stuknij ⋯ lub „Udostępnij” i wybierz „Otwórz w Safari”.|Pieskaries ⋯ vai “Kopīgot” un izvēlies “Atvērt pārlūkā Safari”.|Puuduta ⋯ või „Jaga“ ja vali „Ava Safaris“.')
    : tr('Tap ⋮ in the app and choose “Open in browser”.|Tippe in der App auf ⋮ und wähle „Im Browser öffnen“.|W aplikacji stuknij ⋮ i wybierz „Otwórz w przeglądarce”.|Lietotnē pieskaries ⋮ un izvēlies “Atvērt pārlūkā”.|Puuduta rakenduses ⋮ ja vali „Ava brauseris“.')
  return {
    title, steps,
    paste: tr('Or copy the link and paste it into your browser.|Oder kopiere den Link und füge ihn im Browser ein.|Możesz też skopiować link i wkleić go w przeglądarce.|Vari arī nokopēt saiti un ielīmēt to pārlūkā.|Võid ka lingi kopeerida ja brauserisse kleepida.'),
    copied: tr('Link copied|Link kopiert|Link skopiowany|Saite nokopēta|Link kopeeritud'),
    close: tr('Dismiss tip|Hinweis schließen|Zamknij wskazówkę|Aizvērt padomu|Sulge vihje'),
  }
}
