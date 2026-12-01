import { NextResponse } from 'next/server'
import { execSync } from 'child_process'
import { db } from '@/lib/db'
import { clearApiKey, getActiveProvider, getAllProviderDefaultOptions, getApiKey, setApiKey, setProviderDefaultOptions } from '@/lib/ai/provider'
import { getDiscoveredProviderCatalog } from '@/lib/ai/model-discovery'
import { ALL_PROVIDERS, isProviderId, isReasoningEffort, type ProviderOptions } from '@/lib/ai/provider-catalog'

type ApiKeyKind = 'anthropic' | 'openai' | 'gemini'

const VALID_KINDS: readonly ApiKeyKind[] = ['anthropic', 'openai', 'gemini'] as const

function cliInstalled(cmd: string): boolean {
  const path = `${process.env.HOME}/.local/bin:${process.env.PATH ?? ''}`
  try { execSync(`command -v ${cmd}`, { stdio: 'pipe', env: { ...process.env, PATH: path } }); return true } catch { return false }
}

export async function GET() {
  const [activeProvider, anthropicKey, openaiKey, geminiKey, providerDefaults] = await Promise.all([
    getActiveProvider(),
    getApiKey('anthropic'),
    getApiKey('openai'),
    getApiKey('gemini'),
    getAllProviderDefaultOptions(),
  ])
  const providerCatalog = await getDiscoveredProviderCatalog({ openai: openaiKey, gemini: geminiKey, anthropic: anthropicKey })
  const [hasAnthropicKey, hasOpenaiKey, hasGeminiKey] = [
    !!anthropicKey,
    !!openaiKey,
    !!geminiKey,
  ]
  const cliAvailable = {
    'claude-code': cliInstalled('claude'),
    'gemini-cli':  cliInstalled('agy'),
    'codex-cli':   cliInstalled('codex'),
  }
  return NextResponse.json({
    activeProvider,
    hasAnthropicKey,
    hasOpenaiKey,
    hasGeminiKey,
    cliAvailable,
    providerCatalog,
    providerDefaults,
  })
}

/**
 * POST handles two actions:
 *   1. Set the active provider:  { activeProvider: 'gemini-cli' }
 *   2. Save an API key:          { kind: 'anthropic'|'openai'|'gemini', value: 'sk-...' }
 *
 * Both can appear in one request; either is optional.
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null) as null | {
    activeProvider?: string
    kind?: string
    value?: string
    providerDefaults?: ProviderOptions
  }
  if (!body) return NextResponse.json({ error: 'Body required' }, { status: 400 })

  if (body.activeProvider) {
    const activeProvider = body.activeProvider === 'antigravity-cli' ? 'gemini-cli' : body.activeProvider
    if (!(ALL_PROVIDERS as string[]).includes(activeProvider)) {
      return NextResponse.json({ error: 'Unknown provider' }, { status: 400 })
    }
    await db.config.upsert({
      where: { key: 'activeProvider' },
      update: { value: activeProvider },
      create: { key: 'activeProvider', value: activeProvider },
    })
  }

  if (body.kind && body.value) {
    if (!(VALID_KINDS as readonly string[]).includes(body.kind)) {
      return NextResponse.json({ error: 'Unknown key kind' }, { status: 400 })
    }
    const trimmed = body.value.trim()
    if (!trimmed) return NextResponse.json({ error: 'Key value is empty' }, { status: 400 })
    await setApiKey(body.kind as ApiKeyKind, trimmed)
  }

  if (body.providerDefaults) {
    const provider = body.providerDefaults.provider
    if (!isProviderId(provider)) {
      return NextResponse.json({ error: 'Unknown provider defaults target' }, { status: 400 })
    }
    const model = typeof body.providerDefaults.model === 'string' ? body.providerDefaults.model.trim() : undefined
    const reasoningEffort = isReasoningEffort(body.providerDefaults.reasoningEffort)
      ? body.providerDefaults.reasoningEffort
      : undefined
    if (!model && !reasoningEffort) {
      return NextResponse.json({ error: 'No default model or effort provided' }, { status: 400 })
    }
    await setProviderDefaultOptions(provider, { model, reasoningEffort })
  }

  return NextResponse.json({ ok: true })
}

/** DELETE clears a saved API key:  ?kind=anthropic|openai|gemini */
export async function DELETE(req: Request) {
  const url = new URL(req.url)
  const kind = url.searchParams.get('kind')
  if (!kind || !(VALID_KINDS as readonly string[]).includes(kind)) {
    return NextResponse.json({ error: 'Missing or invalid kind' }, { status: 400 })
  }
  await clearApiKey(kind as ApiKeyKind)
  return NextResponse.json({ ok: true })
}
