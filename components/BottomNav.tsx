'use client'
import { Home, Calendar, ArrowLeftRight, FileText, Bell, Settings, Shield } from 'lucide-react'
import { useStore } from '@/lib/store'

type Tab = 'home' | 'availability' | 'swaps' | 'board' | 'notifications' | 'settings' | 'admin'

interface Props {
  active: Tab
  onChange: (tab: Tab) => void
}

export default function BottomNav({ active, onChange }: Props) {
  const currentUser = useStore(s => s.currentUser)
  const notifications = useStore(s => s.notifications)

  const unread = notifications.filter(n => !n.read && (!n.userId || n.userId === currentUser?.id)).length
  const pendingSwaps = useStore(s => s.swaps).filter(sw => sw.toId === currentUser?.id && sw.status === 'pending').length
  const totalBadge = unread + pendingSwaps

  const tabs = [
    { id: 'home' as Tab,          label: 'Home',    icon: Home },
    { id: 'availability' as Tab,  label: 'Avail',   icon: Calendar },
    { id: 'swaps' as Tab,         label: 'Swaps',   icon: ArrowLeftRight, badge: pendingSwaps },
    { id: 'board' as Tab,         label: 'Board',   icon: FileText },
    { id: 'notifications' as Tab, label: 'Alerts',  icon: Bell, badge: totalBadge },
    { id: 'settings' as Tab,      label: 'Settings',icon: Settings },
    ...(currentUser?.isAdmin ? [{ id: 'admin' as Tab, label: 'Admin', icon: Shield, badge: 0 }] : []),
  ]

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50 pb-safe">
      <div className="flex">
        {tabs.map(({ id, label, icon: Icon, badge }) => (
          <button
            key={id}
            onClick={() => onChange(id)}
            className={`flex-1 flex flex-col items-center justify-center py-2 gap-0.5 min-w-0 transition-colors relative
              ${active === id ? 'text-blue-600' : 'text-gray-400 active:text-gray-600'}`}
          >
            <div className="relative shrink-0">
              <Icon size={20} strokeWidth={active === id ? 2.5 : 1.8} />
              {badge && badge > 0 ? (
                <span className="absolute -top-1 -right-1.5 min-w-[14px] h-3.5 px-0.5 bg-red-500 rounded-full text-white text-[8px] flex items-center justify-center font-bold">
                  {badge > 9 ? '9+' : badge}
                </span>
              ) : null}
            </div>
            <span className="text-[10px] font-medium truncate w-full text-center leading-tight px-0.5">{label}</span>
            {active === id && <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-5 h-0.5 bg-blue-600 rounded-full" />}
          </button>
        ))}
      </div>
    </nav>
  )
}
