export const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']
export const MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
export const DAYS_OF_WEEK = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
export const WASHROOM_DAYS = [1, 3, 5]

export const BIN_CONFIG = {
  blue:  { label: 'Recycle',  cycle: 14, color: 'bg-blue-50 text-blue-800',  dot: 'bg-blue-500' },
  green: { label: 'Organic',  cycle: 7,  color: 'bg-green-50 text-green-800', dot: 'bg-green-500' },
  grey:  { label: 'Garbage',  cycle: 14, color: 'bg-gray-100 text-gray-700',  dot: 'bg-gray-400' },
}

export function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate()
}

export function expandWeekdays(weekdays: number[], year: number, month: number): number[] {
  const total = getDaysInMonth(year, month)
  const dates: number[] = []
  for (let d = 1; d <= total; d++) {
    if (weekdays.includes(new Date(year, month, d).getDay())) dates.push(d)
  }
  return dates
}

export function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay()
}

export function shorten(name: string) {
  return name.replace(/bhai$/i, '')
}

export function timeAgo(ts: number): string {
  const mins = Math.floor((Date.now() - ts) / 60000)
  if (mins < 60) return `${mins}m ago`
  if (mins < 1440) return `${Math.floor(mins / 60)}h ago`
  return `${Math.floor(mins / 1440)}d ago`
}

export function getBinDaysForMonth(year: number, month: number) {
  const total = getDaysInMonth(year, month)
  const bins: Record<number, string[]> = {}
  for (let d = 1; d <= total; d++) {
    bins[d] = []
    if (d % 14 === 0) bins[d].push('blue')
    if (d % 7 === 0) bins[d].push('green')
    if (d % 14 === 7) bins[d].push('grey')
  }
  return bins
}

export function getNextBinDays(year: number, month: number, fromDay: number) {
  const total = getDaysInMonth(year, month)
  const result: Record<string, string> = {}
  const types = ['blue', 'green', 'grey'] as const

  types.forEach(type => {
    const cfg = BIN_CONFIG[type]
    for (let d = fromDay; d <= total; d++) {
      const isBlueGrey = type === 'blue' ? d % 14 === 0 : type === 'grey' ? d % 14 === 7 : false
      const isGreen = type === 'green' ? d % 7 === 0 : false
      if (isBlueGrey || isGreen) {
        result[type] = `${MONTHS_SHORT[month]} ${d}`
        return
      }
    }
    if (!result[type]) result[type] = 'Next month'
  })

  return result
}
