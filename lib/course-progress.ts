export type CourseProgress = {
  currentChapter: number
  completedChapters: number[]
  totalChapters: number
}

export const COURSE_PROGRESS_EVENT = 'teachme:courseProgressChanged'

export function courseProgressKey(courseId: string): string {
  return `teachme:courseProgress:${courseId}`
}

function asNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function clampChapter(value: unknown, totalChapters: number): number {
  const n = asNumber(value)
  if (n === null) return 1
  return Math.min(Math.max(Math.trunc(n), 1), totalChapters)
}

function readCompleted(value: unknown, totalChapters: number): number[] {
  if (!Array.isArray(value)) return []
  const valid = value
    .map(item => asNumber(item))
    .filter((item): item is number => item !== null)
    .map(item => Math.trunc(item))
    .filter(item => item >= 1 && item <= totalChapters)
  return Array.from(new Set(valid)).sort((a, b) => a - b)
}

export function normalizeStoredProgress(value: unknown, total: number): CourseProgress {
  const totalChapters = Math.max(1, Math.trunc(total))
  const record = value && typeof value === 'object' ? value as Record<string, unknown> : {}
  return {
    currentChapter: clampChapter(record.currentChapter ?? record.chapter ?? record.page, totalChapters),
    completedChapters: readCompleted(record.completedChapters ?? record.completed, totalChapters),
    totalChapters,
  }
}

export function progressPercent(progress: CourseProgress): number {
  if (progress.totalChapters <= 0) return 0
  return Math.round((progress.completedChapters.length / progress.totalChapters) * 100)
}
