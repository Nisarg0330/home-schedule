import { NextRequest, NextResponse } from 'next/server'

// POST /api/whatsapp
// Body: { phone: string, message: string }
// Sends a WhatsApp message via Twilio.
// Requires env vars: TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_FROM
export async function POST(req: NextRequest) {
  const sid   = process.env.TWILIO_ACCOUNT_SID
  const token = process.env.TWILIO_AUTH_TOKEN
  const from  = process.env.TWILIO_WHATSAPP_FROM // e.g. "whatsapp:+14155238886"

  if (!sid || !token || !from) {
    return NextResponse.json(
      { ok: false, error: 'Twilio env vars not configured. Add TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_WHATSAPP_FROM to .env.local.' },
      { status: 503 }
    )
  }

  let body: { phone?: string; message?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body.' }, { status: 400 })
  }

  const { phone, message } = body
  if (!phone || !message) {
    return NextResponse.json({ ok: false, error: 'phone and message are required.' }, { status: 400 })
  }

  // Normalise: strip non-digit chars (keep leading +)
  const cleanPhone = phone.startsWith('+') ? '+' + phone.slice(1).replace(/\D/g, '') : phone.replace(/\D/g, '')
  const to = `whatsapp:${cleanPhone}`

  try {
    // Dynamic import so the module isn't loaded when env vars are absent during build
    const twilio = (await import('twilio')).default
    const client = twilio(sid, token)

    const msg = await client.messages.create({ from, to, body: message })

    return NextResponse.json({ ok: true, sid: msg.sid })
  } catch (err: any) {
    const detail = err?.message ?? String(err)
    return NextResponse.json({ ok: false, error: detail }, { status: 502 })
  }
}
