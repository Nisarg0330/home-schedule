'use client'
import { useEffect } from 'react'
import { useStore } from '@/lib/store'

export default function NotificationsTab() {
  const currentUser = useStore(s => s.currentUser)
  const notifications = useStore(s => s.notifications)
  const markNotifsRead = useStore(s => s.markNotifsRead)

  useEffect(() => {
    if (currentUser) markNotifsRead(currentUser.id)
  }, [currentUser, markNotifsRead])

  const mine = notifications.filter(n => !n.userId || n.userId === currentUser?.id)

  const typeStyle: Record<string, string> = {
    schedule: 'badge-blue',
    swap: 'badge-amber',
    info: 'badge-gray',
  }

  return (
    <div className="card">
      <h2 className="text-base font-semibold text-gray-900 mb-3">Notifications</h2>
      {mine.length === 0 ? (
        <div className="text-center py-10 text-gray-400">
          <div className="text-3xl mb-2">🔔</div>
          <p className="text-sm">No notifications yet</p>
        </div>
      ) : (
        <div className="divide-y divide-gray-100">
          {mine.map(n => (
            <div key={n.id} className="py-3 flex items-start gap-3">
              <div className="flex-1">
                <p className="text-sm text-gray-800 leading-snug">{n.msg}</p>
                <p className="text-xs text-gray-400 mt-1">{new Date(n.ts).toLocaleString()}</p>
              </div>
              <span className={`badge ${typeStyle[n.type] || 'badge-gray'} flex-shrink-0`}>{n.type}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
