'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

function PencilIcon() {
  return (
    <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 013 3L7 19l-4 1 1-4 12.5-12.5z"/>
    </svg>
  )
}

export function RenameCourseButton({ id, title }: { id: string; title: string }) {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState(title)
  const [saving, setSaving] = useState(false)
  const router = useRouter()

  function stop(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    e.stopPropagation()
    const next = value.trim()
    if (!next || next === title) {
      setOpen(false)
      setValue(title)
      return
    }
    setSaving(true)
    await fetch(`/api/lessons/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: next }),
    })
    setOpen(false)
    setSaving(false)
    router.refresh()
  }

  if (open) {
    return (
      <form
        onSubmit={save}
        onClick={stop}
        className="absolute right-0 top-9 w-64 space-y-2 rounded-[10px] p-3 shadow-lg"
        style={{ background: 'var(--bg-elev)', border: '1px solid var(--border)' }}
      >
        <input
          value={value}
          onChange={e => setValue(e.target.value)}
          autoFocus
          className="w-full text-[13px] px-3 py-2 rounded-[8px]"
          style={{ background: 'var(--bg)', color: 'var(--fg)', border: '1px solid var(--border)' }}
        />
        <div className="flex items-center gap-2">
          <button
            type="submit"
            disabled={saving}
            className="px-3 py-1.5 rounded-[7px] text-[12px] font-medium"
            style={{ background: 'var(--fg)', color: 'var(--bg)' }}
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
          <button
            type="button"
            onClick={e => { stop(e); setOpen(false); setValue(title) }}
            className="px-3 py-1.5 rounded-[7px] text-[12px]"
            style={{ background: 'var(--bg-sunken)', color: 'var(--fg-3)', border: '1px solid var(--border)' }}
          >
            Cancel
          </button>
        </div>
      </form>
    )
  }

  return (
    <button
      onClick={e => { stop(e); setOpen(true) }}
      className="w-7 h-7 rounded-[7px] flex items-center justify-center transition-colors"
      style={{ background: 'var(--bg-sunken)', color: 'var(--fg-3)', border: '1px solid var(--border)' }}
      title="Rename course"
      aria-label="Rename course"
    >
      <PencilIcon />
    </button>
  )
}
