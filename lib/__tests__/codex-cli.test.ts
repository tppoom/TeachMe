import { beforeEach, describe, expect, it } from 'vitest'
import { buildCodexExecArgs } from '../ai/codex-cli'

describe('buildCodexExecArgs', () => {
  beforeEach(() => {
    delete process.env.TEACHME_CODEX_MODEL
    delete process.env.TEACHME_CODEX_REASONING
  })

  it('uses isolated fast defaults for TeachMe generation', () => {
    const args = buildCodexExecArgs('User prompt', 'System prompt')

    expect(args).toEqual(expect.arrayContaining([
      'exec',
      '--ephemeral',
      '--ignore-rules',
      '--ignore-user-config',
      '--sandbox',
      'read-only',
      '-m',
      'gpt-5.4-mini',
      '-c',
      'model_reasoning_effort="low"',
    ]))
    expect(args.at(-1)).toContain('[SYSTEM]\nSystem prompt\n[/SYSTEM]\n\nUser prompt')
  })

  it('allows model and reasoning overrides through environment variables', () => {
    process.env.TEACHME_CODEX_MODEL = 'gpt-5.5'
    process.env.TEACHME_CODEX_REASONING = 'medium'

    expect(buildCodexExecArgs('Prompt')).toEqual(expect.arrayContaining([
      '-m',
      'gpt-5.5',
      '-c',
      'model_reasoning_effort="medium"',
    ]))
  })

  it('prefers per-request options over environment defaults', () => {
    process.env.TEACHME_CODEX_MODEL = 'gpt-5.5'
    process.env.TEACHME_CODEX_REASONING = 'high'

    expect(buildCodexExecArgs('Prompt', undefined, {
      provider: 'codex-cli',
      model: 'gpt-5.4',
      reasoningEffort: 'medium',
    })).toEqual(expect.arrayContaining([
      '-m',
      'gpt-5.4',
      '-c',
      'model_reasoning_effort="medium"',
    ]))
  })
})
