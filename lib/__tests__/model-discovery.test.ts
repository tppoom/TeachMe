import { describe, expect, it } from 'vitest'
import { parseCodexModelCache, mergeDiscoveredModels } from '../ai/model-discovery'
import { PROVIDER_CATALOG } from '../ai/provider-catalog'

describe('model discovery helpers', () => {
  it('extracts Codex model slugs from the local cache shape', () => {
    const json = JSON.stringify({
      models: [
        { slug: 'gpt-5.5', name: 'GPT 5.5' },
        { slug: 'gpt-5.4-mini', name: 'GPT 5.4 mini' },
        { name: 'missing slug' },
      ],
    })

    expect(parseCodexModelCache(json)).toEqual(['gpt-5.5', 'gpt-5.4-mini'])
  })

  it('keeps catalog fallbacks when discovery returns no models', () => {
    const merged = mergeDiscoveredModels(PROVIDER_CATALOG, { 'codex-cli': [] })

    expect(merged['codex-cli'].models).toEqual(PROVIDER_CATALOG['codex-cli'].models)
    expect(merged['codex-cli'].modelSource).toBe('fallback')
  })

  it('replaces catalog models with discovered models and keeps the saved default valid when possible', () => {
    const merged = mergeDiscoveredModels(PROVIDER_CATALOG, { 'codex-cli': ['gpt-5.5', 'gpt-5.4'] })

    expect(merged['codex-cli'].models).toEqual(['gpt-5.5', 'gpt-5.4'])
    expect(merged['codex-cli'].defaultModel).toBe('gpt-5.5')
    expect(merged['codex-cli'].modelSource).toBe('auto')
  })
})
