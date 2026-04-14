'use client'
import { useState } from 'react'
import { useStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { KeyRound, Eye, EyeOff, ShieldCheck } from 'lucide-react'

export default function ForcePasswordChange() {
  const currentUser = useStore(s => s.currentUser)
  const changePassword = useStore(s => s.changePassword)
  const logout = useStore(s => s.logout)

  const [newPw, setNewPw] = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [error, setError] = useState('')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (newPw.length < 4) {
      setError('Password must be at least 4 characters.')
      return
    }
    if (newPw !== confirmPw) {
      setError("Passwords don't match.")
      return
    }
    changePassword(newPw)
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary/10 mb-4">
            <KeyRound className="w-7 h-7 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Set your password</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Welcome, <span className="font-medium text-foreground">{currentUser?.name}</span>! Please create a personal password before continuing.
          </p>
        </div>

        <Card className="shadow-lg border-border/60">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted rounded-lg px-3 py-2">
              <ShieldCheck className="w-3.5 h-3.5 text-primary shrink-0" />
              Your default password was set by the admin. Set a private one only you know.
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4 pt-2">
              {error && (
                <div className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2">
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="newPw">New password</Label>
                <div className="relative">
                  <Input
                    id="newPw"
                    type={showNew ? 'text' : 'password'}
                    placeholder="Min. 4 characters"
                    value={newPw}
                    onChange={e => setNewPw(e.target.value)}
                    className="pr-10"
                    autoFocus
                  />
                  <button
                    type="button"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    onClick={() => setShowNew(v => !v)}
                  >
                    {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="confirmPw">Confirm password</Label>
                <div className="relative">
                  <Input
                    id="confirmPw"
                    type={showConfirm ? 'text' : 'password'}
                    placeholder="Re-enter password"
                    value={confirmPw}
                    onChange={e => setConfirmPw(e.target.value)}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    onClick={() => setShowConfirm(v => !v)}
                  >
                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" className="w-full">
                Set password & continue
              </Button>

              <button
                type="button"
                onClick={logout}
                className="w-full text-xs text-muted-foreground hover:text-foreground transition-colors text-center"
              >
                Sign out instead
              </button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
