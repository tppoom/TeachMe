import { describe, expect, it } from 'vitest'
import { courseProgressKey, normalizeStoredProgress, progressPercent } from '@/lib/course-progress'

describe('course progress helpers', () => {
  it('stores completed chapters and current chapter with a stable per-course key', () => {
    expect(courseProgressKey('course-1')).toBe('teachme:courseProgress:course-1')

    const progress = normalizeStoredProgress({
      currentChapter: 3,
      completedChapters: [1, 2, 2, 99, -1],
      totalChapters: 5,
    }, 5)

    expect(progress).toEqual({
      currentChapter: 3,
      completedChapters: [1, 2],
      totalChapters: 5,
    })
    expect(progressPercent(progress)).toBe(40)
  })

  it('migrates legacy page progress to chapter progress', () => {
    const progress = normalizeStoredProgress({
      page: 4,
      completed: [1, 3],
    }, 6)

    expect(progress.currentChapter).toBe(4)
    expect(progress.completedChapters).toEqual([1, 3])
    expect(progressPercent(progress)).toBe(33)
  })
})
