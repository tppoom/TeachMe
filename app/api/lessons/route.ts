import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { createGenerationJob } from '@/lib/generation-jobs'
import { isProviderId, isReasoningEffort, type ProviderOptions } from '@/lib/ai/provider-catalog'

/**
 * Starts a server-side generation job. The client polls
 * `/api/generation-jobs/:id` so progress survives closing the browser tab.
 */
export async function POST(req: Request) {
  const { topic, priorKnowledge, goals, referenceTexts, providerOptions: rawProviderOptions } = await req.json()
  if (!topic) return NextResponse.json({ error: 'topic is required' }, { status: 400 })

  const providerOptions: ProviderOptions | undefined = rawProviderOptions && typeof rawProviderOptions === 'object'
    ? {
      provider: isProviderId(rawProviderOptions.provider) ? rawProviderOptions.provider : undefined,
      model: typeof rawProviderOptions.model === 'string' && rawProviderOptions.model.trim() ? rawProviderOptions.model.trim() : undefined,
      reasoningEffort: isReasoningEffort(rawProviderOptions.reasoningEffort) ? rawProviderOptions.reasoningEffort : undefined,
    }
    : undefined

  const jobId = await createGenerationJob({
    topic,
    priorKnowledge,
    goals,
    referenceTexts,
    providerOptions,
  })
  return NextResponse.json({ jobId })
}

export async function GET() {
  const lessons = await db.lesson.findMany({
    select: { id: true, title: true, topic: true, provider: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json(lessons)
}
