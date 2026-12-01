import { readFile } from 'fs/promises'
import { homedir } from 'os'
import { join } from 'path'
import { PROVIDER_CATALOG, type ProviderCatalogEntry, type ProviderId } from './provider-catalog'

type DiscoveredModels = Partial<Record<ProviderId, string[]>>

function uniqueModels(models: string[]): string[] {
  return Array.from(new Set(models.map(m => m.trim()).filter(Boolean)))
}

export function parseCodexModelCache(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw) as { models?: unknown }
    if (!Array.isArray(parsed.models)) return []
    return uniqueModels(
      parsed.models
        .map(model => {
          if (!model || typeof model !== 'object') return ''
          const slug = (model as { slug?: unknown }).slug
          return typeof slug === 'string' ? slug : ''
        })
    )
  } catch {
    return []
  }
}

export function mergeDiscoveredModels(
  catalog: Record<ProviderId, ProviderCatalogEntry>,
  discovered: DiscoveredModels
): Record<ProviderId, ProviderCatalogEntry> {
  const next = {} as Record<ProviderId, ProviderCatalogEntry>
  for (const [provider, entry] of Object.entries(catalog) as [ProviderId, ProviderCatalogEntry][]) {
    const models = uniqueModels(discovered[provider] ?? [])
    if (models.length === 0) {
      next[provider] = { ...entry, modelSource: 'fallback', modelSourceLabel: 'Built-in fallback list' }
      continue
    }
    let label = 'Auto-detected from provider'
    if (provider === 'codex-cli') {
      label = 'Auto-detected from Codex cache'
    } else if (provider === 'claude-code') {
      label = 'Auto-detected from Anthropic API'
    } else if (provider === 'gemini-cli') {
      label = 'Auto-detected from Gemini API'
    }
    next[provider] = {
      ...entry,
      models,
      defaultModel: entry.defaultModel && models.includes(entry.defaultModel) ? entry.defaultModel : models[0],
      modelSource: 'auto',
      modelSourceLabel: label,
    }
  }
  return next
}

async function discoverCodexModels(): Promise<string[]> {
  const cachePath = join(homedir(), '.codex', 'models_cache.json')
  try {
    return parseCodexModelCache(await readFile(cachePath, 'utf8'))
  } catch {
    return []
  }
}

async function discoverOpenAIModels(apiKey?: string | null): Promise<string[]> {
  if (!apiKey) return []
  try {
    const res = await fetch('https://api.openai.com/v1/models', {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(2500),
    })
    if (!res.ok) return []
    const body = await res.json() as { data?: Array<{ id?: string }> }
    return uniqueModels((body.data ?? [])
      .map(model => model.id ?? '')
      .filter(id => /^(gpt|o\d|codex)/i.test(id))
      .sort())
  } catch {
    return []
  }
}

async function discoverGeminiModels(apiKey?: string | null): Promise<string[]> {
  if (!apiKey) return []
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`
    const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(2500) })
    if (!res.ok) return []
    const body = await res.json() as {
      models?: Array<{ name?: string; supportedGenerationMethods?: string[] }>
    }
    return uniqueModels((body.models ?? [])
      .filter(model => model.supportedGenerationMethods?.includes('generateContent'))
      .map(model => (model.name ?? '').replace(/^models\//, ''))
      .filter(id => id.includes('gemini'))
      .sort())
  } catch {
    return []
  }
}

async function discoverAnthropicModels(apiKey?: string | null): Promise<string[]> {
  if (!apiKey) return []
  try {
    const res = await fetch('https://api.anthropic.com/v1/models', {
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(2500),
    })
    if (!res.ok) return []
    const body = await res.json() as { data?: Array<{ id?: string }> }
    return uniqueModels((body.data ?? [])
      .map(model => model.id ?? '')
      .filter(id => id.startsWith('claude'))
      .sort())
  } catch {
    return []
  }
}

export async function getDiscoveredProviderCatalog(keys: {
  openai?: string | null
  gemini?: string | null
  anthropic?: string | null
} = {}): Promise<Record<ProviderId, ProviderCatalogEntry>> {
  const [codexModels, openaiModels, geminiModels, anthropicModels] = await Promise.all([
    discoverCodexModels(),
    discoverOpenAIModels(keys.openai),
    discoverGeminiModels(keys.gemini),
    discoverAnthropicModels(keys.anthropic),
  ])

  return mergeDiscoveredModels(PROVIDER_CATALOG, {
    'codex-cli': codexModels,
    'claude-code': anthropicModels,
    'gemini-cli': geminiModels,
    openai: openaiModels,
    gemini: geminiModels,
    anthropic: anthropicModels,
  })
}
