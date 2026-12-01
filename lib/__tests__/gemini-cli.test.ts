import { describe, expect, it } from 'vitest'
import { buildGeminiCLIPrintArgs } from '../ai/gemini-cli'

describe('buildGeminiCLIPrintArgs', () => {
  it('uses Gemini print mode for non-interactive prompts', () => {
    const args = buildGeminiCLIPrintArgs('User prompt', 'System prompt')

    expect(args).toEqual([
      '--print',
      '[SYSTEM]\nSystem prompt\n[/SYSTEM]\n\nUser prompt',
      '--dangerously-skip-permissions',
    ])
  })

  it('omits an empty system prompt', () => {
    expect(buildGeminiCLIPrintArgs('Prompt')).toEqual([
      '--print',
      'Prompt',
      '--dangerously-skip-permissions',
    ])
  })
})
