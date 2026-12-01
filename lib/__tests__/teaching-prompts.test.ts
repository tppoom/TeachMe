import { describe, expect, it } from 'vitest'
import { SUBTOPIC_DEPTH_FLOOR, SUBTOPIC_FORMATTING_RULES } from '@/lib/ai/teaching'

describe('teaching prompt depth requirements', () => {
  it('requires full teaching substance instead of compact summary pages', () => {
    expect(SUBTOPIC_DEPTH_FLOOR).toContain('HIGH DENSITY')
    expect(SUBTOPIC_DEPTH_FLOOR).toContain('code examples')
  })

  it('requires inline code and output markers for code-example subtopics', () => {
    expect(SUBTOPIC_FORMATTING_RULES).toContain('PRIMARY code block DIRECTLY inside the content field')
    expect(SUBTOPIC_FORMATTING_RULES).toContain('▶ Output:')
    expect(SUBTOPIC_FORMATTING_RULES).toContain('Never produce a code-teaching subtopic with only prose')
  })
})
