'use client'

function ExportIcon() {
  return (
    <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
      <polyline points="17 8 12 3 7 8"/>
      <line x1="12" y1="3" x2="12" y2="15"/>
    </svg>
  )
}

interface Props {
  id: string
  title: string
  topic: string
  provider: string
  content: unknown
}

export function ExportCourseButton({ id, title, topic, provider, content }: Props) {
  function handleExport(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    const exportData = {
      format: 'teachme-course',
      version: '1',
      id,
      exportedAt: new Date().toISOString(),
      title,
      topic,
      provider,
      content,
    }
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    const safeName = title.replace(/[/\\:*?"<>|]+/g, '-').replace(/^-+|-+$/g, '').trim() || 'course'
    a.download = `${safeName}.teachme`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <button
      onClick={handleExport}
      className="w-7 h-7 rounded-[7px] flex items-center justify-center transition-colors duration-150"
      style={{ background: 'var(--bg-sunken)', color: 'var(--fg-3)', border: '1px solid var(--border)' }}
      title="Export course"
      aria-label="Export course"
    >
      <ExportIcon />
    </button>
  )
}
