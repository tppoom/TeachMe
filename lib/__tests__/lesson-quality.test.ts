import { describe, expect, it } from 'vitest'
import { normalizeLessonContent } from '@/lib/lesson-quality'
import type { LessonContent } from '@/types/lesson'

describe('normalizeLessonContent', () => {
  it('removes empty examples and repairs code-only examples', () => {
    const content = normalizeLessonContent({
      overview: 'A course',
      summary: 'Done',
      sections: [
        {
          id: 'c1',
          title: 'Chapter',
          keyPoints: ['Use strict mode'],
          summary: 'You can configure TypeScript safely.',
          subtopics: [
            {
              id: 'c1-1',
              title: 'Strict compiler',
              summary: 'The compiler catches unsafe JavaScript habits.',
              content: '## Summary\n- Turn on `strict` before production.',
              formats: ['definition'],
              examples: [
                { title: '', body: '' },
                { title: '', body: '', code: 'const enabled: boolean = true', language: 'ts' },
              ],
              commonMistakes: [],
              visuals: [],
            },
          ],
        },
      ],
    } satisfies LessonContent)

    const examples = content.sections[0].subtopics?.[0].examples ?? []
    expect(examples).toHaveLength(1)
    expect(examples[0].title).toBe('Strict compiler example')
    expect(examples[0].body).toContain('Strict compiler')
    expect(examples[0].code).toBe('const enabled: boolean = true')
  })

  it('marks heading-only subtopic content as incomplete instead of inventing a fake lesson', () => {
    const content = normalizeLessonContent({
      overview: 'A course',
      summary: 'Done',
      sections: [
        {
          id: 'c1',
          title: 'Chapter',
          keyPoints: ['Know what lives on the stack and heap'],
          summary: 'You can explain how Java stores objects and values.',
          subtopics: [
            {
              id: 'c1-1',
              title: 'Stack vs heap',
              summary: 'Stack frames hold local execution state; heap memory holds objects that can outlive a method call.',
              content: '## Mental model\n## Recap',
              formats: ['mental_model', 'recap'],
              examples: [],
              commonMistakes: [],
              visuals: [],
            },
          ],
        },
      ],
    } satisfies LessonContent)

    const subtopic = content.sections[0].subtopics?.[0]
    expect(subtopic?.content).toContain('## Generation incomplete')
    expect(subtopic?.content).toContain('The saved content did not include enough body material')
    expect(subtopic?.content).toContain('Planned outcome: Stack frames hold local execution state')
  })

  it('rejects fake checkpoint examples and summary-only content', () => {
    const content = normalizeLessonContent({
      overview: 'A course',
      summary: 'Done',
      sections: [
        {
          id: 'c1',
          title: 'Programming basics',
          keyPoints: ['Programs run one instruction at a time'],
          summary: 'You can track how program state changes while code runs.',
          subtopics: [
            {
              id: 'c1-1',
              title: 'How programs actually run',
              summary: 'The learner understands code as a sequence of state changes rather than a static page of text.',
              content: [
                '## Summary',
                'The learner understands code as a sequence of state changes rather than a static page of text.',
                '',
                '## Example',
                'Use How programs actually run as a practical checkpoint: explain the idea in your own words, then connect it to Programming Variables, Control Flow, and Program State.',
              ].join('\n'),
              formats: ['mental_model', 'recap'],
              examples: [],
              commonMistakes: [],
              visuals: [],
            },
          ],
        },
      ],
    } satisfies LessonContent)

    const subtopic = content.sections[0].subtopics?.[0]
    expect(subtopic?.content).toContain('## Generation incomplete')
    expect(subtopic?.content).toContain('How programs actually run')
    expect(subtopic?.content).not.toContain('practical checkpoint')
  })

  it('does not inject unrelated JavaScript examples into framework chapters', () => {
    const content = normalizeLessonContent({
      overview: 'A course',
      summary: 'Done',
      sections: [
        {
          id: 'c1',
          title: 'Data Access and Financial Transactions',
          keyPoints: ['Use transactions to protect multi-step writes'],
          summary: 'Connect your domain to relational databases using Spring Repositories and enforce ACID properties.',
          subtopics: [
            {
              id: 'c1-1',
              title: 'Declarative Transaction Management',
              summary: 'You will use @Transactional to ensure multi-step database writes either completely succeed or completely rollback.',
              content: 'You will use @Transactional to ensure multi-step database writes either completely succeed or completely rollback.',
              formats: ['definition'],
              examples: [],
              commonMistakes: [],
              visuals: [],
            },
          ],
        },
      ],
    } satisfies LessonContent)

    const subtopic = content.sections[0].subtopics?.[0]
    expect(subtopic?.content).toContain('@Transactional')
    expect(subtopic?.content).toContain('Generation incomplete')
    expect(subtopic?.content).not.toContain('let count = 0')
    expect(subtopic?.content).not.toContain('console.log')
  })

  it('treats old generic fallback prose as invalid stored content', () => {
    const content = normalizeLessonContent({
      overview: 'A course',
      summary: 'Done',
      sections: [
        {
          id: 'c1',
          title: 'Foundational Paradigms',
          keyPoints: [],
          summary: 'Use object-oriented design correctly.',
          subtopics: [
            {
              id: 'c1-1',
              title: 'Object-Oriented Design',
              summary: 'Organize code around encapsulated behavior and interfaces.',
              content: [
                '## What you need to know',
                'This part of Foundational Paradigms is about Object-Oriented Design.',
                '',
                '## Example',
                'Object-Oriented Design matters inside Foundational Paradigms because it changes what the learner can safely do in a real system.',
              ].join('\n'),
              formats: ['definition', 'code_example'],
              examples: [],
              commonMistakes: [],
              visuals: [],
            },
          ],
        },
      ],
    } satisfies LessonContent)

    const subtopic = content.sections[0].subtopics?.[0]
    expect(subtopic?.content).toContain('## Generation incomplete')
    expect(subtopic?.content).toContain('planned this as a code lesson')
    expect(subtopic?.content).not.toContain('matters inside')
  })

  it('repairs empty try-it-yourself exercises so the block never renders blank', () => {
    const content = normalizeLessonContent({
      overview: 'A course',
      summary: 'Done',
      sections: [
        {
          id: 'c1',
          title: 'Web API Foundations',
          keyPoints: ['Map HTTP methods to resource operations'],
          summary: 'You can design a basic REST endpoint.',
          subtopics: [
            {
              id: 'c1-1',
              title: 'RESTful Principles and HTTP',
              summary: 'Learners understand how HTTP methods and status codes map to API actions.',
              content: '## Definition\nREST maps resources to URLs and uses HTTP methods to describe the operation.',
              formats: ['definition'],
              examples: [],
              commonMistakes: [],
              visuals: [],
            },
          ],
          exercise: {
            prompt: '',
            hint: '',
            solution: 'METHOD: PATCH\nURL: /users/usr_88',
          },
        },
      ],
    } satisfies LessonContent)

    const exercise = content.sections[0].exercise
    expect(exercise?.prompt).toContain('Web API Foundations')
    expect(exercise?.prompt.length).toBeGreaterThan(80)
    expect(exercise?.hint.length).toBeGreaterThan(40)
    expect(exercise?.solution).toContain('METHOD: PATCH')
  })
})
