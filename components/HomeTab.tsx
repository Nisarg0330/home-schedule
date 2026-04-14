'use client'
import { useState } from 'react'
import { useStore } from '@/lib/store'
import {
  MONTHS, DAYS_OF_WEEK,
  getDaysInMonth, getFirstDayOfMonth,
  shorten, getBinDaysForMonth, getNextBinDays, BIN_CONFIG
} from '@/lib/utils'
import { Download, Loader2, ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

// ─── PDF calendar generation ──────────────────────────────────────────────────
async function downloadSchedulePdf(
  year: number,
  month: number,
  sched: Record<number, { kitchen: string | null; washroom: string[] | null }>,
) {
  const { default: jsPDF } = await import('jspdf')

  // Landscape A4: 297 × 210 mm
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  const PW = 297, PH = 210
  const MARGIN = 8
  const monthName = MONTHS[month]
  const total = getDaysInMonth(year, month)
  const firstDow = new Date(year, month, 1).getDay() // 0=Sun
  const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const WASHROOM_DOW = new Set([1, 3, 5])

  // Colours
  const PRIMARY   = [67,  97,  238] as const  // indigo
  const AMBER_BG  = [255, 251, 235] as const
  const AMBER_TXT = [120,  80,  10] as const
  const BLUE_BG   = [235, 243, 255] as const
  const BLUE_TXT  = [30,   80, 180] as const
  const WKND_BG   = [248, 248, 252] as const
  const GRAY_TXT  = [140, 140, 160] as const
  const WHITE     = [255, 255, 255] as const

  // ── Header bar ───────────────────────────────────────────────────────────
  const HEADER_H = 16
  doc.setFillColor(...PRIMARY)
  doc.rect(0, 0, PW, HEADER_H, 'F')
  doc.setTextColor(...WHITE)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(13)
  doc.text(`Home Schedule  —  ${monthName} ${year}`, MARGIN, 10.5)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.text(`Generated ${new Date().toLocaleDateString('en-CA')}`, PW - MARGIN, 10.5, { align: 'right' })

  // ── Day-of-week header row ───────────────────────────────────────────────
  const DOW_H = 8
  const gridTop = HEADER_H
  const colW = (PW - MARGIN * 2) / 7
  const startX = MARGIN

  DAY_LABELS.forEach((label, i) => {
    const x = startX + i * colW
    const isWknd = i === 0 || i === 6
    if (isWknd) {
      doc.setFillColor(200, 204, 240)
    } else {
      doc.setFillColor(...PRIMARY)
    }
    doc.rect(x, gridTop, colW, DOW_H, 'F')
    doc.setTextColor(...WHITE)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8)
    doc.text(label, x + colW / 2, gridTop + 5.2, { align: 'center' })
  })

  // ── Calendar grid ────────────────────────────────────────────────────────
  const totalCells = Math.ceil((firstDow + total) / 7) * 7
  const numRows = totalCells / 7
  const gridAreaTop = gridTop + DOW_H
  const gridAreaH = PH - gridAreaTop - MARGIN - 7  // leave room for legend
  const rowH = gridAreaH / numRows

  // Draw all cell backgrounds first, then borders, then text
  for (let cell = 0; cell < totalCells; cell++) {
    const d = cell - firstDow + 1
    const col = cell % 7
    const row = Math.floor(cell / 7)
    const x = startX + col * colW
    const y = gridAreaTop + row * rowH
    const isWknd = col === 0 || col === 6
    const isEmpty = d < 1 || d > total

    // Cell background
    if (isEmpty || isWknd) {
      doc.setFillColor(...WKND_BG)
    } else {
      doc.setFillColor(255, 255, 255)
    }
    doc.rect(x, y, colW, rowH, 'F')

    // Cell border
    doc.setDrawColor(220, 220, 230)
    doc.setLineWidth(0.2)
    doc.rect(x, y, colW, rowH, 'S')

    if (isEmpty || d < 1 || d > total) continue

    const ds = sched[d] || { kitchen: null, washroom: null }
    const dow = new Date(year, month, d).getDay()
    const isWashroomDay = WASHROOM_DOW.has(dow)

    // Day number
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    if (isWknd) {
      doc.setTextColor(...GRAY_TXT)
    } else {
      doc.setTextColor(...PRIMARY)
    }
    doc.text(String(d), x + 2, y + 4.5)

    let textY = y + 9.5
    const lineH = rowH < 28 ? 4.2 : 4.8
    const PAD = 1.5
    const labelW = colW - PAD * 2

    // Kitchen chip
    if (ds.kitchen) {
      doc.setFillColor(...AMBER_BG)
      doc.roundedRect(x + PAD, textY - 3, labelW, lineH, 1, 1, 'F')
      doc.setTextColor(...AMBER_TXT)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(6.5)
      const kName = shorten(ds.kitchen)
      doc.text(kName, x + PAD + labelW / 2, textY, { align: 'center', maxWidth: labelW - 1 })
      textY += lineH + 0.8
    }

    // Washroom chip (Mon/Wed/Fri only)
    if (isWashroomDay && ds.washroom && ds.washroom.length) {
      doc.setFillColor(...BLUE_BG)
      doc.roundedRect(x + PAD, textY - 3, labelW, lineH, 1, 1, 'F')
      doc.setTextColor(...BLUE_TXT)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(6)
      const wNames = ds.washroom.map(shorten).join(', ')
      doc.text(wNames, x + PAD + labelW / 2, textY, { align: 'center', maxWidth: labelW - 1 })
    }
  }

  // ── Legend ───────────────────────────────────────────────────────────────
  const legY = PH - MARGIN + 1
  doc.setFontSize(7)

  const swatchW = 14, swatchH = 3.5, gap = 3

  // Kitchen swatch
  let lx = MARGIN
  doc.setFillColor(...AMBER_BG)
  doc.roundedRect(lx, legY - 3, swatchW, swatchH, 0.8, 0.8, 'F')
  doc.setTextColor(...AMBER_TXT)
  doc.setFont('helvetica', 'bold')
  doc.text('Kitchen', lx + swatchW / 2, legY, { align: 'center' })

  // Washroom swatch
  lx += swatchW + gap
  doc.setFillColor(...BLUE_BG)
  doc.roundedRect(lx, legY - 3, swatchW + 4, swatchH, 0.8, 0.8, 'F')
  doc.setTextColor(...BLUE_TXT)
  doc.text('Washroom (Mon/Wed/Fri)', lx + (swatchW + 4) / 2, legY, { align: 'center' })

  // Right-aligned note
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(160, 160, 160)
  doc.text('Home Schedule App', PW - MARGIN, legY, { align: 'right' })

  doc.save(`schedule-${year}-${String(month + 1).padStart(2, '0')}.pdf`)
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function HomeTab() {
  const currentUser = useStore(s => s.currentUser)
  const schedule    = useStore(s => s.schedule)
  const [pdfLoading, setPdfLoading] = useState(false)

  const now        = new Date()
  const todayYear  = now.getFullYear()
  const todayMonth = now.getMonth()
  const today      = now.getDate()

  // Which month is being viewed (default: current month)
  const [viewYear,  setViewYear]  = useState(todayYear)
  const [viewMonth, setViewMonth] = useState(todayMonth)
  const isCurrentMonth = viewYear === todayYear && viewMonth === todayMonth

  function prevMonth() {
    if (viewMonth === 0) { setViewYear(y => y - 1); setViewMonth(11) }
    else setViewMonth(m => m - 1)
  }
  function nextMonth() {
    if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0) }
    else setViewMonth(m => m + 1)
  }

  const key      = `${viewYear}-${viewMonth}`
  const sched    = schedule[key] || {}
  const hasSched = Object.keys(sched).length > 0
  const total    = getDaysInMonth(viewYear, viewMonth)
  const firstDay = getFirstDayOfMonth(viewYear, viewMonth)
  const binDays  = getBinDaysForMonth(viewYear, viewMonth)
  const myName   = currentUser?.name || ''

  // Upcoming duties — only relevant for the current month
  const myUpcoming: { d: number; t: string }[] = []
  if (hasSched && isCurrentMonth) {
    for (let d = today; d <= total; d++) {
      const ds = sched[d]
      if (!ds) continue
      if (ds.kitchen === myName) myUpcoming.push({ d, t: 'kitchen' })
      if (ds.washroom?.includes(myName)) myUpcoming.push({ d, t: 'washroom' })
    }
  }

  // Bin widget only on current month
  const nextBins = isCurrentMonth ? getNextBinDays(todayYear, todayMonth, today) : null

  async function handleDownload() {
    setPdfLoading(true)
    try { await downloadSchedulePdf(viewYear, viewMonth, sched) }
    finally { setPdfLoading(false) }
  }

  return (
    <div>
      {/* Upcoming duties — current month only */}
      {myUpcoming.length > 0 && (
        <div className="surf mb-3">
          <h3 className="text-sm font-semibold text-gray-700 mb-2">Your upcoming duties</h3>
          <div className="flex gap-2 flex-wrap">
            {myUpcoming.slice(0, 5).map((x, i) => (
              <div key={i} className={`flex items-center gap-1.5 rounded-xl px-3 py-2 ${x.t === 'kitchen' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'}`}>
                <span className="text-xs font-semibold">{x.t === 'kitchen' ? 'Kitchen' : 'Washroom'}</span>
                <span className="text-xs font-bold">{MONTHS[viewMonth].slice(0, 3)} {x.d}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bin collection — current month only */}
      {nextBins && (
        <div className="surf mb-3">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Next bin collection</h3>
          <div className="grid grid-cols-3 gap-2">
            {(Object.entries(BIN_CONFIG) as [string, typeof BIN_CONFIG.blue][]).map(([type, cfg]) => (
              <div key={type} className={`rounded-xl p-3 text-center ${cfg.color}`}>
                <div className="text-xs font-semibold">{cfg.label}</div>
                <div className="text-sm font-bold mt-0.5">{nextBins[type]}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Calendar card */}
      <div className="card !px-2 !py-3 sm:!p-4">
        {/* Month navigator */}
        <div className="flex items-center justify-between mb-3 px-1">
          <div className="flex items-center gap-0.5">
            <button
              onClick={prevMonth}
              className="w-9 h-9 flex items-center justify-center rounded-lg active:bg-muted transition-colors text-muted-foreground"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 px-1">
              <h2 className="text-base font-semibold text-gray-900">{MONTHS[viewMonth]} {viewYear}</h2>
              {hasSched
                ? <span className="badge badge-green text-[10px]">Live</span>
                : <span className="badge badge-amber text-[10px]">Pending</span>}
            </div>
            <button
              onClick={nextMonth}
              className="w-9 h-9 flex items-center justify-center rounded-lg active:bg-muted transition-colors text-muted-foreground"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            {!isCurrentMonth && (
              <button
                onClick={() => { setViewYear(todayYear); setViewMonth(todayMonth) }}
                className="text-xs text-primary font-medium"
              >
                Today
              </button>
            )}
            {hasSched && (
              <Button size="sm" variant="outline" onClick={handleDownload} disabled={pdfLoading} className="text-xs h-8 gap-1.5">
                {pdfLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Download className="w-3 h-3" />}
                PDF
              </Button>
            )}
          </div>
        </div>

        {!hasSched && (
          <div className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 mb-3 mx-1">
            {isCurrentMonth
              ? 'Schedule not published yet — auto-generated on the second-to-last day of the month.'
              : `No schedule for ${MONTHS[viewMonth]} ${viewYear}.`}
          </div>
        )}

        {/* Day-of-week headers — 2-letter on mobile (Su/Mo/Tu…), 3-letter on sm+ */}
        <div className="grid grid-cols-7 gap-0.5 mb-0.5">
          {DAYS_OF_WEEK.map(d => (
            <div key={d} className="text-[10px] sm:text-[11px] text-gray-400 text-center font-semibold py-1 select-none">
              <span className="sm:hidden">{d.slice(0, 2)}</span>
              <span className="hidden sm:inline">{d}</span>
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        <div className="grid grid-cols-7 gap-0.5">
          {Array(firstDay).fill(null).map((_, i) => <div key={`e${i}`} />)}
          {Array.from({ length: total }, (_, i) => {
            const d = i + 1
            const ds = hasSched ? (sched[d] || { kitchen: null, washroom: null }) : { kitchen: null, washroom: null }
            const isToday = isCurrentMonth && d === today
            const isMeK = ds.kitchen === myName
            const isMeW = ds.washroom?.includes(myName)
            const bins = binDays[d] || []
            const myDuty = isMeK || isMeW

            return (
              <div
                key={d}
                className={`rounded border flex flex-col gap-[2px] p-1 sm:p-1.5 min-h-[66px] sm:min-h-[80px]
                  ${isToday ? 'border-blue-400 bg-blue-50' : 'border-gray-100 bg-white'}
                  ${myDuty ? 'ring-2 ring-blue-400 ring-inset' : ''}`}
              >
                {/* Day number */}
                <span className={`text-[11px] sm:text-xs font-bold leading-none ${isToday ? 'text-blue-600' : 'text-gray-500'}`}>
                  {d}
                </span>

                {/* Kitchen chip — name truncated to 5 chars on mobile */}
                {ds.kitchen && (
                  <span className="truncate rounded-[3px] px-0.5 leading-snug bg-amber-100 text-amber-800 font-semibold text-[9px] sm:text-[10px]">
                    {shorten(ds.kitchen).slice(0, 5)}
                  </span>
                )}

                {/* Washroom chip — initials joined with + */}
                {ds.washroom && ds.washroom.length > 0 && (
                  <span className="truncate rounded-[3px] px-0.5 leading-snug bg-blue-100 text-blue-800 font-semibold text-[9px] sm:text-[10px]">
                    {ds.washroom.map(n => shorten(n).slice(0, 4)).join('+')}
                  </span>
                )}

                {/* Bin chips */}
                {bins.map(b => (
                  <span key={b} className={`truncate rounded-[3px] px-0.5 leading-snug font-semibold text-[9px] sm:text-[10px] ${BIN_CONFIG[b as keyof typeof BIN_CONFIG].color}`}>
                    {BIN_CONFIG[b as keyof typeof BIN_CONFIG].label.slice(0, 4)}
                  </span>
                ))}
              </div>
            )
          })}
        </div>

        {/* Legend */}
        <div className="flex gap-3 mt-3 px-0.5 flex-wrap">
          <span className="flex items-center gap-1 text-xs text-gray-500">
            <span className="w-3 h-3 rounded-sm bg-amber-100 border border-amber-200 shrink-0" />Kitchen
          </span>
          <span className="flex items-center gap-1 text-xs text-gray-500">
            <span className="w-3 h-3 rounded-sm bg-blue-100 border border-blue-200 shrink-0" />Washroom
          </span>
          <span className="flex items-center gap-1 text-xs text-gray-500">
            <span className="w-3 h-3 rounded-sm ring-2 ring-blue-400 ring-inset shrink-0" />Your duty
          </span>
        </div>
      </div>
    </div>
  )
}
