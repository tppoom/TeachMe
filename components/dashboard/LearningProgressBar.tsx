'use client'

import { useEffect, useState } from 'react'
import { COURSE_PROGRESS_EVENT, courseProgressKey, normalizeStoredProgress, progressPercent } from '@/lib/course-progress'

export function LearningProgressBar({ courseId, totalChapters }: { courseId: string; totalChapters: number }) {
  const [progress, setProgress] = useState(() => normalizeStoredProgress(null, totalChapters))

  useEffect(() => {
    const key = courseProgressKey(courseId)
    const read = () => {
      try {
        setProgress(normalizeStoredProgress(JSON.parse(window.localStorage.getItem(key) ?? 'null'), totalChapters))
      } catch {
        setProgress(normalizeStoredProgress(null, totalChapters))
      }
    }
    read()
    window.addEventListener('storage', read)
    window.addEventListener(COURSE_PROGRESS_EVENT, read)
    return () => {
      window.removeEventListener('storage', read)
      window.removeEventListener(COURSE_PROGRESS_EVENT, read)
    }
  }, [courseId, totalChapters])

  const percent = progressPercent(progress)

  return (
    <div className="mt-4">
      <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg-sunken)' }}>
        <div
          className="h-full transition-all duration-500"
          style={{ width: `${percent}%`, background: percent === 100 ? 'var(--success)' : 'var(--fg)' }}
        />
      </div>
      <div className="mt-2 flex items-center justify-between text-[11.5px]" style={{ color: 'var(--fg-4)' }}>
        <span>{progress.completedChapters.length} / {progress.totalChapters} learned</span>
        <span>{percent}%</span>
      </div>
    </div>
  )
}
