'use client'
import { useState, useMemo } from 'react'
import { useStore } from '@/lib/store'
import { MONTHS, getDaysInMonth, expandWeekdays } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogDescription, DialogFooter,
} from '@/components/ui/dialog'
import {
  Eye, EyeOff, UserPlus, Trash2, RefreshCw, Users,
  CalendarDays, ShieldAlert, ShieldCheck, ShieldOff,
  CheckCircle2, Lock, Unlock, Pencil, UserX, UserCheck,
  BarChart2, ChevronDown, ChevronUp,
} from 'lucide-react'

type SubTab = 'generate' | 'accuracy' | 'members'

export default function AdminTab() {
  const [subTab, setSubTab] = useState<SubTab>('generate')

  const tabs: { id: SubTab; label: string; icon: React.ReactNode }[] = [
    { id: 'generate', label: 'Schedule', icon: <CalendarDays className="w-3.5 h-3.5" /> },
    { id: 'accuracy', label: 'Accuracy', icon: <BarChart2 className="w-3.5 h-3.5" /> },
    { id: 'members',  label: 'Members',  icon: <Users className="w-3.5 h-3.5" /> },
  ]

  return (
    <div>
      <div className="flex gap-1.5 mb-5 bg-muted/60 p-1 rounded-xl border border-border">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id)}
            className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              subTab === t.id
                ? 'bg-card text-foreground shadow-sm border border-border'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'generate' && <ScheduleTab />}
      {subTab === 'accuracy' && <AccuracyTab />}
      {subTab === 'members'  && <MembersTab />}
    </div>
  )
}

const AVAIL_WEEKDAYS = [
  { dow: 1, short: 'Mon' }, { dow: 2, short: 'Tue' }, { dow: 3, short: 'Wed' },
  { dow: 4, short: 'Thu' }, { dow: 5, short: 'Fri' }, { dow: 6, short: 'Sat' },
  { dow: 0, short: 'Sun' },
]

const WASHROOM_DAYS_SET = new Set([1, 3, 5]) // Mon, Wed, Fri
const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/* ─────────────────────────── Schedule Tab ─────────────────────────── */
function ScheduleTab() {
  const users                   = useStore(s => s.users)
  const availability            = useStore(s => s.availability)
  const availabilityOpen        = useStore(s => s.availabilityOpen)
  const schedule                = useStore(s => s.schedule)
  const excludedFromSchedule    = useStore(s => s.excludedFromSchedule)
  const generateSchedule        = useStore(s => s.generateSchedule)
  const patchScheduleDay        = useStore(s => s.patchScheduleDay)
  const clearSchedule           = useStore(s => s.clearSchedule)
  const setAvailabilityOpen     = useStore(s => s.setAvailabilityOpen)
  const adminSetMemberWeekdays  = useStore(s => s.adminSetMemberWeekdays)
  const toggleScheduleExclusion = useStore(s => s.toggleScheduleExclusion)

  const now = new Date()
  const y = now.getFullYear(), m = now.getMonth()
  const nm = (m + 1) % 12
  const ny = m === 11 ? y + 1 : y
  const key = `${ny}-${nm}`
  const avail = availability[key] || {}
  const members = users.filter(u => !(u.name === 'Admin' && u.username === 'admin'))
  const activeMembers = members.filter(u => !excludedFromSchedule.includes(u.id))
  const submitted = activeMembers.filter(u => (avail[u.id] || []).length > 0)
  const hasSched = !!schedule[key]
  const sched = schedule[key] || {}

  const WEEKDAY_LABELS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']

  // Edit-availability dialog state
  const [editTarget, setEditTarget] = useState<{ userId: number; name: string } | null>(null)
  const [editWeekdays, setEditWeekdays] = useState<number[]>([])

  // Schedule day-editor state
  const [showEditor, setShowEditor]   = useState(false)
  const [editDay, setEditDay]         = useState<number | null>(null)
  const [draftKitchen, setDraftKitchen] = useState('')
  const [draftW0, setDraftW0]         = useState('')
  const [draftW1, setDraftW1]         = useState('')

  function openEdit(userId: number, name: string) {
    setEditWeekdays([...(avail[userId] || [])])
    setEditTarget({ userId, name })
  }

  function toggleEditDay(dow: number) {
    setEditWeekdays(prev =>
      prev.includes(dow) ? prev.filter(d => d !== dow) : [...prev, dow]
    )
  }

  function saveEdit() {
    if (!editTarget) return
    adminSetMemberWeekdays(editTarget.userId, ny, nm, editWeekdays)
    setEditTarget(null)
  }

  function openDayEditor(day: number) {
    const ds = sched[day]
    setDraftKitchen(ds?.kitchen ?? '')
    setDraftW0(ds?.washroom?.[0] ?? '')
    setDraftW1(ds?.washroom?.[1] ?? '')
    setEditDay(day)
  }

  function saveDayEdit() {
    if (editDay === null) return
    const isWDay = WASHROOM_DAYS_SET.has(new Date(ny, nm, editDay).getDay())
    patchScheduleDay(ny, nm, editDay, {
      kitchen: draftKitchen || null,
      ...(isWDay ? { washroom: [draftW0, draftW1].filter(Boolean).length === 2
          ? [draftW0, draftW1]
          : (sched[editDay]?.washroom ?? null)
      } : {}),
    })
    setEditDay(null)
  }

  const totalDays = getDaysInMonth(ny, nm)
  const memberNames = activeMembers.map(u => u.name).sort()

  return (
    <div className="space-y-4">
      {/* Availability window control */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Availability window</CardTitle>
          <CardDescription>
            Control when members can submit their weekly availability for {MONTHS[nm]} {ny}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between p-4 rounded-xl bg-muted border border-border">
            <div className="flex items-center gap-3">
              <div className={`w-9 h-9 rounded-full flex items-center justify-center ${availabilityOpen ? 'bg-green-100 text-green-700' : 'bg-muted-foreground/10 text-muted-foreground'}`}>
                {availabilityOpen ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">
                  {availabilityOpen ? 'Window is open' : 'Window is closed'}
                </p>
                <p className="text-xs text-muted-foreground">
                  {availabilityOpen
                    ? 'Members can submit their available days.'
                    : 'Members cannot submit availability right now.'}
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant={availabilityOpen ? 'outline' : 'default'}
              onClick={() => setAvailabilityOpen(!availabilityOpen)}
            >
              {availabilityOpen ? 'Close window' : 'Open window'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Schedule generation */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">{MONTHS[nm]} {ny} Schedule</CardTitle>
            {hasSched ? <Badge variant="green">Live</Badge> : <Badge variant="amber">Not generated</Badge>}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-2 mb-4">
            {[
              { val: activeMembers.length, label: 'Active', sub: excludedFromSchedule.length ? `${excludedFromSchedule.length} excluded` : undefined },
              { val: submitted.length, label: 'Submitted avail.' },
              { val: activeMembers.length - submitted.length, label: 'Not submitted' },
            ].map(s => (
              <div key={s.label} className="bg-muted rounded-xl text-center py-3">
                <div className="text-2xl font-bold text-foreground">{s.val}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{s.label}</div>
                {s.sub && <div className="text-[10px] text-amber-600 mt-0.5">{s.sub}</div>}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => generateSchedule(ny, nm, false)}>
              <RefreshCw className="w-3.5 h-3.5" /> From availability
            </Button>
            <Button size="sm" variant="outline" onClick={() => generateSchedule(ny, nm, true)}>
              Round-robin
            </Button>
            {hasSched && (
              <Button size="sm" variant="destructive" onClick={() => clearSchedule(ny, nm)}>
                Clear schedule
              </Button>
            )}
          </div>

          {hasSched && (
            <div className="mt-3 text-sm text-green-800 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
              Schedule is live — members can view it.
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Schedule editor ───────────────────────────────────────── */}
      {hasSched && (
        <Card>
          <CardHeader className="pb-2">
            <button
              className="flex items-center justify-between w-full text-left"
              onClick={() => setShowEditor(v => !v)}
            >
              <CardTitle className="text-sm">Edit schedule days</CardTitle>
              {showEditor
                ? <ChevronUp className="w-4 h-4 text-muted-foreground" />
                : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
            </button>
            {!showEditor && (
              <CardDescription className="mt-0.5 text-xs">
                Click any day to reassign kitchen or washroom duties.
              </CardDescription>
            )}
          </CardHeader>

          {showEditor && (
            <CardContent className="pt-0">
              <div className="max-h-72 overflow-y-auto divide-y divide-border border border-border rounded-xl">
                {Array.from({ length: totalDays }, (_, i) => i + 1).map(d => {
                  const ds = sched[d]
                  const dow = new Date(ny, nm, d).getDay()
                  const isWDay = WASHROOM_DAYS_SET.has(dow)
                  return (
                    <button
                      key={d}
                      onClick={() => openDayEditor(d)}
                      className="w-full flex items-center gap-3 px-3 py-2 hover:bg-muted/60 transition-colors text-left"
                    >
                      <div className="w-9 shrink-0 text-center">
                        <div className="text-xs font-bold text-foreground">{d}</div>
                        <div className={`text-[10px] font-medium ${isWDay ? 'text-blue-500' : 'text-muted-foreground'}`}>
                          {DAY_LABELS[dow]}
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[11px] bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded font-medium">
                            K: {ds?.kitchen ?? '—'}
                          </span>
                          {isWDay && (ds?.washroom ?? []).map((n, i) => (
                            <span key={i} className="text-[11px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-medium">
                              W: {n}
                            </span>
                          ))}
                        </div>
                      </div>
                      <Pencil className="w-3 h-3 text-muted-foreground shrink-0" />
                    </button>
                  )
                })}
              </div>
              <p className="text-[11px] text-muted-foreground mt-2">
                <span className="inline-block w-2 h-2 rounded-sm bg-orange-100 border border-orange-300 mr-1" />K = kitchen&nbsp;&nbsp;
                <span className="inline-block w-2 h-2 rounded-sm bg-blue-100 border border-blue-300 mr-1" />W = washroom (Mon/Wed/Fri only)
              </p>
            </CardContent>
          )}
        </Card>
      )}

      {/* Day-edit dialog */}
      {editDay !== null && (() => {
        const dow = new Date(ny, nm, editDay).getDay()
        const isWDay = WASHROOM_DAYS_SET.has(dow)
        return (
          <Dialog open onOpenChange={() => setEditDay(null)}>
            <DialogContent className="max-w-sm">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Pencil className="w-4 h-4" />
                  Edit {DAY_LABELS[dow]} {MONTHS[nm]} {editDay}
                </DialogTitle>
                <DialogDescription>Override duty assignments for this day.</DialogDescription>
              </DialogHeader>

              <div className="space-y-3 py-1">
                {/* Kitchen */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground">Kitchen</label>
                  <select
                    value={draftKitchen}
                    onChange={e => setDraftKitchen(e.target.value)}
                    className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  >
                    <option value="">— unassigned —</option>
                    {memberNames.map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>

                {/* Washroom */}
                {isWDay && (
                  <>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground">Washroom — person 1</label>
                      <select
                        value={draftW0}
                        onChange={e => setDraftW0(e.target.value)}
                        className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                      >
                        <option value="">— unassigned —</option>
                        {memberNames.map(n => <option key={n} value={n}>{n}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground">Washroom — person 2</label>
                      <select
                        value={draftW1}
                        onChange={e => setDraftW1(e.target.value)}
                        className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                      >
                        <option value="">— unassigned —</option>
                        {memberNames.filter(n => n !== draftW0).map(n => <option key={n} value={n}>{n}</option>)}
                      </select>
                    </div>
                  </>
                )}
              </div>

              <DialogFooter className="gap-2 sm:gap-0">
                <Button variant="outline" onClick={() => setEditDay(null)}>Cancel</Button>
                <Button onClick={saveDayEdit}>Save day</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )
      })()}

      {/* Availability status per member */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm">Members & availability — {MONTHS[nm]}</CardTitle>
            <span className="text-xs text-muted-foreground">{submitted.length}/{activeMembers.length} submitted</span>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="divide-y divide-border">
            {members.map(u => {
              const weekdays: number[] = avail[u.id] || []
              const isExcluded = excludedFromSchedule.includes(u.id)
              return (
                <div key={u.id} className={`flex items-center gap-2 py-2.5 ${isExcluded ? 'opacity-50' : ''}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${isExcluded ? 'bg-red-100 text-red-600' : 'bg-primary/10 text-primary'}`}>
                    {u.name.slice(0, 2).toUpperCase()}
                  </div>
                  <span className="flex-1 text-sm text-foreground truncate">{u.name}</span>
                  {isExcluded ? (
                    <Badge variant="destructive" className="text-[10px] px-1.5 py-0">Excluded</Badge>
                  ) : weekdays.length > 0 ? (
                    <div className="flex gap-1 flex-wrap justify-end">
                      {weekdays.sort().map(dow => (
                        <span key={dow} className="text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium">
                          {WEEKDAY_LABELS[dow]}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <Badge variant="gray">Not submitted</Badge>
                  )}
                  {!isExcluded && (
                    <button
                      onClick={() => openEdit(u.id, u.name)}
                      title="Edit availability"
                      className="p-1.5 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    onClick={() => toggleScheduleExclusion(u.id)}
                    title={isExcluded ? 'Re-include in schedule' : 'Exclude from schedule'}
                    className={`p-1.5 rounded transition-colors shrink-0 ${
                      isExcluded
                        ? 'text-green-600 hover:text-green-700 hover:bg-green-50'
                        : 'text-muted-foreground hover:text-destructive hover:bg-destructive/10'
                    }`}
                  >
                    {isExcluded ? <UserCheck className="w-3.5 h-3.5" /> : <UserX className="w-3.5 h-3.5" />}
                  </button>
                </div>
              )
            })}
          </div>
          <div className="mt-3 space-y-1 px-0.5">
            <p className="text-xs text-muted-foreground">
              <span className="font-medium text-foreground">Not submitted</span> → auto-assigned to uncovered days (days nobody selected). Min 3 / max 4 duties per person per month.
            </p>
            <p className="text-xs text-muted-foreground">
              Use <UserX className="inline w-3 h-3 mx-0.5" /> to exclude a member from this month&apos;s schedule entirely.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Edit member availability dialog */}
      <Dialog open={editTarget !== null} onOpenChange={() => setEditTarget(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Pencil className="w-4 h-4" /> Edit availability — {editTarget?.name}
            </DialogTitle>
            <DialogDescription>
              Set the days of the week this member is available for {MONTHS[nm]} {ny}.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-4 gap-2 py-2">
            {AVAIL_WEEKDAYS.map(({ dow, short }) => {
              const selected = editWeekdays.includes(dow)
              return (
                <button
                  key={dow}
                  onClick={() => toggleEditDay(dow)}
                  className={`flex flex-col items-center justify-center gap-1 rounded-xl border-2 py-3 px-1 transition-all font-medium
                    ${selected
                      ? 'bg-primary border-primary text-primary-foreground shadow-md shadow-primary/20'
                      : 'bg-card border-border text-muted-foreground hover:border-primary/40 hover:text-foreground'
                    }`}
                >
                  <span className="text-xs font-bold">{short}</span>
                  {selected && <span className="text-[10px] opacity-80">✓</span>}
                </button>
              )
            })}
            <button
              onClick={() => setEditWeekdays([])}
              className="flex flex-col items-center justify-center gap-1 rounded-xl border-2 py-3 px-1 border-border text-muted-foreground hover:border-destructive/40 hover:text-destructive transition-all text-xs font-medium"
            >
              Clear
            </button>
          </div>
          <p className="text-xs text-muted-foreground">
            {editWeekdays.length === 0
              ? 'No days selected — will be treated as not submitted.'
              : `${editWeekdays.length} day${editWeekdays.length > 1 ? 's' : ''} selected.`}
          </p>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setEditTarget(null)}>Cancel</Button>
            <Button onClick={saveEdit}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

/* ─────────────────────────── Accuracy Tab ─────────────────────────── */
function AccuracyTab() {
  const users                = useStore(s => s.users)
  const availability         = useStore(s => s.availability)
  const schedule             = useStore(s => s.schedule)
  const excludedFromSchedule = useStore(s => s.excludedFromSchedule)

  const now = new Date()
  const nm  = (now.getMonth() + 1) % 12
  const ny  = now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear()
  const key = `${ny}-${nm}`

  const hasSched = !!schedule[key]

  const data = useMemo(() => {
    if (!hasSched) return null

    const sched    = schedule[key]
    const weekdayAvail = availability[key] || {}

    // Expand each submitter's weekday prefs into actual calendar dates
    const availDates: Record<number, number[]> = {}
    for (const [uid, wds] of Object.entries(weekdayAvail)) {
      availDates[Number(uid)] = expandWeekdays(wds, ny, nm)
    }

    // Active (scheduled) members only
    const active = users.filter(
      u => !(u.name === 'Admin' && u.username === 'admin') &&
           !excludedFromSchedule.includes(u.id)
    )

    const nonSubmitterIds = new Set(
      active.filter(u => !availDates[u.id] || availDates[u.id].length === 0).map(u => u.id)
    )

    type PersonRow = {
      id: number; name: string; isNonSub: boolean
      kitchen: number; kitchenMatch: number
      washroom: number; washroomMatch: number
      total: number
    }

    const rows: Record<number, PersonRow> = {}
    active.forEach(u => {
      rows[u.id] = {
        id: u.id, name: u.name, isNonSub: nonSubmitterIds.has(u.id),
        kitchen: 0, kitchenMatch: 0,
        washroom: 0, washroomMatch: 0,
        total: 0,
      }
    })

    let accurate = 0, conflict = 0, noAvail = 0

    for (let d = 1; d <= getDaysInMonth(ny, nm); d++) {
      const ds = sched[d]
      if (!ds) continue

      const assess = (name: string | null, isWashroom: boolean) => {
        if (!name) return
        const u = active.find(m => m.name === name)
        if (!u || !rows[u.id]) return
        const row = rows[u.id]
        isWashroom ? (row.washroom++) : (row.kitchen++)
        row.total++
        if (nonSubmitterIds.has(u.id)) {
          noAvail++
        } else if ((availDates[u.id] || []).includes(d)) {
          isWashroom ? (row.washroomMatch++) : (row.kitchenMatch++)
          accurate++
        } else {
          conflict++
        }
      }

      assess(ds.kitchen, false)
      ;(ds.washroom || []).forEach(n => assess(n, true))
    }

    const submitterAssignments = accurate + conflict
    const pct = submitterAssignments > 0
      ? Math.round((accurate / submitterAssignments) * 100)
      : noAvail > 0 ? 0 : 100   // all non-submitters → can't compute; flag 0

    const allNonSub = submitterAssignments === 0 && noAvail > 0

    const sorted = Object.values(rows).sort((a, b) => a.name.localeCompare(b.name))

    const dist = {
      under: sorted.filter(r => r.total < 3),
      ok:    sorted.filter(r => r.total >= 3 && r.total <= 4),
      over:  sorted.filter(r => r.total > 4),
    }

    return { sorted, accurate, conflict, noAvail, pct, allNonSub, dist, nonSubmitterIds }
  }, [schedule, availability, users, excludedFromSchedule, key, ny, nm, hasSched])

  if (!hasSched) {
    return (
      <Card>
        <CardContent className="pt-6 text-center py-10">
          <BarChart2 className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm font-medium text-foreground mb-1">No schedule yet</p>
          <p className="text-xs text-muted-foreground">
            Generate a schedule for {MONTHS[nm]} {ny} first, then come back here for the accuracy report.
          </p>
        </CardContent>
      </Card>
    )
  }

  if (!data) return null

  const { sorted, accurate, conflict, noAvail, pct, allNonSub, dist } = data

  // SVG donut: r=36, circumference ≈ 226
  const R = 36, C = 2 * Math.PI * R
  const filled = allNonSub ? 0 : (pct / 100) * C
  const meterColor = allNonSub ? '#94a3b8'
    : pct >= 90 ? '#22c55e' : pct >= 70 ? '#f59e0b' : '#ef4444'

  return (
    <div className="space-y-4">

      {/* ── Overall score ─────────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Schedule accuracy — {MONTHS[nm]} {ny}</CardTitle>
          <CardDescription>
            How well the generated schedule respects submitted availability.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-6">
            {/* Donut */}
            <div className="relative shrink-0 w-24 h-24">
              <svg width="96" height="96" viewBox="0 0 96 96" className="-rotate-90">
                <circle cx="48" cy="48" r={R} fill="none" stroke="#e2e8f0" strokeWidth="10" />
                <circle
                  cx="48" cy="48" r={R} fill="none"
                  stroke={meterColor} strokeWidth="10"
                  strokeDasharray={`${filled} ${C}`}
                  strokeLinecap="round"
                  style={{ transition: 'stroke-dasharray 0.6s ease' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-bold text-foreground leading-none">
                  {allNonSub ? 'N/A' : `${pct}%`}
                </span>
                <span className="text-[9px] text-muted-foreground mt-0.5">accuracy</span>
              </div>
            </div>

            {/* Breakdown pills */}
            <div className="flex flex-col gap-2 flex-1">
              <div className="flex items-center gap-2 text-sm">
                <span className="w-2.5 h-2.5 rounded-full bg-green-500 shrink-0" />
                <span className="text-foreground font-medium">{accurate}</span>
                <span className="text-muted-foreground text-xs">on available days</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 shrink-0" />
                <span className="text-foreground font-medium">{conflict}</span>
                <span className="text-muted-foreground text-xs">on unavailable days</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" />
                <span className="text-foreground font-medium">{noAvail}</span>
                <span className="text-muted-foreground text-xs">no availability (uncovered days)</span>
              </div>
              {allNonSub && (
                <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-1 mt-1">
                  No one submitted availability — accuracy cannot be computed.
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── Duty distribution ─────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2">
            Duty distribution
            <span className="text-xs font-normal text-muted-foreground">(target: 3–4 per person)</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0 space-y-2">
          {[
            {
              label: 'Compliant (3–4 duties)',
              members: dist.ok,
              color: 'bg-green-50 border-green-200 text-green-800',
              dot: 'bg-green-500',
            },
            {
              label: 'Under-assigned (< 3 duties)',
              members: dist.under,
              color: 'bg-amber-50 border-amber-200 text-amber-800',
              dot: 'bg-amber-400',
            },
            {
              label: 'Over-assigned (> 4 duties)',
              members: dist.over,
              color: 'bg-red-50 border-red-200 text-red-800',
              dot: 'bg-red-500',
            },
          ].map(({ label, members, color, dot }) => (
            <div key={label} className={`rounded-lg border px-3 py-2.5 ${color}`}>
              <div className="flex items-center gap-2 mb-1.5">
                <span className={`w-2 h-2 rounded-full shrink-0 ${dot}`} />
                <span className="text-xs font-semibold">{label}</span>
                <span className="ml-auto text-xs font-bold">{members.length}</span>
              </div>
              {members.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {members.map(m => (
                    <span key={m.id} className="text-[11px] px-1.5 py-0.5 rounded bg-white/60 font-medium">
                      {m.name} ({m.total})
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      {/* ── Per-person breakdown ──────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Per-person breakdown</CardTitle>
          <CardDescription className="text-[11px]">
            K = kitchen · W = washroom · Match = % assignments on available days
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="overflow-x-auto -mx-2 px-2">
          {/* Header row */}
          <div className="grid grid-cols-[1fr_auto_auto_auto_auto] gap-x-3 px-1 pb-1.5 border-b border-border text-[11px] text-muted-foreground font-medium min-w-[260px]">
            <span>Member</span>
            <span className="text-center">K</span>
            <span className="text-center">W</span>
            <span className="text-center">Total</span>
            <span className="text-center">Match</span>
          </div>

          <div className="divide-y divide-border min-w-[260px]">
            {sorted.map(row => {
              const totalMatched = row.kitchenMatch + row.washroomMatch
              const matchPct = !row.isNonSub && row.total > 0
                ? Math.round((totalMatched / row.total) * 100)
                : null

              const dutyBg = row.total < 3
                ? 'bg-amber-100 text-amber-700'
                : row.total > 4
                ? 'bg-red-100 text-red-700'
                : 'bg-green-100 text-green-700'

              const matchColor = matchPct === null
                ? 'text-muted-foreground'
                : matchPct === 100 ? 'text-green-600 font-semibold'
                : matchPct >= 75   ? 'text-amber-600 font-semibold'
                : 'text-red-600 font-semibold'

              return (
                <div
                  key={row.id}
                  className="grid grid-cols-[1fr_auto_auto_auto_auto] gap-x-3 items-center py-2.5 px-1"
                >
                  {/* Name */}
                  <div className="flex items-center gap-2 min-w-0">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${row.isNonSub ? 'bg-amber-100 text-amber-700' : 'bg-primary/10 text-primary'}`}>
                      {row.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-foreground truncate leading-tight">{row.name}</p>
                      {row.isNonSub && (
                        <p className="text-[10px] text-amber-600 leading-tight">no avail</p>
                      )}
                    </div>
                  </div>

                  {/* Kitchen */}
                  <div className="text-center">
                    {row.isNonSub ? (
                      <span className="text-xs text-muted-foreground">{row.kitchen}</span>
                    ) : (
                      <span className="text-xs text-foreground">
                        <span className={row.kitchenMatch < row.kitchen ? 'text-red-500' : 'text-green-600'}>{row.kitchenMatch}</span>
                        <span className="text-muted-foreground">/{row.kitchen}</span>
                      </span>
                    )}
                  </div>

                  {/* Washroom */}
                  <div className="text-center">
                    {row.isNonSub ? (
                      <span className="text-xs text-muted-foreground">{row.washroom}</span>
                    ) : (
                      <span className="text-xs text-foreground">
                        <span className={row.washroomMatch < row.washroom ? 'text-red-500' : 'text-green-600'}>{row.washroomMatch}</span>
                        <span className="text-muted-foreground">/{row.washroom}</span>
                      </span>
                    )}
                  </div>

                  {/* Total duty badge */}
                  <div className="flex justify-center">
                    <span className={`text-[11px] font-bold w-6 h-6 rounded-full flex items-center justify-center ${dutyBg}`}>
                      {row.total}
                    </span>
                  </div>

                  {/* Match % */}
                  <div className={`text-xs text-right ${matchColor}`}>
                    {matchPct !== null ? `${matchPct}%` : '—'}
                  </div>
                </div>
              )
            })}
          </div>

          </div>
          <p className="text-[11px] text-muted-foreground mt-3 px-1 pt-2 border-t border-border">
            <span className="inline-block w-2 h-2 rounded-full bg-amber-400 mr-1 align-middle" />
            <strong>no avail</strong> = member never submitted. Assigned to uncovered days (expected).
            K and W show matched/total for submitters.
          </p>
        </CardContent>
      </Card>

    </div>
  )
}

/* ─────────────────────────── Members Tab ─────────────────────────── */
function MembersTab() {
  const users        = useStore(s => s.users)
  const currentUser  = useStore(s => s.currentUser)
  const createMember = useStore(s => s.createMember)
  const deleteMember = useStore(s => s.deleteMember)
  const setAdminRole = useStore(s => s.setAdminRole)

  const [showCreate,   setShowCreate]   = useState(false)
  const [name,         setName]         = useState('')
  const [username,     setUsername]     = useState('')
  const [password,     setPassword]     = useState('')
  const [showPw,       setShowPw]       = useState(false)
  const [createError,  setCreateError]  = useState('')
  const [createSuccess,setCreateSuccess]= useState('')
  const [deleteTarget, setDeleteTarget] = useState<number | null>(null)
  const [roleTarget,   setRoleTarget]   = useState<{ id: number; name: string; promote: boolean } | null>(null)

  const allMembers = users.filter(u => !(u.name === 'Admin' && u.username === 'admin'))
  const sysAdmin   = users.find(u => u.name === 'Admin' && u.username === 'admin')

  function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setCreateError('')
    const result = createMember(name, username, password)
    if (!result.ok) { setCreateError(result.error || 'Failed.'); return }
    setCreateSuccess(`"${name.trim()}" created! They must set a password on first login.`)
    setName(''); setUsername(''); setPassword('')
    setTimeout(() => { setShowCreate(false); setCreateSuccess('') }, 2500)
  }

  function openCreate() {
    setName(''); setUsername(''); setPassword(''); setCreateError(''); setCreateSuccess('')
    setShowCreate(true)
  }

  function autoFillUsername() {
    if (name.trim() && !username) setUsername(name.trim().toLowerCase().replace(/\s+/g, ''))
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base">Members ({allMembers.length})</CardTitle>
              <CardDescription className="mt-0.5">Add members, assign admin roles, or remove accounts.</CardDescription>
            </div>
            <Button size="sm" onClick={openCreate}>
              <UserPlus className="w-3.5 h-3.5" /> Add member
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="divide-y divide-border">
            {allMembers.map(u => (
              <div key={u.id} className="flex items-center gap-2 sm:gap-3 py-3">
                <div className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${u.isAdmin ? 'bg-purple-100 text-purple-700' : 'bg-primary/10 text-primary'}`}>
                  {u.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{u.name}</p>
                  <p className="text-xs text-muted-foreground">@{u.username}</p>
                </div>
                <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                  {u.mustChangePassword && <Badge variant="amber" className="text-[10px] px-1.5 py-0">pw reset</Badge>}
                  {u.isAdmin && <Badge variant="purple" className="text-[10px] px-1.5 py-0">admin</Badge>}
                  {u.id !== currentUser?.id && (
                    <button
                      onClick={() => setRoleTarget({ id: u.id, name: u.name, promote: !u.isAdmin })}
                      title={u.isAdmin ? 'Remove admin role' : 'Make admin'}
                      className="p-1.5 rounded text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {u.isAdmin ? <ShieldOff className="w-3.5 h-3.5" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                    </button>
                  )}
                  {u.id !== currentUser?.id && (
                    <button
                      onClick={() => setDeleteTarget(u.id)}
                      className="p-1.5 rounded text-muted-foreground hover:text-destructive transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {sysAdmin && (
            <div className="mt-3 pt-3 border-t border-border">
              <div className="flex items-center gap-3 py-1">
                <div className="w-9 h-9 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center text-xs font-bold shrink-0">AD</div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">{sysAdmin.name}</p>
                  <p className="text-xs text-muted-foreground">@{sysAdmin.username} · System admin</p>
                </div>
                <Badge variant="purple">admin</Badge>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><UserPlus className="w-4 h-4" /> Add new member</DialogTitle>
            <DialogDescription>They will be required to set their own password on first login.</DialogDescription>
          </DialogHeader>
          {createSuccess ? (
            <div className="py-6 text-center">
              <CheckCircle2 className="w-10 h-10 text-green-600 mx-auto mb-2" />
              <p className="text-sm font-medium text-foreground">{createSuccess}</p>
            </div>
          ) : (
            <form onSubmit={handleCreate} className="space-y-4">
              {createError && (
                <div className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2">{createError}</div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="mn">Full name</Label>
                <Input id="mn" placeholder="e.g. Rahulbhai" value={name} onChange={e => setName(e.target.value)} onBlur={autoFillUsername} autoFocus />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mu">Username</Label>
                <Input id="mu" placeholder="e.g. rahulbhai" value={username} onChange={e => setUsername(e.target.value.toLowerCase())} autoCapitalize="none" />
                <p className="text-xs text-muted-foreground">Lowercase, no spaces. Used to sign in.</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mp">Temporary password</Label>
                <div className="relative">
                  <Input id="mp" type={showPw ? 'text' : 'password'} placeholder="Min. 4 characters" value={password} onChange={e => setPassword(e.target.value)} className="pr-10" />
                  <button type="button" className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" onClick={() => setShowPw(v => !v)}>
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-xs text-muted-foreground">Member must change this on first login.</p>
              </div>
              <DialogFooter className="gap-2 sm:gap-0">
                <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
                <Button type="submit">Create member</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Role confirm */}
      <Dialog open={roleTarget !== null} onOpenChange={() => setRoleTarget(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {roleTarget?.promote ? <ShieldCheck className="w-4 h-4 text-purple-600" /> : <ShieldOff className="w-4 h-4 text-amber-600" />}
              {roleTarget?.promote ? 'Grant admin role?' : 'Remove admin role?'}
            </DialogTitle>
            <DialogDescription>
              {roleTarget?.promote
                ? `${roleTarget?.name} will gain access to the Admin panel.`
                : `${roleTarget?.name} will lose admin access but can still use the app.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setRoleTarget(null)}>Cancel</Button>
            <Button onClick={() => { if (roleTarget) { setAdminRole(roleTarget.id, roleTarget.promote); setRoleTarget(null) } }}>
              {roleTarget?.promote ? 'Make admin' : 'Remove admin'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <Dialog open={deleteTarget !== null} onOpenChange={() => setDeleteTarget(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <ShieldAlert className="w-4 h-4" /> Remove member?
            </DialogTitle>
            <DialogDescription>
              {users.find(u => u.id === deleteTarget)?.name} will be removed and can no longer log in.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => { if (deleteTarget !== null) { deleteMember(deleteTarget); setDeleteTarget(null) } }}>
              Remove
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
