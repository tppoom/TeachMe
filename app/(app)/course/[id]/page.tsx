import { notFound, redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { LessonViewer } from '@/components/lesson/LessonViewer'
import { normalizeLessonContent } from '@/lib/lesson-quality'
import type { LessonRecord } from '@/types/lesson'
import type { Atlas, Syllabus } from '@/lib/ai/pipeline-types'

export default async function CoursePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ chapter?: string; page?: string }>
}) {
  const [{ id }, query] = await Promise.all([params, searchParams])
  const lesson = await db.lesson.findUnique({ where: { id } })
  if (!lesson) notFound()
  if (!query.chapter && query.page) redirect(`/course/${id}?chapter=${query.page}`)

  const atlas = (lesson.atlas ?? null) as Atlas | null
  const syllabus = (lesson.syllabus ?? null) as Syllabus | null
  const language = (lesson as unknown as { language?: string }).language ?? 'English'
  const normalizedLesson = {
    ...lesson,
    content: normalizeLessonContent(lesson.content as unknown as LessonRecord['content']),
  }
  const chapter = Math.max(1, Number.parseInt(query.chapter ?? '1', 10) || 1)

  return (
    <LessonViewer
      lesson={normalizedLesson as unknown as LessonRecord}
      atlas={atlas}
      syllabus={syllabus}
      language={language}
      initialChapter={chapter}
    />
  )
}
