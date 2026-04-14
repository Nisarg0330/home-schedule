'use client'
import { useState, useEffect } from 'react'
import { useStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import BottomNav from '@/components/BottomNav'
import HomeTab from '@/components/HomeTab'
import AvailabilityTab from '@/components/AvailabilityTab'
import SwapsTab from '@/components/SwapsTab'
import BoardTab from '@/components/BoardTab'
import NotificationsTab from '@/components/NotificationsTab'
import SettingsTab from '@/components/SettingsTab'
import AdminTab from '@/components/AdminTab'
import LoginPage from '@/components/LoginPage'
import ForcePasswordChange from '@/components/ForcePasswordChange'
import {
  Home, Calendar, ArrowLeftRight, FileText,
  Bell, Settings, Shield, LogOut,
} from 'lucide-react'

type Tab = 'home' | 'availability' | 'swaps' | 'board' | 'notifications' | 'settings' | 'admin'

export default function AppShell() {
  const currentUser = useStore(s => s.currentUser)
  const logout = useStore(s => s.logout)
  const notifications = useStore(s => s.notifications)
  const swaps = useStore(s => s.swaps)
  const [tab, setTab] = useState<Tab>('home')

  // Auto-generate schedule on the second-to-last day of the month
  useEffect(() => {
    const now = new Date()
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
    const isSecondToLast = now.getDate() === daysInMonth - 1
    if (!isSecondToLast) return
    const nm = (now.getMonth() + 1) % 12
    const ny = now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear()
    const key = `${ny}-${nm}`
    const state = useStore.getState()
    if (!state.schedule[key]) {
      state.generateSchedule(ny, nm, false)
      state.setAvailabilityOpen(false)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (!currentUser) return <LoginPage />
  if (currentUser.mustChangePassword) return <ForcePasswordChange />

  const unread = notifications.filter(n => !n.read && (!n.userId || n.userId === currentUser.id)).length
  const pendingSwaps = swaps.filter(sw => sw.toId === currentUser.id && sw.status === 'pending').length
  const totalBadge = unread + pendingSwaps

  const tabTitles: Record<Tab, string> = {
    home: 'Schedule',
    availability: 'My Availability',
    swaps: 'Duty Swaps',
    board: 'Notice Board',
    notifications: 'Notifications',
    settings: 'Settings',
    admin: 'Admin Panel',
  }

  const navTabs = [
    { id: 'home' as Tab,          label: 'Schedule',     icon: Home },
    { id: 'availability' as Tab,  label: 'Availability', icon: Calendar },
    { id: 'swaps' as Tab,         label: 'Swaps',        icon: ArrowLeftRight, badge: pendingSwaps },
    { id: 'board' as Tab,         label: 'Board',        icon: FileText },
    { id: 'notifications' as Tab, label: 'Alerts',       icon: Bell, badge: totalBadge },
    { id: 'settings' as Tab,      label: 'Settings',     icon: Settings },
    ...(currentUser.isAdmin ? [{ id: 'admin' as Tab, label: 'Admin', icon: Shield, badge: 0 }] : []),
  ]

  return (
    <div className="min-h-screen bg-background">

      {/* ── Desktop sidebar (md+) ───────────────────────────────────── */}
      <aside className="hidden md:flex flex-col fixed left-0 top-0 h-screen w-56 bg-card border-r border-border z-40">
        {/* Branding */}
        <div className="h-14 flex items-center gap-2.5 px-4 border-b border-border shrink-0">
          <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center shrink-0">
            <Home className="w-4 h-4 text-primary-foreground" />
          </div>
          <span className="font-semibold text-sm text-foreground">Home Schedule</span>
        </div>

        {/* Nav items */}
        <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto">
          {navTabs.map(({ id, label, icon: Icon, badge }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors relative
                ${tab === id
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="flex-1 text-left">{label}</span>
              {badge && badge > 0 ? (
                <span className="w-4 h-4 bg-red-500 rounded-full text-white text-[9px] flex items-center justify-center font-bold">
                  {badge > 9 ? '9+' : badge}
                </span>
              ) : null}
              {tab === id && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-primary rounded-r-full" />
              )}
            </button>
          ))}
        </nav>

        {/* User + logout */}
        <div className="p-3 border-t border-border shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">
              {currentUser.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{currentUser.name}</p>
              {currentUser.isAdmin && (
                <Badge variant="purple" className="text-[9px] px-1.5 py-0 h-4">admin</Badge>
              )}
            </div>
            <button
              onClick={logout}
              className="w-7 h-7 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              title="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* ── Mobile top header (hidden on md+) ──────────────────────── */}
      <header className="md:hidden sticky top-0 z-40 bg-card border-b border-border backdrop-blur supports-[backdrop-filter]:bg-card/80">
        <div className="px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center shrink-0">
              <Home className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-semibold text-foreground text-sm">{tabTitles[tab]}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">
              {currentUser.name.slice(0, 2).toUpperCase()}
            </div>
            <span className="text-sm text-muted-foreground hidden sm:block">{currentUser.name}</span>
            {currentUser.isAdmin && (
              <Badge variant="purple" className="text-[10px] px-1.5 py-0">admin</Badge>
            )}
            <Button size="sm" variant="outline" onClick={logout} className="text-xs h-7 px-2.5">
              Sign out
            </Button>
          </div>
        </div>
      </header>

      {/* ── Page content ────────────────────────────────────────────── */}
      <main className="md:ml-56 px-4 md:px-6 pt-4 pb-28 md:pb-8 max-w-full">
        <div className="max-w-3xl">
          {tab === 'home'          && <HomeTab />}
          {tab === 'availability'  && <AvailabilityTab />}
          {tab === 'swaps'         && <SwapsTab />}
          {tab === 'board'         && <BoardTab />}
          {tab === 'notifications' && <NotificationsTab />}
          {tab === 'settings'      && <SettingsTab />}
          {tab === 'admin'         && currentUser.isAdmin && <AdminTab />}
        </div>
      </main>

      {/* ── Bottom nav (mobile only) ─────────────────────────────────── */}
      <BottomNav active={tab} onChange={setTab} />
    </div>
  )
}
