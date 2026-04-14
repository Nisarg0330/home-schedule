'use client'
import { useStore } from '@/lib/store'
import { MONTHS } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { CalendarCheck, Lock } from 'lucide-react'

const WEEKDAYS = [
  { dow: 1, short: 'Mon', long: 'Monday' },
  { dow: 2, short: 'Tue', long: 'Tuesday' },
  { dow: 3, short: 'Wed', long: 'Wednesday' },
  { dow: 4, short: 'Thu', long: 'Thursday' },
  { dow: 5, short: 'Fri', long: 'Friday' },
  { dow: 6, short: 'Sat', long: 'Saturday' },
  { dow: 0, short: 'Sun', long: 'Sunday' },
]

export default function AvailabilityTab() {
  const currentUser  = useStore(s => s.currentUser)
  const availability = useStore(s => s.availability)
  const availabilityOpen = useStore(s => s.availabilityOpen)
  const toggleWeekday    = useStore(s => s.toggleWeekday)
  const selectAllWeekdays = useStore(s => s.selectAllWeekdays)
  const clearWeekdays     = useStore(s => s.clearWeekdays)

  // Target = next month's schedule
  const now = new Date()
  const nm  = (now.getMonth() + 1) % 12
  const ny  = now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear()
  const key = `${ny}-${nm}`
  const myWeekdays: number[] = (availability[key] || {})[currentUser?.id ?? 0] ?? []

  if (!availabilityOpen) {
    return (
      <Card>
        <CardContent className="pt-6 text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-muted mb-4">
            <Lock className="w-6 h-6 text-muted-foreground" />
          </div>
          <h2 className="font-semibold text-foreground mb-1">Availability window is closed</h2>
          <p className="text-sm text-muted-foreground">
            The admin will open it when it&apos;s time to collect availability for{' '}
            <span className="font-medium">{MONTHS[nm]} {ny}</span>.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <CalendarCheck className="w-4 h-4 text-primary" />
                My availability — {MONTHS[nm]} {ny}
              </CardTitle>
              <CardDescription className="mt-0.5">
                Select the days of the week you are generally available.
              </CardDescription>
            </div>
            <Badge variant="green">Open</Badge>
          </div>
        </CardHeader>
        <CardContent>
          {/* Weekday grid */}
          <div className="grid grid-cols-4 gap-2 mb-5 xs:grid-cols-4 sm:grid-cols-7">
            {WEEKDAYS.map(({ dow, short, long }) => {
              const selected = myWeekdays.includes(dow)
              return (
                <button
                  key={dow}
                  onClick={() => toggleWeekday(ny, nm, dow)}
                  className={`flex flex-col items-center justify-center gap-1 rounded-xl border-2 py-3 px-1 transition-all font-medium
                    ${selected
                      ? 'bg-primary border-primary text-primary-foreground shadow-md shadow-primary/20'
                      : 'bg-card border-border text-muted-foreground hover:border-primary/40 hover:text-foreground'
                    }`}
                >
                  <span className="text-xs font-bold">{short}</span>
                  {selected && (
                    <span className="text-[10px] opacity-80">✓</span>
                  )}
                </button>
              )
            })}
          </div>

          {/* Summary */}
          {myWeekdays.length > 0 ? (
            <div className="bg-muted rounded-xl px-4 py-3 mb-4">
              <p className="text-xs text-muted-foreground mb-1.5 font-medium">You are available on:</p>
              <div className="flex flex-wrap gap-1.5">
                {WEEKDAYS
                  .filter(w => myWeekdays.includes(w.dow))
                  .map(w => (
                    <Badge key={w.dow} variant="blue">{w.long}</Badge>
                  ))}
              </div>
            </div>
          ) : (
            <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 mb-4 text-sm text-amber-800">
              No days selected yet. Tap the days you&apos;re available.
            </div>
          )}

          <div className="flex gap-2 items-center">
            <Button size="sm" onClick={() => selectAllWeekdays(ny, nm)}>Select all</Button>
            <Button size="sm" variant="outline" onClick={() => clearWeekdays(ny, nm)}>Clear</Button>
            <span className="text-xs text-muted-foreground ml-1">
              {myWeekdays.length} of 7 days selected
            </span>
          </div>
        </CardContent>
      </Card>

      <div className="text-xs text-muted-foreground px-1">
        The admin will generate the schedule based on everyone&apos;s availability before the start of {MONTHS[nm]}.
      </div>
    </div>
  )
}
