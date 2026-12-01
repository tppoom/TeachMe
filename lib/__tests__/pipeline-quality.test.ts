import { describe, expect, it } from 'vitest'
import { runGlobalVerify, validateChapterQuality } from '@/lib/ai/pipeline'
import type { Atlas, ChapterPlan, Syllabus } from '@/lib/ai/pipeline-types'
import type { LessonSection } from '@/types/lesson'

const chapter: ChapterPlan = {
  id: 'c1',
  type: 'skill',
  title: 'Spring Data Repositories',
  objective: 'After this chapter, the learner can use repositories to persist data.',
  hook: 'A banking transfer must save both sides of a change.',
  summary: 'Use repositories for data access.',
  teaches: ['n1'],
  subtopics: [
    {
      id: 'c1-1',
      title: 'Repository Interfaces',
      summary: 'The learner can define a Spring Data repository and call it from a service.',
      teaches: ['n1'],
      formats: ['definition', 'code_example', 'recap'],
      codeExamples: [
        {
          purpose: 'basic',
          language: 'java',
          scenario: 'Define a repository and use it to find an account.',
        },
      ],
      visualHint: 'none',
      commonMistakes: [],
    },
  ],
}

const baseSection: LessonSection = {
  id: 'c1',
  title: 'Spring Data Repositories',
  objective: chapter.objective,
  hook: chapter.hook,
  keyPoints: [],
  summary: chapter.summary,
  visuals: [],
  exercise: null,
  subtopics: [
    {
      id: 'c1-1',
      title: 'Repository Interfaces',
      summary: 'The learner can define a Spring Data repository and call it from a service.',
      content: '',
      formats: ['definition', 'code_example', 'recap'],
      examples: [],
      commonMistakes: [],
      visuals: [],
      quiz: [],
    },
  ],
}

const atlas: Atlas = {
  nodes: [
    {
      id: 'n1',
      name: 'Repository Interfaces',
      description: 'Spring Data interfaces that generate data access methods.',
      kind: 'core',
      dependsOn: [],
      alreadyKnown: false,
      fromReference: [],
      suggestedShape: 'syntax',
    },
  ],
  prerequisiteGaps: [],
  summary: { nodeCount: 1, prerequisites: 0, core: 1, advanced: 0, referenceCovered: 0 },
}

const syllabus: Syllabus = {
  overview: 'A Spring course.',
  summary: 'The learner can use repositories.',
  prerequisiteTopics: [],
  learningObjectives: [],
  knowledgeGaps: [],
  referenceCoverage: [],
  chapters: [chapter],
}

describe('pipeline quality gates', () => {
  it('rejects planned code-example subtopics that contain prose but no inline code block', () => {
    const section: LessonSection = {
      ...baseSection,
      subtopics: [
        {
          ...baseSection.subtopics![0],
          content: '## Definition\nA repository abstracts database access so services do not write SQL directly.',
        },
      ],
    }

    expect(validateChapterQuality(chapter, section)).toEqual(expect.arrayContaining([
      expect.stringContaining('has no fenced code block in content'),
      expect.stringContaining('no "▶ Output:" block'),
    ]))
  })

  it('accepts code-first subtopics with fenced code and output close to the explanation', () => {
    const section: LessonSection = {
      ...baseSection,
      subtopics: [
        {
          ...baseSection.subtopics![0],
          content: [
            '## Definition',
            'A repository is a typed interface that Spring implements at runtime.',
            '',
            '## In real code',
            'The service asks for a repository and calls a method. The repository owns the database lookup.',
            '',
            '```java',
            'import org.springframework.data.jpa.repository.JpaRepository;',
            '',
            'interface AccountRepository extends JpaRepository<Account, Long> {',
            '    Account findByNumber(String number); // Spring builds this query from the method name',
            '}',
            '```',
            '',
            '▶ Output:',
            'findByNumber("A-100") returns the matching Account row.',
            '',
            '- The interface declares intent; Spring supplies the implementation.',
            '- The service stays focused on business rules.',
          ].join('\n'),
        },
      ],
    }

    expect(validateChapterQuality(chapter, section)).toEqual([])
  })

  it('reports code-quality failures in global verification before a course is persisted', () => {
    const corrections = runGlobalVerify(atlas, syllabus, [baseSection])

    expect(corrections).toEqual(expect.arrayContaining([
      expect.stringContaining('quality gate'),
      expect.stringContaining('Repository Interfaces'),
    ]))
  })
})
