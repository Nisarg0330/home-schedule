'use client'
import { useState } from 'react'
import { useStore } from '@/lib/store'
import { timeAgo } from '@/lib/utils'
import { Pin } from 'lucide-react'

export default function BoardTab() {
  const currentUser = useStore(s => s.currentUser)
  const posts = useStore(s => s.posts)
  const addPost = useStore(s => s.addPost)
  const deletePost = useStore(s => s.deletePost)

  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')

  const pinned = posts.filter(p => p.pinned)
  const regular = posts.filter(p => !p.pinned)

  function handlePost() {
    if (!title.trim() || !body.trim()) return
    addPost(title.trim(), body.trim())
    setTitle('')
    setBody('')
    setShowForm(false)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-semibold text-gray-900">Notice board</h2>
        <button className="btn btn-primary btn-sm" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : '+ New post'}
        </button>
      </div>

      {showForm && (
        <div className="card">
          <div className="mb-3">
            <label className="label">Title</label>
            <input className="input" placeholder="Post title" value={title} onChange={e => setTitle(e.target.value)} />
          </div>
          <div className="mb-3">
            <label className="label">Message</label>
            <textarea className="input" placeholder="Write your notice..." value={body} onChange={e => setBody(e.target.value)} rows={3} />
          </div>
          <div className="flex gap-2">
            <button className="btn btn-primary" onClick={handlePost}>Post</button>
            <button className="btn" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </div>
      )}

      {[...pinned, ...regular].map(post => (
        <div
          key={post.id}
          className={`card ${post.pinned ? 'border-amber-300 bg-amber-50/30' : ''}`}
        >
          {post.pinned && (
            <div className="flex items-center gap-1 text-amber-700 text-xs font-medium mb-2">
              <Pin size={12} />
              Pinned
            </div>
          )}
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-gray-900">{post.title}</h3>
              <p className="text-xs text-gray-500 mt-0.5">{post.author} · {timeAgo(post.ts)}</p>
            </div>
            {currentUser?.isAdmin && (
              <button className="btn btn-sm text-red-600 hover:bg-red-50 border-red-200" onClick={() => deletePost(post.id)}>
                Delete
              </button>
            )}
          </div>
          <p className="text-sm text-gray-600 mt-2 leading-relaxed">{post.body}</p>
        </div>
      ))}

      {posts.length === 0 && !showForm && (
        <div className="text-center py-12 text-gray-400">
          <div className="text-3xl mb-2">📋</div>
          <p className="text-sm">No posts yet. Be the first to post a notice!</p>
        </div>
      )}
    </div>
  )
}
