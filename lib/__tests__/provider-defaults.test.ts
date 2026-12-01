import { beforeEach, describe, expect, it, vi } from 'vitest'

const configFindUnique = vi.fn()
const configUpsert = vi.fn()

vi.mock('@/lib/db', () => ({
  db: {
    config: {
      findUnique: configFindUnique,
      upsert: configUpsert,
    },
  },
}))

describe('provider default options', () => {
  beforeEach(() => {
    vi.resetModules()
    configFindUnique.mockReset()
    configUpsert.mockReset()
  })

  it('falls back to catalog defaults when the user has not saved settings', async () => {
    configFindUnique.mockResolvedValue(null)
    const { getProviderDefaultOptions } = await import('../ai/provider')

    await expect(getProviderDefaultOptions('codex-cli')).resolves.toEqual({
      provider: 'codex-cli',
      model: 'gpt-5.4-mini',
      reasoningEffort: 'low',
    })
  })

  it('falls back to catalog defaults for Gemini CLI when the user has not saved settings', async () => {
    configFindUnique.mockResolvedValue(null)
    const { getProviderDefaultOptions } = await import('../ai/provider')

    await expect(getProviderDefaultOptions('gemini-cli')).resolves.toEqual({
      provider: 'gemini-cli',
      model: 'gemini-2.5-flash',
      reasoningEffort: 'medium',
    })
  })

  it('maps a legacy Antigravity CLI active provider to Gemini CLI', async () => {
    configFindUnique.mockResolvedValue({ value: 'antigravity-cli' })
    const { getActiveProvider } = await import('../ai/provider')

    await expect(getActiveProvider()).resolves.toBe('gemini-cli')
  })

  it('uses saved model and effort defaults for the selected provider', async () => {
    configFindUnique.mockImplementation(({ where }: { where: { key: string } }) => {
      if (where.key === 'providerDefault.model.codex-cli') return Promise.resolve({ value: 'gpt-5.5' })
      if (where.key === 'providerDefault.effort.codex-cli') return Promise.resolve({ value: 'high' })
      return Promise.resolve(null)
    })
    const { getProviderDefaultOptions } = await import('../ai/provider')

    await expect(getProviderDefaultOptions('codex-cli')).resolves.toEqual({
      provider: 'codex-cli',
      model: 'gpt-5.5',
      reasoningEffort: 'high',
    })
  })

  it('saves default model and effort independently', async () => {
    const { setProviderDefaultOptions } = await import('../ai/provider')

    await setProviderDefaultOptions('codex-cli', { model: 'gpt-5.5', reasoningEffort: 'medium' })

    expect(configUpsert).toHaveBeenCalledWith({
      where: { key: 'providerDefault.model.codex-cli' },
      update: { value: 'gpt-5.5' },
      create: { key: 'providerDefault.model.codex-cli', value: 'gpt-5.5' },
    })
    expect(configUpsert).toHaveBeenCalledWith({
      where: { key: 'providerDefault.effort.codex-cli' },
      update: { value: 'medium' },
      create: { key: 'providerDefault.effort.codex-cli', value: 'medium' },
    })
  })
})
