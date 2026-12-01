import { db } from '@/lib/db'
import { generateCourse } from '@/lib/ai/pipeline'
import { describeProviderOptions, getActiveProvider, getProviderDefaultOptions } from '@/lib/ai/provider'
import { normalizeLessonContent } from '@/lib/lesson-quality'
import type { PipelineEvent } from '@/lib/ai/pipeline-types'
import type { ProviderOptions } from '@/lib/ai/provider-catalog'
import type { LessonContent } from '@/types/lesson'
import type { Prisma } from '@prisma/client'

interface JobInputs {
  topic: string
  priorKnowledge?: string
  goals?: string
  referenceTexts?: string[]
  providerOptions?: ProviderOptions
}

type StoredEvent = PipelineEvent | { type: 'lessonId'; id: string } | { type: 'complete' }

const runningJobs = new Set<string>()

function stageProgress(stage: string): number {
  if (stage === 'intake') return 8
  if (stage === 'atlas') return 20
  if (stage === 'syllabus') return 35
  if (stage === 'author') return 45
  if (stage === 'verify') return 92
  if (stage === 'persist') return 98
  return 5
}

function eventProgress(event: PipelineEvent, previous: number): number {
  if (event.type === 'stage') return Math.max(previous, stageProgress(event.stage))
  if (event.type === 'atlas') return Math.max(previous, 30)
  if (event.type === 'syllabus') return Math.max(previous, 40)
  if (event.type === 'chapter') return Math.max(previous, Math.min(88, 48 + event.index * 6))
  if (event.type === 'verify') return Math.max(previous, 94)
  if (event.type === 'error') return previous
  return previous
}

async function appendEvent(jobId: string, event: StoredEvent, patch: Prisma.GenerationJobUpdateInput = {}) {
  const job = await db.generationJob.findUnique({
    where: { id: jobId },
    select: { events: true, progress: true },
  })
  const events = Array.isArray(job?.events) ? job.events as unknown[] : []
  await db.generationJob.update({
    where: { id: jobId },
    data: {
      ...patch,
      events: [...events, event] as Prisma.InputJsonValue,
    },
  })
}

async function resolveSelectedOptions(providerOptions?: ProviderOptions): Promise<ProviderOptions> {
  const fallbackProvider = providerOptions?.provider ?? await getActiveProvider()
  const defaults = await getProviderDefaultOptions(fallbackProvider)
  return {
    provider: fallbackProvider,
    model: providerOptions?.model ?? defaults.model,
    reasoningEffort: providerOptions?.reasoningEffort ?? defaults.reasoningEffort,
  }
}

export async function createGenerationJob(inputs: JobInputs): Promise<string> {
  const selectedProviderOptions = await resolveSelectedOptions(inputs.providerOptions)
  const job = await db.generationJob.create({
    data: {
      title: inputs.topic,
      topic: inputs.topic,
      priorKnowledge: inputs.priorKnowledge ?? null,
      goals: inputs.goals ?? null,
      provider: describeProviderOptions(selectedProviderOptions),
      providerOptions: selectedProviderOptions as Prisma.InputJsonValue,
      referenceTexts: (inputs.referenceTexts ?? []) as Prisma.InputJsonValue,
      status: 'pending',
      progress: 1,
      message: 'Queued',
    },
  })
  startGenerationJob(job.id).catch(error => {
    console.error('Failed to start generation job', error)
  })
  return job.id
}

export async function startGenerationJob(jobId: string) {
  if (runningJobs.has(jobId)) return
  runningJobs.add(jobId)
  try {
    const job = await db.generationJob.findUnique({ where: { id: jobId } })
    if (!job || job.status === 'completed') return

    const providerOptions = (job.providerOptions ?? undefined) as ProviderOptions | undefined
    const referenceTexts = Array.isArray(job.referenceTexts) ? job.referenceTexts as string[] : []
    let progress = Math.max(job.progress, 2)

    await db.generationJob.update({
      where: { id: jobId },
      data: { status: 'running', progress, message: 'Starting' },
    })

    for await (const event of generateCourse({
      topic: job.topic,
      priorKnowledge: job.priorKnowledge ?? undefined,
      goals: job.goals ?? undefined,
      referenceTexts,
    }, providerOptions)) {
      if (event.type === 'complete') {
        await appendEvent(jobId, { type: 'complete' }, {
          status: 'running',
          stage: 'persist',
          message: 'Saving course',
          progress: 98,
        })

        const content: LessonContent = normalizeLessonContent(event.content)
        const lesson = await db.lesson.create({
          data: {
            title: job.topic,
            topic: job.topic,
            priorKnowledge: job.priorKnowledge,
            goals: job.goals,
            provider: job.provider ?? describeProviderOptions(providerOptions ?? {}),
            content: content as unknown as Prisma.InputJsonValue,
            atlas: event.atlas as unknown as Prisma.InputJsonValue,
            syllabus: event.syllabus as unknown as Prisma.InputJsonValue,
            language: event.profile.language ?? 'English',
            sourceUrls: '[]',
            sourceFiles: '[]',
          },
        })
        await appendEvent(jobId, { type: 'lessonId', id: lesson.id }, {
          status: 'completed',
          lessonId: lesson.id,
          progress: 100,
          stage: 'persist',
          message: 'Course ready',
        })
      } else {
        progress = eventProgress(event, progress)
        await appendEvent(jobId, event, {
          status: event.type === 'error' ? 'failed' : 'running',
          progress,
          stage: event.type === 'stage' ? event.stage : undefined,
          message: event.type === 'stage' ? event.message : undefined,
          error: event.type === 'error' ? event.message : undefined,
        })
      }
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    await appendEvent(jobId, { type: 'error', message }, {
      status: 'failed',
      error: message,
      message,
    })
  } finally {
    runningJobs.delete(jobId)
  }
}
