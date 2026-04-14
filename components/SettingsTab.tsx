'use client'
import { useState } from 'react'
import { useStore } from '@/lib/store'

export default function SettingsTab() {
  const currentUser = useStore(s => s.currentUser)
  const updatePhone = useStore(s => s.updatePhone)
  const changePassword = useStore(s => s.changePassword)

  const [phone, setPhone] = useState(currentUser?.phone || '')
  const [phoneSaved, setPhoneSaved] = useState(false)

  const [curPw, setCurPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [pwMsg, setPwMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  function handleSavePhone() {
    updatePhone(phone)
    setPhoneSaved(true)
    setTimeout(() => setPhoneSaved(false), 2000)
  }

  function handleChangePw() {
    if (curPw !== currentUser?.password) {
      setPwMsg({ type: 'err', text: 'Current password is incorrect.' })
      return
    }
    if (newPw !== confirmPw) {
      setPwMsg({ type: 'err', text: "New passwords don't match." })
      return
    }
    if (newPw.length < 4) {
      setPwMsg({ type: 'err', text: 'Password must be at least 4 characters.' })
      return
    }
    changePassword(newPw)
    setPwMsg({ type: 'ok', text: 'Password updated!' })
    setCurPw(''); setNewPw(''); setConfirmPw('')
    setTimeout(() => setPwMsg(null), 3000)
  }

  return (
    <div>
      <div className="card">
        <div className="flex items-center gap-3 mb-4 pb-4 border-b border-gray-100">
          <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-base font-bold">
            {currentUser?.name.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <p className="font-semibold text-gray-900">{currentUser?.name}</p>
            <p className="text-xs text-gray-400">@{currentUser?.username}{currentUser?.isAdmin ? ' · Admin' : ''}</p>
          </div>
        </div>

        <h3 className="text-sm font-semibold text-gray-800 mb-3">Phone number</h3>
        <p className="text-xs text-gray-500 mb-2">Used for WhatsApp and SMS schedule notifications.</p>
        <div className="flex gap-2 items-start">
          <input
            className="input flex-1 min-w-0"
            placeholder="+1 416 555 0100"
            value={phone}
            onChange={e => setPhone(e.target.value)}
            inputMode="tel"
          />
          <button className="btn btn-primary shrink-0" onClick={handleSavePhone}>Save</button>
        </div>
        {phoneSaved && <p className="text-xs text-green-600 mt-1.5">Phone number saved!</p>}
      </div>

      <div className="card">
        <h3 className="text-sm font-semibold text-gray-800 mb-3">Change password</h3>
        <div className="space-y-3 mb-3">
          <div>
            <label className="label">Current password</label>
            <input className="input" type="password" value={curPw} onChange={e => setCurPw(e.target.value)} />
          </div>
          <div>
            <label className="label">New password</label>
            <input className="input" type="password" value={newPw} onChange={e => setNewPw(e.target.value)} />
          </div>
          <div>
            <label className="label">Confirm new password</label>
            <input className="input" type="password" value={confirmPw} onChange={e => setConfirmPw(e.target.value)} />
          </div>
        </div>
        {pwMsg && (
          <div className={`text-xs rounded-xl px-3 py-2 mb-2 ${pwMsg.type === 'ok' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
            {pwMsg.text}
          </div>
        )}
        <button className="btn btn-primary" onClick={handleChangePw}>Update password</button>
      </div>
    </div>
  )
}
