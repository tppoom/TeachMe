import { describe, expect, it } from 'vitest'
import { extractJson, parseMarkdownSections } from '../ai/structured'

describe('structured output parser', () => {
  describe('extractJson', () => {
    it('successfully extracts balanced JSON', () => {
      const raw = 'Here is the result:\n```json\n{"hello": "world"}\n```'
      expect(extractJson(raw)).toEqual({ hello: 'world' })
    })

    it('successfully strips <thought> tags before parsing JSON', () => {
      const raw = '<thought>\nInside thinking, I might say {"not": "valid"} or write unmatched brackets {.\n</thought>\n```json\n{"hello": "world"}\n```'
      expect(extractJson(raw)).toEqual({ hello: 'world' })
    })

    it('successfully strips <thinking> tags before parsing JSON', () => {
      const raw = '<thinking>\nThinking about {"nodes": []} and formatting.\n</thinking>\n{"nodes": ["a", "b"]}'
      expect(extractJson(raw)).toEqual({ nodes: ['a', 'b'] })
    })

    it('successfully strips unclosed <thought> tags before JSON', () => {
      const raw = '<thought>I am thinking about this forever...\n{"hello": "world"}'
      expect(extractJson(raw)).toEqual({ hello: 'world' })
    })

    it('does not mistake fenced code inside JSON string content for an outer markdown fence', () => {
      const raw = JSON.stringify({
        subtopics: [
          {
            content: [
              '## In real code',
              '',
              '```java',
              'class Account {}',
              '```',
              '',
              '▶ Output:',
              'compiled',
            ].join('\n'),
          },
        ],
      })

      expect(extractJson(raw)).toEqual({
        subtopics: [
          {
            content: [
              '## In real code',
              '',
              '```java',
              'class Account {}',
              '```',
              '',
              '▶ Output:',
              'compiled',
            ].join('\n'),
          },
        ],
      })
    })

    it('successfully escapes literal unescaped newlines in strings', () => {
      const raw = '{\n  "description": "This is line 1.\nThis is line 2."\n}'
      expect(extractJson(raw)).toEqual({ description: 'This is line 1.\nThis is line 2.' })
    })

    it('successfully cleans trailing commas', () => {
      const raw = '{\n  "nodes": ["a", "b",],\n  "done": true,\n}'
      expect(extractJson(raw)).toEqual({ nodes: ['a', 'b'], done: true })
    })

    it('successfully balances and parses truncated JSON', () => {
      const raw = '{\n  "nodes": [\n    {"id": "node-1", "name": "Prerequisites"\n'
      expect(extractJson(raw)).toEqual({
        nodes: [
          { id: 'node-1', name: 'Prerequisites' }
        ]
      })
    })

    it('returns null on invalid JSON', () => {
      expect(extractJson('invalid text')).toBeNull()
    })
  })

  describe('parseMarkdownSections', () => {
    it('successfully parses sections while skipping thoughts', () => {
      const raw = '<thought>\nThinking about outline.\n</thought>\n## title\nHello World\n## list\n- one\n- two'
      expect(parseMarkdownSections(raw)).toEqual({
        title: 'Hello World',
        list: ['one', 'two'],
      })
    })
  })
})
