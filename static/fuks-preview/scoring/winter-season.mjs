// End the season at midnight on 7 January at Dom Welecki, regardless of the phone's time zone.
const calendar = new Intl.DateTimeFormat('en-GB', { month: '2-digit', day: '2-digit', timeZone: 'Europe/Warsaw' })
export function winterSeason(date = new Date()) {
  const [day, month] = calendar.format(date).split('/').map(Number)
  return month === 12 || (month === 1 && day < 7)
}
