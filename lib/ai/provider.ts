import { createAnthropic } from '@ai-sdk/anthropic'
import { createOpenAI } from '@ai-sdk/openai'
import { createGoogleGenerativeAI } from '@ai-sdk/google'
import { generateText, streamText } from 'ai'
import { db } from '@/lib/db'
import { encryptString, decryptString } from '@/lib/crypto'
import { streamFromCLI } from './claude-cli'
import { streamFromGeminiCLI } from './gemini-cli'
import { streamFromCodexCLI } from './codex-cli'
import {
  ALL_PROVIDERS,
  CLI_IDS,
  PROVIDER_CATALOG,
  isProviderId,
  isReasoningEffort,
  providerDefaultEffort,
  providerDefaultModel,
  type ProviderId,
  type ProviderDefaults,
  type ProviderOptions,
} from './provider-catalog'

export type { ProviderId, ProviderDefaults, ProviderOptions } from './provider-catalog'

export function isCliProvider(id: string): id is ProviderId {
  return (CLI_IDS as string[]).includes(id)
}

export async function getActiveProvider(): Promise<ProviderId> {
  try {
    const config = await db.config.findUnique({ where: { key: 'activeProvider' } })
    const v = config?.value
    if (v === 'antigravity-cli') return 'gemini-cli'
    if (v && (ALL_PROVIDERS as string[]).includes(v)) return v as ProviderId
    return 'none'
  } catch {
    return 'none'
  }
}

// ─── User-managed API keys (stored encrypted in the Config table) ───────

const KEY_CONFIG: Record<'anthropic' | 'openai' | 'gemini', { db: string; env: string }> = {
  anthropic: { db: 'apiKey.anthropic', env: 'ANTHROPIC_API_KEY' },
  openai:    { db: 'apiKey.openai',    env: 'OPENAI_API_KEY'    },
  gemini:    { db: 'apiKey.gemini',    env: 'GEMINI_API_KEY'    },
}

/** Read an API key. Prefers the user-saved key in the DB; falls back to env. */
export async function getApiKey(kind: 'anthropic' | 'openai' | 'gemini'): Promise<string | null> {
  const cfg = KEY_CONFIG[kind]
  try {
    const row = await db.config.findUnique({ where: { key: cfg.db } })
    if (row?.value) {
      const k = decryptString(row.value)
      if (k) return k
    }
  } catch { /* fall through to env */ }
  const fromEnv = process.env[cfg.env]
  return fromEnv ?? null
}

/** True when a key is available (DB or env). */
export async function hasApiKey(kind: 'anthropic' | 'openai' | 'gemini'): Promise<boolean> {
  return !!(await getApiKey(kind))
}

/** Save (or replace) a user-supplied API key in the Config table. */
export async function setApiKey(kind: 'anthropic' | 'openai' | 'gemini', plain: string) {
  const cfg = KEY_CONFIG[kind]
  const enc = encryptString(plain.trim())
  await db.config.upsert({
    where: { key: cfg.db },
    update: { value: enc },
    create: { key: cfg.db, value: enc },
  })
}

/** Delete the user-supplied key (env var, if set, becomes the fallback again). */
export async function clearApiKey(kind: 'anthropic' | 'openai' | 'gemini') {
  const cfg = KEY_CONFIG[kind]
  await db.config.deleteMany({ where: { key: cfg.db } })
}

async function resolveProvider(options?: ProviderOptions): Promise<ProviderId> {
  if (isProviderId(options?.provider)) return options.provider
  return getActiveProvider()
}

const DEFAULT_MODEL_PREFIX = 'providerDefault.model.'
const DEFAULT_EFFORT_PREFIX = 'providerDefault.effort.'

async function getConfigValue(key: string): Promise<string | null> {
  try {
    const row = await db.config.findUnique({ where: { key } })
    return row?.value ?? null
  } catch {
    return null
  }
}

export async function getProviderDefaultOptions(provider: ProviderId): Promise<ProviderOptions> {
  let [savedModel, savedEffort] = await Promise.all([
    getConfigValue(`${DEFAULT_MODEL_PREFIX}${provider}`),
    getConfigValue(`${DEFAULT_EFFORT_PREFIX}${provider}`),
  ])

  // Backward compatibility fallback for gemini-cli to antigravity-cli
  if (provider === 'gemini-cli') {
    if (!savedModel) {
      savedModel = await getConfigValue(`${DEFAULT_MODEL_PREFIX}antigravity-cli`)
    }
    if (!savedEffort) {
      const legacyEffort = await getConfigValue(`${DEFAULT_EFFORT_PREFIX}antigravity-cli`)
      if (isReasoningEffort(legacyEffort)) {
        savedEffort = legacyEffort
      }
    }
  }

  return {
    provider,
    model: savedModel?.trim() || providerDefaultModel(provider),
    reasoningEffort: isReasoningEffort(savedEffort) ? savedEffort : providerDefaultEffort(provider),
  }
}

export async function getAllProviderDefaultOptions(): Promise<ProviderDefaults> {
  const entries = await Promise.all(
    ALL_PROVIDERS.map(async provider => [provider, await getProviderDefaultOptions(provider)] as const)
  )
  return Object.fromEntries(entries) as ProviderDefaults
}

export async function setProviderDefaultOptions(provider: ProviderId, options: ProviderOptions) {
  const writes: Promise<unknown>[] = []
  const model = options.model?.trim()
  if (model) {
    writes.push(db.config.upsert({
      where: { key: `${DEFAULT_MODEL_PREFIX}${provider}` },
      update: { value: model },
      create: { key: `${DEFAULT_MODEL_PREFIX}${provider}`, value: model },
    }))
  }
  if (isReasoningEffort(options.reasoningEffort)) {
    writes.push(db.config.upsert({
      where: { key: `${DEFAULT_EFFORT_PREFIX}${provider}` },
      update: { value: options.reasoningEffort },
      create: { key: `${DEFAULT_EFFORT_PREFIX}${provider}`, value: options.reasoningEffort },
    }))
  }
  await Promise.all(writes)
}

async function resolveProviderOptions(options?: ProviderOptions): Promise<ProviderOptions & { provider: ProviderId }> {
  const provider = await resolveProvider(options)
  const defaults = await getProviderDefaultOptions(provider)
  return {
    provider,
    model: options?.model?.trim() || defaults.model,
    reasoningEffort: isReasoningEffort(options?.reasoningEffort) ? options.reasoningEffort : defaults.reasoningEffort,
  }
}

/** Returns an AI SDK model instance for API providers. CLI providers return null. */
export async function getProviderModel(options?: ProviderOptions) {
  const resolved = await resolveProviderOptions(options)
  const { provider, model } = resolved

  if (provider === 'openai') {
    const k = await getApiKey('openai')
    if (!k) throw new Error('OpenAI API key not set. Add one in Settings.')
    return createOpenAI({ apiKey: k })(model ?? 'gpt-4o')
  }
  if (provider === 'gemini') {
    const k = await getApiKey('gemini')
    if (!k) throw new Error('Gemini API key not set. Add one in Settings.')
    return createGoogleGenerativeAI({ apiKey: k })(model ?? 'gemini-2.0-flash')
  }
  if (provider === 'anthropic') {
    const k = await getApiKey('anthropic')
    if (!k) throw new Error('Anthropic API key not set. Add one in Settings.')
    return createAnthropic({ apiKey: k })(model ?? 'claude-opus-4-7')
  }

  // CLI provider — caller should use streamCompletion / runCompletion directly.
  return null
}

// ─── Unified completion runners ──────────────────────────────────────────

interface CompletionOptions {
  system: string
  prompt: string
  maxOutputTokens?: number
  providerOptions?: ProviderOptions
}

/** Run a single non-streaming completion through whichever provider is active. */
export async function runCompletion({ system, prompt, maxOutputTokens = 8000, providerOptions }: CompletionOptions): Promise<string> {
  const options = await resolveProviderOptions(providerOptions)
  const provider = options.provider

  if (provider === 'none') throw new Error('No AI provider configured. Go to Settings to set one up.')
  if (provider === 'claude-code') return collect(streamFromCLI(prompt, system, options))
  if (provider === 'gemini-cli') return collect(streamFromGeminiCLI(prompt, system, options))
  if (provider === 'codex-cli') return collect(streamFromCodexCLI(prompt, system, options))

  const model = await getProviderModel(options)
  const result = await generateText({ model: model!, system, prompt, maxOutputTokens })
  return result.text
}

/** Run a streaming completion through whichever provider is active. */
export async function* streamCompletion({ system, prompt, maxOutputTokens = 16000, providerOptions }: CompletionOptions): AsyncGenerator<string> {
  const options = await resolveProviderOptions(providerOptions)
  const provider = options.provider

  if (provider === 'none') throw new Error('No AI provider configured. Go to Settings to set one up.')
  if (provider === 'claude-code') { yield* streamFromCLI(prompt, system, options); return }
  if (provider === 'gemini-cli') { yield* streamFromGeminiCLI(prompt, system, options); return }
  if (provider === 'codex-cli') { yield* streamFromCodexCLI(prompt, system, options); return }

  const model = await getProviderModel(options)
  const result = streamText({ model: model!, system, prompt, maxOutputTokens })
  for await (const chunk of result.textStream) yield chunk
}

export function describeProviderOptions(options: ProviderOptions): string {
  const provider = isProviderId(options.provider) ? options.provider : 'none'
  const label = PROVIDER_CATALOG[provider]?.label ?? provider
  const model = options.model?.trim()
  const effort = options.reasoningEffort
  return [label, model, effort ? `${effort} effort` : null].filter(Boolean).join(' · ')
}

async function collect(gen: AsyncGenerator<string>): Promise<string> {
  let out = ''
  for await (const chunk of gen) out += chunk
  return out
}
