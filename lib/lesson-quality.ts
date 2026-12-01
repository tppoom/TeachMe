import type { LessonContent, LessonExample, LessonExercise, LessonSection, Subtopic, LessonQuizQuestion } from '@/types/lesson'

const MIN_TEACHING_CHARS = 140
const FAKE_EXAMPLE_RE = /\buse\s+.+?\s+as\s+a\s+practical\s+checkpoint\b/i
const FAKE_FALLBACK_RE = /\b(?:This part of .+ is about|matters inside|Generation incomplete)\b/i

function cleanText(value: string | undefined): string {
  return (value ?? '').replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
}

function withoutHeadings(markdown: string): string {
  return markdown
    .split('\n')
    .filter(line => !/^\s*#{1,6}\s+\S/.test(line))
    .join('\n')
    .replace(/[-*•#`]/g, '')
    .trim()
}

function compact(value: string | undefined): string {
  return cleanText(value).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

function hasTeachingContent(markdown: string | undefined, subtopic?: Subtopic): boolean {
  const cleaned = cleanText(markdown)
  if (FAKE_EXAMPLE_RE.test(cleaned)) return false
  if (FAKE_FALLBACK_RE.test(cleaned)) return false

  // If there's a valid code block (suggesting a dense programming lesson),
  // we require a much lower prose character threshold (50 instead of 140)
  // to avoid overwriting rich, concise code-first lessons with stubs.
  const hasCodeBlock = /```[a-zA-Z]*\n[\s\S]+?\n```/.test(cleaned)
  const minChars = hasCodeBlock ? 50 : MIN_TEACHING_CHARS

  const body = withoutHeadings(cleaned)
  if (body.length < minChars) return false

  if (subtopic) {
    const bodyCompact = compact(body)
    const summaryCompact = compact(subtopic.summary)
    const titleCompact = compact(subtopic.title)
    if (summaryCompact && bodyCompact === summaryCompact) return false
    if (summaryCompact && bodyCompact.replace(summaryCompact, '').trim().length < 35) return false
    if (titleCompact && bodyCompact.replace(titleCompact, '').trim().length < 45) return false
  }

  return true
}

function splitForBullets(text: string): string[] {
  const sentences = cleanText(text)
    .split(/(?<=[.!?])\s+/)
    .map(s => s.replace(/\.$/, '').trim())
    .filter(Boolean)

  if (sentences.length >= 2) return sentences.slice(0, 4)
  if (sentences.length === 1) return [sentences[0]]
  return []
}

function incompleteSubtopicContent(subtopic: Subtopic, section: LessonSection): string {
  const bullets = splitForBullets(subtopic.summary || section.summary)
  const requiresCode = subtopic.formats?.includes('code_example')
  const reason = requiresCode
    ? 'The generation planned this as a code lesson, but the saved content did not include a complete runnable code block.'
    : 'The saved content did not include enough body material to teach this subtopic.'

  const details = bullets.length > 0
    ? bullets.map(item => `- Planned outcome: ${item}`).join('\n')
    : `- Planned subtopic: ${subtopic.title}\n- Chapter: ${section.title}`

  return [
    '## Generation incomplete',
    reason,
    '',
    `Subtopic: ${subtopic.title}`,
    '',
    details,
    '- Regenerate this course or chapter so TeachMe can rebuild the missing teaching content.',
  ].join('\n')
}

function normalizeExample(example: LessonExample, subtopicTitle: string): LessonExample | null {
  const title = cleanText(example.title)
  const body = cleanText(example.body)
  const code = cleanText(example.code)

  if (!body && !code) return null
  if (body && FAKE_EXAMPLE_RE.test(body) && !code) return null

  return {
    title: title || `${subtopicTitle} example`,
    body: body || `This example demonstrates ${subtopicTitle}. Read the code from top to bottom and notice how the idea is applied in a concrete case.`,
    code: code || undefined,
    language: cleanText(example.language) || undefined,
  }
}

function fallbackExercise(section: LessonSection, existing?: Partial<LessonExercise> | null): LessonExercise {
  const subtopicNames = (section.subtopics ?? [])
    .map(st => cleanText(st.title))
    .filter(Boolean)
    .slice(0, 3)
  const focus = subtopicNames.length > 0 ? subtopicNames.join(', ') : section.title
  const prompt = cleanText(existing?.prompt)
  const hint = cleanText(existing?.hint)
  const solution = cleanText(existing?.solution)

  return {
    prompt: prompt.length >= 40
      ? prompt
      : `Apply ${section.title}: choose a realistic situation where this chapter matters, then design the next action using ${focus}. Your answer should name the decision, the data or input involved, the expected result, and one mistake that would make the system unsafe or confusing.`,
    hint: hint.length >= 30
      ? hint
      : `Start from the chapter hook or one subtopic title. State the operation first, then explain which rule or mechanism from ${section.title} controls the correct answer.`,
    solution: solution.length >= 30
      ? solution
      : `A strong answer identifies the concrete operation, applies the relevant chapter mechanism, and explains the failure mode it prevents. It should connect the decision back to ${focus} instead of repeating the chapter title.`,
  }
}

function readObject(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

function normalizeQuiz(value: unknown): LessonQuizQuestion | null {
  const q = readObject(value)
  const question = typeof q.question === 'string' ? cleanText(q.question) : ''
  const options = Array.isArray(q.options) ? q.options.map(item => typeof item === 'string' ? cleanText(item) : '').filter(Boolean) : []
  const answer = typeof q.answer === 'string' ? cleanText(q.answer).toLowerCase().trim() : ''

  if (!question || options.length < 2 || !answer) return null

  const feedback = readObject(q.feedback)

  return {
    question,
    options,
    answer,
    feedback: Object.keys(feedback).length > 0
      ? {
          correct: typeof feedback.correct === 'string' ? cleanText(feedback.correct) : '',
          wrong: typeof feedback.wrong === 'string' ? cleanText(feedback.wrong) : '',
        }
      : undefined,
  }
}

function normalizeSubtopic(subtopic: Subtopic, section: LessonSection): Subtopic {
  const examples = (subtopic.examples ?? [])
    .map(example => normalizeExample(example, subtopic.title))
    .filter((example): example is LessonExample => example !== null)

  const quiz = (subtopic.quiz ?? [])
    .map(normalizeQuiz)
    .filter((q): q is LessonQuizQuestion => q !== null)

  const withExamples = { ...subtopic, examples, quiz, content: cleanText(subtopic.content) }
  if (hasTeachingContent(withExamples.content, withExamples)) return withExamples

  return {
    ...withExamples,
    content: incompleteSubtopicContent(withExamples, section),
  }
}

function normalizeSection(section: LessonSection): LessonSection {
  const base = {
    ...section,
    hook: cleanText(section.hook),
    content: cleanText(section.content),
    summary: cleanText(section.summary),
    keyPoints: (section.keyPoints ?? []).map(cleanText).filter(Boolean),
  }

  return {
    ...base,
    subtopics: base.subtopics?.map(subtopic => normalizeSubtopic(subtopic, base)),
    examples: base.examples
      ?.map(example => normalizeExample(example, base.title))
      .filter((example): example is LessonExample => example !== null),
    exercise: fallbackExercise(base, base.exercise),
  }
}

export function normalizeLessonContent(content: LessonContent): LessonContent {
  return {
    ...content,
    overview: cleanText(content.overview),
    summary: cleanText(content.summary),
    sections: content.sections.map(normalizeSection),
  }
}
