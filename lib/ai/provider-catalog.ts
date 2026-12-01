export type ProviderId =
  | 'none'
  | 'claude-code'
  | 'gemini-cli'
  | 'codex-cli'
  | 'anthropic'
  | 'openai'
  | 'gemini'

export type ReasoningEffort = 'low' | 'medium' | 'high' | 'xhigh'

export interface ProviderOptions {
  provider?: ProviderId
  model?: string
  reasoningEffort?: ReasoningEffort
}

export type ProviderDefaults = Record<ProviderId, ProviderOptions>

export interface ProviderCatalogEntry {
  id: ProviderId
  label: string
  note: string
  kind: 'cli' | 'api' | 'none'
  keyKind?: 'anthropic' | 'openai' | 'gemini'
  cliCmd?: string
  models: string[]
  defaultModel?: string
  efforts?: ReasoningEffort[]
  defaultEffort?: ReasoningEffort
  modelSource?: 'auto' | 'fallback'
  modelSourceLabel?: string
}

export const CLI_IDS: ProviderId[] = ['claude-code', 'gemini-cli', 'codex-cli']
export const API_IDS: ProviderId[] = ['anthropic', 'openai', 'gemini']
export const ALL_PROVIDERS: ProviderId[] = ['none', ...CLI_IDS, ...API_IDS]

export const PROVIDER_CATALOG: Record<ProviderId, ProviderCatalogEntry> = {
  none: {
    id: 'none',
    label: 'None',
    note: 'No provider selected.',
    kind: 'none',
    models: [],
  },
  'claude-code': {
    id: 'claude-code',
    label: 'Claude Code CLI',
    note: 'Runs the `claude` command locally.',
    kind: 'cli',
    cliCmd: 'claude',
    models: ['sonnet', 'opus', 'claude-sonnet-4-6', 'claude-opus-4-7'],
    defaultModel: 'sonnet',
    efforts: ['low', 'medium', 'high', 'xhigh'],
    defaultEffort: 'medium',
  },
  'gemini-cli': {
    id: 'gemini-cli',
    label: 'Gemini CLI',
    note: 'Runs the `agy` command locally.',
    kind: 'cli',
    cliCmd: 'agy',
    models: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-pro'],
    defaultModel: 'gemini-2.5-flash',
    efforts: ['low', 'medium', 'high', 'xhigh'],
    defaultEffort: 'medium',
    modelSourceLabel: 'CLI default model',
  },
  'codex-cli': {
    id: 'codex-cli',
    label: 'Codex CLI',
    note: 'Runs the `codex` command locally.',
    kind: 'cli',
    cliCmd: 'codex',
    models: ['gpt-5.4-mini', 'gpt-5.5', 'gpt-5.4', 'gpt-5.3-codex'],
    defaultModel: 'gpt-5.4-mini',
    efforts: ['low', 'medium', 'high', 'xhigh'],
    defaultEffort: 'low',
  },
  anthropic: {
    id: 'anthropic',
    label: 'Claude API',
    note: 'Uses your Anthropic API key.',
    kind: 'api',
    keyKind: 'anthropic',
    models: ['claude-opus-4-7', 'claude-sonnet-4-6'],
    defaultModel: 'claude-opus-4-7',
  },
  openai: {
    id: 'openai',
    label: 'OpenAI API',
    note: 'Uses your OpenAI API key.',
    kind: 'api',
    keyKind: 'openai',
    models: ['gpt-4o', 'gpt-4o-mini'],
    defaultModel: 'gpt-4o',
  },
  gemini: {
    id: 'gemini',
    label: 'Gemini API',
    note: 'Uses your Google API key.',
    kind: 'api',
    keyKind: 'gemini',
    models: ['gemini-2.0-flash', 'gemini-1.5-pro'],
    defaultModel: 'gemini-2.0-flash',
  },
}

export function isProviderId(value: unknown): value is ProviderId {
  return typeof value === 'string' && (ALL_PROVIDERS as string[]).includes(value)
}

export function isReasoningEffort(value: unknown): value is ReasoningEffort {
  return typeof value === 'string' && ['low', 'medium', 'high', 'xhigh'].includes(value)
}

export function providerDefaultModel(provider: ProviderId): string | undefined {
  return PROVIDER_CATALOG[provider]?.defaultModel
}

export function providerDefaultEffort(provider: ProviderId): ReasoningEffort | undefined {
  return PROVIDER_CATALOG[provider]?.defaultEffort
}
