import Link from 'next/link'
import { db } from '@/lib/db'
import { DeleteCourseButton } from '@/components/dashboard/DeleteCourseButton'
import { DeleteJobButton } from '@/components/dashboard/DeleteJobButton'
import { ImportCourseButton } from '@/components/dashboard/ImportCourseButton'
import { ExportCourseButton } from '@/components/dashboard/ExportCourseButton'
import { RenameCourseButton } from '@/components/dashboard/RenameCourseButton'
import { LearningProgressBar } from '@/components/dashboard/LearningProgressBar'

function SparkleIcon() {
  return (
    <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.5 5.5l2.5 2.5M16 16l2.5 2.5M5.5 18.5L8 16M16 8l2.5-2.5"/>
    </svg>
  )
}

function ArrowRight() {
  return (
    <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
    </svg>
  )
}

function BookIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19.5A2.5 2.5 0 016.5 17H20V3H6.5A2.5 2.5 0 004 5.5v14zM4 19.5A2.5 2.5 0 006.5 22H20"/>
    </svg>
  )
}

function ClockIcon() {
  return (
    <svg width={11} height={11} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>
    </svg>
  )
}

function relativeDate(d: Date): string {
  const now = Date.now()
  const diff = now - d.getTime()
  const day = 86400_000
  if (diff < day) return 'Today'
  if (diff < 2 * day) return 'Yesterday'
  if (diff < 7 * day) return `${Math.floor(diff / day)} days ago`
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

export default async function DashboardPage() {
  const lessons = await db.lesson.findMany({
    select: { id: true, title: true, topic: true, provider: true, createdAt: true, content: true },
    orderBy: { createdAt: 'desc' },
  })
  const jobs = await db.generationJob.findMany({
    where: { status: { in: ['pending', 'running', 'failed'] } },
    orderBy: { createdAt: 'desc' },
  })
  const totalCards = lessons.length + jobs.length

  return (
    <div className="max-w-6xl mx-auto px-8 py-12">
      {/* Page header */}
      <div className="mb-10 flex items-end justify-between flex-wrap gap-4">
        <div>
          <p
            className="text-[11px] font-semibold uppercase tracking-[0.12em] mb-2"
            style={{ color: 'var(--fg-4)' }}
          >
            Library
          </p>
          <h1
            className="text-[34px] font-medium tracking-[-0.018em] leading-[1.1]"
            style={{ fontFamily: 'var(--font-general-sans, system-ui)', color: 'var(--fg)' }}
          >
            {lessons.length === 0 ? 'Start your library.' : 'Your courses'}
          </h1>
          {lessons.length > 0 && (
            <p className="text-[14px] mt-2" style={{ color: 'var(--fg-3)' }}>
              {lessons.length} course{lessons.length !== 1 ? 's' : ''} · keep building your knowledge.
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <ImportCourseButton />
          <Link
            href="/create"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] text-[14px] font-medium transition-opacity duration-200 hover:opacity-90"
            style={{ background: 'var(--fg)', color: 'var(--bg)' }}
          >
            <SparkleIcon />
            New course
          </Link>
        </div>
      </div>

      {totalCards === 0 ? (
        <div
          className="rounded-[16px] border py-24 text-center dot-grid"
          style={{ borderColor: 'var(--border)', background: 'var(--bg-elev)' }}
        >
          <div
            className="w-14 h-14 rounded-[14px] flex items-center justify-center mx-auto mb-6"
            style={{ background: 'var(--bg-sunken)', color: 'var(--fg-3)', border: '1px solid var(--border)' }}
          >
            <BookIcon />
          </div>
          <p
            className="text-[20px] font-medium mb-2 tracking-[-0.01em]"
            style={{ color: 'var(--fg)', fontFamily: 'var(--font-general-sans, system-ui)' }}
          >
            No courses yet
          </p>
          <p className="text-[14px] mb-7 max-w-sm mx-auto leading-[1.6]" style={{ color: 'var(--fg-3)' }}>
            Generate a complete, structured course on any topic — with diagrams, examples, and a tutor that knows what you are reading.
          </p>
          <Link
            href="/create"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[10px] text-[14px] font-medium transition-opacity hover:opacity-90"
            style={{ background: 'var(--fg)', color: 'var(--bg)' }}
          >
            <SparkleIcon />
            Generate your first course
          </Link>
        </div>
      ) : (
        <div className="grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {jobs.map(job => (
            <div key={job.id} className="group relative h-full">
              {job.status === 'failed' && (
                <div className="absolute top-5 right-5 z-10">
                  <DeleteJobButton id={job.id} />
                </div>
              )}
              <Link
                href={`/create?job=${job.id}`}
                className="lesson-card block h-full rounded-[16px] overflow-hidden border"
                style={{ background: 'var(--bg-elev)', borderColor: job.status === 'failed' ? 'var(--warning)' : 'var(--border)' }}
              >
                <div className="p-5 h-full min-h-[230px] flex flex-col">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="min-w-0">
                      <span
                        className="text-[10px] font-semibold uppercase tracking-[0.12em] px-2 py-0.5 rounded"
                        style={{ background: job.status === 'failed' ? 'var(--warning-soft)' : 'var(--accent-soft)', color: job.status === 'failed' ? 'var(--warning)' : 'var(--accent)' }}
                      >
                        {job.status === 'failed' ? 'failed' : 'generating'}
                      </span>
                      <p
                        className="font-medium text-[16px] leading-[1.35] line-clamp-2 mt-3"
                        style={{ color: 'var(--fg)', fontFamily: 'var(--font-general-sans, system-ui)' }}
                      >
                        {job.title}
                      </p>
                    </div>
                  </div>
                  <p className="text-[13.5px] leading-[1.6] line-clamp-3 flex-1" style={{ color: 'var(--fg-3)' }}>
                    {job.error || job.message || 'Building your course. You can leave this page and come back.'}
                  </p>
                  <div className="mt-4 pt-4" style={{ borderTop: '1px solid var(--border)' }}>
                    <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg-sunken)' }}>
                      <div
                        className="h-full transition-all duration-500"
                        style={{ width: `${Math.max(2, Math.min(100, job.progress))}%`, background: job.status === 'failed' ? 'var(--warning)' : 'var(--fg)' }}
                      />
                    </div>
                    <div className="flex items-center justify-between mt-2 text-[11.5px]" style={{ color: 'var(--fg-4)' }}>
                      <span>{Math.round(job.progress)}%</span>
                      <span>{relativeDate(new Date(job.createdAt))}</span>
                    </div>
                  </div>
                </div>
              </Link>
            </div>
          ))}
          {lessons.map(lesson => {
            const sectionCount = (lesson.content as { sections?: unknown[] })?.sections?.length ?? 0
            const overview = (lesson.content as { overview?: string })?.overview ?? ''
            return (
              <div key={lesson.id} className="group relative h-full">
                <div className="absolute top-5 right-5 z-10 flex items-center gap-1.5">
                  <ExportCourseButton
                    id={lesson.id}
                    title={lesson.title}
                    topic={lesson.topic}
                    provider={lesson.provider}
                    content={lesson.content}
                  />
                  <RenameCourseButton id={lesson.id} title={lesson.title} />
                  <DeleteCourseButton id={lesson.id} />
                </div>
              <Link
                href={`/course/${lesson.id}?chapter=1`}
                className="lesson-card block h-full rounded-[16px] overflow-hidden border"
                style={{
                  background: 'var(--bg-elev)',
                  borderColor: 'var(--border)',
                }}
              >
                {/* Body */}
                <div className="p-5 h-full min-h-[230px] flex flex-col">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="min-w-0 pr-24">
                      <span
                        className="text-[10px] font-semibold uppercase tracking-[0.12em] px-2 py-0.5 rounded"
                        style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                      >
                        {lesson.provider}
                      </span>
                      <p
                        className="font-medium text-[16px] leading-[1.35] line-clamp-2 mt-3"
                        style={{ color: 'var(--fg)', fontFamily: 'var(--font-general-sans, system-ui)' }}
                      >
                        {lesson.title}
                      </p>
                    </div>
                  </div>
                  {overview && (
                    <p className="text-[13.5px] leading-[1.6] line-clamp-3 flex-1" style={{ color: 'var(--fg-3)' }}>
                      {overview}
                    </p>
                  )}

                  <LearningProgressBar courseId={lesson.id} totalChapters={sectionCount} />

                  {/* Meta row */}
                  <div className="flex items-center justify-between mt-4 pt-4" style={{ borderTop: '1px solid var(--border)' }}>
                    <div className="flex items-center gap-2.5 text-[11.5px]" style={{ color: 'var(--fg-4)' }}>
                      <span>{sectionCount} chapter{sectionCount !== 1 ? 's' : ''}</span>
                      <span style={{ color: 'var(--border-strong)' }}>·</span>
                      <span className="inline-flex items-center gap-1">
                        <ClockIcon />
                        {relativeDate(new Date(lesson.createdAt))}
                      </span>
                    </div>
                    <span className="card-arrow" style={{ color: 'var(--fg-3)' }}>
                      <ArrowRight />
                    </span>
                  </div>
                </div>
              </Link>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
