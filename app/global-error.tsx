'use client'

export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'sans-serif', padding: 32 }}>
        <h2 style={{ marginBottom: 12 }}>Something went wrong</h2>
        <button
          onClick={reset}
          style={{ padding: '8px 16px', cursor: 'pointer' }}
        >
          Try again
        </button>
      </body>
    </html>
  )
}
