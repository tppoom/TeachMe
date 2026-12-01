import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { normalizeLessonContent } from '@/lib/lesson-quality'
import type { LessonContent } from '@/types/lesson'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const lesson = await db.lesson.findUnique({ where: { id } })
  if (!lesson) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({
    ...lesson,
    content: normalizeLessonContent(lesson.content as unknown as LessonContent),
  })
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { content, title } = await req.json() as { content?: LessonContent; title?: string }
  const data: { content?: object; title?: string } = {}
  if (content) data.content = normalizeLessonContent(content) as object
  if (typeof title === 'string') {
    const trimmed = title.trim()
    if (!trimmed) return NextResponse.json({ error: 'Title cannot be empty' }, { status: 400 })
    data.title = trimmed
  }
  const lesson = await db.lesson.update({ where: { id }, data })
  return NextResponse.json(lesson)
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await db.lesson.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
