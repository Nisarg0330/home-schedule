'use client'
import { useState } from 'react'
import { useStore } from '@/lib/store'
import { MONTHS } from '@/lib/utils'

export default function SwapsTab() {
  const currentUser = useStore(s => s.currentUser)
  const schedule = useStore(s => s.schedule)
  const swaps = useStore(s => s.swaps)
  const users = useStore(s => s.users)
  const sendSwap = useStore(s => s.sendSwap)
  const respondSwap = useStore(s => s.respondSwap)

  const [selDuty, setSelDuty] = useState('')
  const [selWho, setSelWho] = useState('')
  const [note, setNote] = useState('')
  const [sent, setSent] = useState(false)

  const now = new Date()
  const y = now.getFullYear(), m = now.getMonth(), tod = now.getDate()
  const key = `${y}-${m}`
  const sched = schedule[key] || {}
  const hasSched = Object.keys(sched).length > 0
  const total = new Date(y, m + 1, 0).getDate()
  const myName = currentUser?.name || ''

  const myDutyDays: { d: number; t: 'kitchen' | 'washroom'; label: string }[] = []
  if (hasSched) {
    for (let d = tod; d <= total; d++) {
      const ds = sched[d]
      if (!ds) continue
      if (ds.kitchen === myName) myDutyDays.push({ d, t: 'kitchen', label: `${MONTHS[m].slice(0,3)} ${d} — Kitchen` })
      if (ds.washroom?.includes(myName)) myDutyDays.push({ d, t: 'washroom', label: `${MONTHS[m].slice(0,3)} ${d} — Washroom` })
    }
  }

  const incoming = swaps.filter(s => s.toId === currentUser?.id && s.status === 'pending')
  const outgoing = swaps.filter(s => s.fromId === currentUser?.id)
  const others = users.filter(u => u.id !== currentUser?.id && u.name !== 'Admin')

  function handleSend() {
    if (!selDuty || !selWho) return
    const [d, t] = selDuty.split('|')
    sendSwap(parseInt(d), t as 'kitchen' | 'washroom', parseInt(selWho), note, key)
    setSent(true)
    setSelDuty('')
    setSelWho('')
    setNote('')
    setTimeout(() => setSent(false), 3000)
  }

  return (
    <div>
      <div className="card">
        <h2 className="text-base font-semibold text-gray-900 mb-3">Request a swap</h2>
        {!hasSched ? (
          <div className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
            Schedule not published yet. Swaps open once the schedule is live.
          </div>
        ) : (
          <>
            {sent && (
              <div className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-xl px-3 py-2 mb-3">
                Swap request sent!
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
              <div>
                <label className="label">My duty to swap</label>
                <select className="input" value={selDuty} onChange={e => setSelDuty(e.target.value)}>
                  <option value="">Select duty...</option>
                  {myDutyDays.map(x => (
                    <option key={`${x.d}-${x.t}`} value={`${x.d}|${x.t}`}>{x.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Swap with</label>
                <select className="input" value={selWho} onChange={e => setSelWho(e.target.value)}>
                  <option value="">Select member...</option>
                  {others.map(u => (
                    <option key={u.id} value={u.id}>{u.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mb-3">
              <label className="label">Message (optional)</label>
              <textarea
                className="input"
                placeholder="e.g. I have an appointment that day..."
                value={note}
                onChange={e => setNote(e.target.value)}
                rows={2}
              />
            </div>
            <button className="btn btn-primary" onClick={handleSend} disabled={!selDuty || !selWho}>
              Send swap request
            </button>
          </>
        )}
      </div>

      {incoming.length > 0 && (
        <div className="card">
          <h2 className="text-base font-semibold text-gray-900 mb-3">
            Incoming requests <span className="badge badge-red ml-1">{incoming.length} pending</span>
          </h2>
          <div className="divide-y divide-gray-100">
            {incoming.map(s => (
              <div key={s.id} className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-3 py-3">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold flex-shrink-0">
                    {s.fromName.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900">{s.fromName} wants to swap</p>
                    <p className="text-xs text-gray-500 truncate">{s.dutyLabel} · {s.note || 'No message'}</p>
                  </div>
                </div>
                <div className="flex gap-1.5 sm:flex-shrink-0 pl-11 sm:pl-0">
                  <button className="btn btn-success btn-sm" onClick={() => respondSwap(s.id, 'accepted')}>Accept</button>
                  <button className="btn btn-danger btn-sm" onClick={() => respondSwap(s.id, 'declined')}>Decline</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {outgoing.length > 0 && (
        <div className="card">
          <h2 className="text-base font-semibold text-gray-900 mb-3">My sent requests</h2>
          <div className="divide-y divide-gray-100">
            {outgoing.map(s => (
              <div key={s.id} className="flex items-center gap-3 py-3">
                <div className="flex-1">
                  <p className="text-sm text-gray-800">To <strong>{s.toName}</strong> — {s.dutyLabel}</p>
                  {s.note && <p className="text-xs text-gray-500 mt-0.5">{s.note}</p>}
                </div>
                <span className={`badge ${s.status === 'pending' ? 'badge-amber' : s.status === 'accepted' ? 'badge-green' : 'badge-red'}`}>
                  {s.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
