import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface User {
  id: number
  name: string
  username: string
  password: string
  isAdmin: boolean
  phone: string
  mustChangePassword: boolean
}

export interface DaySchedule {
  kitchen: string | null
  washroom: string[] | null
}

export interface SwapRequest {
  id: number
  fromId: number
  fromName: string
  toId: number
  toName: string
  day: number
  type: 'kitchen' | 'washroom'
  dutyLabel: string
  note: string
  status: 'pending' | 'accepted' | 'declined'
  monthKey: string
}

export interface Post {
  id: number
  author: string
  title: string
  body: string
  ts: number
  pinned: boolean
}

export interface Notification {
  id: number
  userId?: number
  msg: string
  type: 'schedule' | 'swap' | 'info'
  read: boolean
  ts: number
}

interface AppState {
  currentUser: User | null
  users: User[]
  // availability[monthKey][userId] = weekday numbers selected (0=Sun … 6=Sat)
  availability: Record<string, Record<number, number[]>>
  availabilityOpen: boolean
  schedule: Record<string, Record<number, DaySchedule>>
  excludedFromSchedule: number[]
  swaps: SwapRequest[]
  posts: Post[]
  notifications: Notification[]

  login: (username: string, password: string) => boolean
  logout: () => void
  updatePhone: (phone: string) => void
  changePassword: (newPass: string) => void

  createMember: (name: string, username: string, password: string) => { ok: boolean; error?: string }
  deleteMember: (id: number) => void
  setAdminRole: (id: number, isAdmin: boolean) => void

  // weekday = 0–6 (Sun–Sat)
  toggleWeekday: (year: number, month: number, weekday: number) => void
  selectAllWeekdays: (year: number, month: number) => void
  clearWeekdays: (year: number, month: number) => void
  adminSetMemberWeekdays: (userId: number, year: number, month: number, weekdays: number[]) => void

  setAvailabilityOpen: (open: boolean) => void
  toggleScheduleExclusion: (userId: number) => void

  generateSchedule: (year: number, month: number, ignoreAvail?: boolean) => void
  patchScheduleDay: (year: number, month: number, day: number, patch: Partial<DaySchedule>) => void
  clearSchedule: (year: number, month: number) => void

  sendSwap: (day: number, type: 'kitchen' | 'washroom', toId: number, note: string, monthKey: string) => void
  respondSwap: (id: number, status: 'accepted' | 'declined') => void

  addPost: (title: string, body: string) => void
  deletePost: (id: number) => void

  markNotifsRead: (userId: number) => void
  addNotification: (msg: string, type: Notification['type'], userId?: number) => void
}

const MEMBERS = [
  'Nikunjbhai','Bhakteshbhai','Ombhai','Hetbhai','Mahinbhai',
  'Nisargbhai','Tirthbhai','Keyurbhai','Divybhai','Nandbhai',
  'Kevalbhai','Kevinbhai','OPbhai','Vaisvikbhai','Deepbhai'
]

const WASHROOM_DAYS = [1, 3, 5] // Mon, Wed, Fri

function buildInitialUsers(): User[] {
  const users: User[] = MEMBERS.map((name, i) => ({
    id: i + 1,
    name,
    username: name.toLowerCase(),
    password: '1234',
    isAdmin: i === 0,
    phone: '',
    mustChangePassword: false,
  }))
  users.push({ id: 99, name: 'Admin', username: 'admin', password: 'admin123', isAdmin: true, phone: '', mustChangePassword: false })
  return users
}

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate()
}

// Returns a number representing the Monday that starts the ISO week of the given date
function getWeekKey(year: number, month: number, day: number): number {
  const date = new Date(year, month, day)
  const dow = date.getDay() // 0=Sun … 6=Sat
  const monday = new Date(date)
  monday.setDate(date.getDate() - (dow === 0 ? 6 : dow - 1))
  return monday.getTime()
}

// Expand weekday selections into the actual calendar dates for a given month
function expandWeekdays(weekdays: number[], year: number, month: number): number[] {
  const total = getDaysInMonth(year, month)
  const dates: number[] = []
  for (let d = 1; d <= total; d++) {
    const dow = new Date(year, month, d).getDay()
    if (weekdays.includes(dow)) dates.push(d)
  }
  return dates
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      currentUser: null,
      users: buildInitialUsers(),
      availability: {},
      availabilityOpen: false,
      schedule: {},
      excludedFromSchedule: [],
      swaps: [],
      posts: [
        {
          id: 1,
          author: 'Nikunjbhai',
          title: 'Hari Sumiran — April 26',
          body: 'Please note Hari Sumiran is on April 26. Everyone is expected to attend.',
          ts: Date.now() - 86400000,
          pinned: true,
        }
      ],
      notifications: [],

      login: (username, password) => {
        const user = get().users.find(u => u.username === username.toLowerCase() && u.password === password)
        if (user) { set({ currentUser: user }); return true }
        return false
      },

      logout: () => set({ currentUser: null }),

      updatePhone: (phone) => {
        const { currentUser, users } = get()
        if (!currentUser) return
        const updated = users.map(u => u.id === currentUser.id ? { ...u, phone } : u)
        set({ users: updated, currentUser: { ...currentUser, phone } })
      },

      changePassword: (newPass) => {
        const { currentUser, users } = get()
        if (!currentUser) return
        const updated = users.map(u =>
          u.id === currentUser.id ? { ...u, password: newPass, mustChangePassword: false } : u
        )
        set({ users: updated, currentUser: { ...currentUser, password: newPass, mustChangePassword: false } })
      },

      createMember: (name, username, password) => {
        const { users } = get()
        const uname = username.trim().toLowerCase()
        if (!name.trim() || !uname || !password.trim()) return { ok: false, error: 'All fields are required.' }
        if (password.length < 4) return { ok: false, error: 'Password must be at least 4 characters.' }
        if (users.find(u => u.username === uname)) return { ok: false, error: `Username "${uname}" is already taken.` }
        const maxId = Math.max(...users.map(u => u.id), 0)
        const newUser: User = { id: maxId + 1, name: name.trim(), username: uname, password: password.trim(), isAdmin: false, phone: '', mustChangePassword: true }
        set({ users: [...users, newUser] })
        return { ok: true }
      },

      deleteMember: (id) => {
        const { users, currentUser } = get()
        if (currentUser?.id === id) return
        set({ users: users.filter(u => u.id !== id) })
      },

      setAdminRole: (id, isAdmin) => {
        const { users, currentUser } = get()
        if (currentUser?.id === id && !isAdmin) return
        set({ users: users.map(u => u.id === id ? { ...u, isAdmin } : u) })
      },

      toggleWeekday: (year, month, weekday) => {
        const key = `${year}-${month}`
        const { availability, currentUser } = get()
        if (!currentUser) return
        const monthAvail = { ...(availability[key] || {}) }
        const userDays = [...(monthAvail[currentUser.id] || [])]
        const idx = userDays.indexOf(weekday)
        if (idx === -1) userDays.push(weekday)
        else userDays.splice(idx, 1)
        monthAvail[currentUser.id] = userDays
        set({ availability: { ...availability, [key]: monthAvail } })
      },

      selectAllWeekdays: (year, month) => {
        const key = `${year}-${month}`
        const { availability, currentUser } = get()
        if (!currentUser) return
        const monthAvail = { ...(availability[key] || {}) }
        monthAvail[currentUser.id] = [0, 1, 2, 3, 4, 5, 6]
        set({ availability: { ...availability, [key]: monthAvail } })
      },

      clearWeekdays: (year, month) => {
        const key = `${year}-${month}`
        const { availability, currentUser } = get()
        if (!currentUser) return
        const monthAvail = { ...(availability[key] || {}) }
        monthAvail[currentUser.id] = []
        set({ availability: { ...availability, [key]: monthAvail } })
      },

      adminSetMemberWeekdays: (userId, year, month, weekdays) => {
        const key = `${year}-${month}`
        const { availability } = get()
        const monthAvail = { ...(availability[key] || {}) }
        monthAvail[userId] = weekdays
        set({ availability: { ...availability, [key]: monthAvail } })
      },

      setAvailabilityOpen: (open) => set({ availabilityOpen: open }),

      toggleScheduleExclusion: (userId) => {
        set(state => ({
          excludedFromSchedule: state.excludedFromSchedule.includes(userId)
            ? state.excludedFromSchedule.filter(id => id !== userId)
            : [...state.excludedFromSchedule, userId],
        }))
      },

      generateSchedule: (year, month, ignoreAvail = false) => {
        const { users, availability, excludedFromSchedule } = get()
        const key = `${year}-${month}`
        const weekdayAvail = ignoreAvail ? {} : (availability[key] || {})

        // Expand each member's weekday selections into actual calendar dates
        const avail: Record<number, number[]> = {}
        if (!ignoreAvail) {
          for (const [uid, weekdays] of Object.entries(weekdayAvail)) {
            avail[Number(uid)] = expandWeekdays(weekdays, year, month)
          }
        }

        // Active members: exclude system admin + admin-excluded members
        const members = users
          .filter(u => !(u.name === 'Admin' && u.username === 'admin'))
          .filter(u => !excludedFromSchedule.includes(u.id))

        const total = getDaysInMonth(year, month)
        const sched: Record<number, DaySchedule> = {}
        for (let d = 1; d <= total; d++) sched[d] = { kitchen: null, washroom: null }

        // Non-submitters = active members who gave NO availability at all
        const nonSubmitters = ignoreAvail
          ? []
          : members.filter(u => !avail[u.id] || avail[u.id].length === 0)

        // Combined duty count (kitchen + washroom), max 4 per month per person
        const totalCount: Record<number, number> = {}
        const kitchenWeeks: Record<number, Set<number>> = {}
        const washroomWeeks: Record<number, Set<number>> = {}
        const memberOrder: Record<number, number> = {}
        members.forEach((u, i) => {
          totalCount[u.id] = 0
          kitchenWeeks[u.id] = new Set()
          washroomWeeks[u.id] = new Set()
          memberOrder[u.id] = i
        })

        const MAX_DUTIES = 4

        /**
         * Pick the best candidate from `preferred`, falling back to all `members`.
         * Respects:
         *  - max-duties cap (MAX_DUTIES total per month) — returns undefined when
         *    all candidates in a pool are at cap, so the ?? chain actually advances
         *  - weekly cap (weekSets: max 1 of this duty type per week per person)
         *  - excludeIds: skip these IDs entirely
         */
        const pickOne = (
          preferred: User[],
          weekSets: Record<number, Set<number>>,
          weekKey: number,
          excludeIds: Set<number>
        ): User => {
          const best = (pool: User[], overflow: boolean): User | undefined => {
            const elig = pool.filter(u => !excludeIds.has(u.id))
            if (!elig.length) return undefined
            const underCap = elig.filter(u => totalCount[u.id] < MAX_DUTIES)
            // If cap-respecting and nobody is under cap → refuse, let ?? try next pool
            if (!overflow && !underCap.length) return undefined
            const candidates = underCap.length ? underCap : elig
            const noWeek     = candidates.filter(u => !weekSets[u.id].has(weekKey))
            const final      = noWeek.length ? noWeek : candidates   // relax week cap last
            return [...final].sort((a, b) =>
              totalCount[a.id] !== totalCount[b.id]
                ? totalCount[a.id] - totalCount[b.id]
                : memberOrder[a.id] - memberOrder[b.id]
            )[0]
          }
          // 1. Preferred pool, within cap
          // 2. All members, within cap  (expands scope before overflowing)
          // 3. All members, overflow allowed (only when literally everyone is at cap)
          return best(preferred, false) ?? best(members, false) ?? best(members, true)!
        }

        // ── Kitchen: every calendar day ──────────────────────────────────────
        for (let d = 1; d <= total; d++) {
          const weekKey = getWeekKey(year, month, d)
          const avU = ignoreAvail ? members : members.filter(u => (avail[u.id] || []).includes(d))
          // Uncovered day = no submitted member selected this day
          const isUncovered = !ignoreAvail && avU.length === 0

          // Primary pool:
          //   covered  → available submitted members
          //   uncovered → non-submitters (they get the "penalty" days)
          const preferred = isUncovered
            ? (nonSubmitters.length ? nonSubmitters : members)
            : (ignoreAvail ? members : avU)

          const picked = pickOne(preferred, kitchenWeeks, weekKey, new Set())
          sched[d].kitchen = picked.name
          totalCount[picked.id]++
          kitchenWeeks[picked.id].add(weekKey)
        }

        // ── Washroom: Mon / Wed / Fri — 2 people, not the kitchen person ────
        for (let d = 1; d <= total; d++) {
          const dow = new Date(year, month, d).getDay()
          if (!WASHROOM_DAYS.includes(dow)) continue

          const weekKey = getWeekKey(year, month, d)
          const avU = ignoreAvail ? members : members.filter(u => (avail[u.id] || []).includes(d))
          const isUncovered = !ignoreAvail && avU.length === 0
          const kitchenId = members.find(u => u.name === sched[d].kitchen)?.id

          const preferred = isUncovered
            ? (nonSubmitters.length ? nonSubmitters : members)
            : (ignoreAvail ? members : avU)

          const excl1 = new Set<number>(kitchenId !== undefined ? [kitchenId] : [])
          const p1 = pickOne(preferred, washroomWeeks, weekKey, excl1)

          const excl2 = new Set<number>([...excl1, p1.id])
          const p2 = pickOne(preferred, washroomWeeks, weekKey, excl2)

          sched[d].washroom = [p1.name, p2.name]
          totalCount[p1.id]++
          totalCount[p2.id]++
          washroomWeeks[p1.id].add(weekKey)
          washroomWeeks[p2.id].add(weekKey)
        }

        set(state => ({ schedule: { ...state.schedule, [key]: sched } }))
      },

      patchScheduleDay: (year, month, day, patch) => {
        const key = `${year}-${month}`
        set(state => {
          const monthSched = { ...(state.schedule[key] || {}) }
          monthSched[day] = { ...(monthSched[day] ?? { kitchen: null, washroom: null }), ...patch }
          return { schedule: { ...state.schedule, [key]: monthSched } }
        })
      },

      clearSchedule: (year, month) => {
        const key = `${year}-${month}`
        set(state => {
          const s = { ...state.schedule }
          delete s[key]
          return { schedule: s }
        })
      },

      sendSwap: (day, type, toId, note, monthKey) => {
        const { currentUser, users } = get()
        if (!currentUser) return
        const toUser = users.find(u => u.id === toId)
        if (!toUser) return
        const [, m] = monthKey.split('-').map(Number)
        const MS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
        const swap: SwapRequest = {
          id: Date.now(), fromId: currentUser.id, fromName: currentUser.name,
          toId, toName: toUser.name, day, type,
          dutyLabel: `${MS[m]} ${day} — ${type}`, note, status: 'pending', monthKey,
        }
        const notif: Notification = {
          id: Date.now() + 1, userId: toId,
          msg: `${currentUser.name} wants to swap ${MS[m]} ${day} ${type} with you`,
          type: 'swap', read: false, ts: Date.now(),
        }
        set(state => ({ swaps: [...state.swaps, swap], notifications: [notif, ...state.notifications] }))
      },

      respondSwap: (id, status) => {
        const { currentUser } = get()
        if (!currentUser) return
        set(state => {
          const swaps = state.swaps.map(s => s.id === id ? { ...s, status } : s)
          const sw = state.swaps.find(s => s.id === id)
          const notif: Notification = {
            id: Date.now(), userId: sw?.fromId,
            msg: `${currentUser.name} ${status} your swap request for ${sw?.dutyLabel}`,
            type: 'swap', read: false, ts: Date.now(),
          }
          return { swaps, notifications: [notif, ...state.notifications] }
        })
      },

      addPost: (title, body) => {
        const { currentUser } = get()
        if (!currentUser) return
        set(state => ({ posts: [{ id: Date.now(), author: currentUser.name, title, body, ts: Date.now(), pinned: false }, ...state.posts] }))
      },

      deletePost: (id) => set(state => ({ posts: state.posts.filter(p => p.id !== id) })),

      markNotifsRead: (userId) => {
        set(state => ({
          notifications: state.notifications.map(n =>
            (!n.userId || n.userId === userId) ? { ...n, read: true } : n
          )
        }))
      },

      addNotification: (msg, type, userId) => {
        const notif: Notification = { id: Date.now(), msg, type, read: false, ts: Date.now(), userId }
        set(state => ({ notifications: [notif, ...state.notifications].slice(0, 100) }))
      },
    }),
    {
      name: 'home-schedule-v5',
      onRehydrateStorage: () => (state) => {
        if (!state) return
        state.users = state.users.map(u =>
          u.mustChangePassword === undefined ? { ...u, mustChangePassword: false } : u
        )
        if (!state.excludedFromSchedule) state.excludedFromSchedule = []
      },
    }
  )
)
