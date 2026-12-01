/**
 * Structured-output parsing for pipeline stages.
 *
 * Strategy: try strict JSON first; if that fails, run a markdown-heading
 * fallback parser. Stages call `extractStructured` with a schema descriptor
 * that lists expected fields. Smaller models that emit "## Field name" with
 * prose under each are accepted via the fallback.
 */

// ─── Type guards / coercion helpers ──────────────────────────────────────

export function isObject(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

export function asString(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback
}

export function asStringArray(v: unknown): string[] {
  if (!Array.isArray(v)) return []
  return v.filter((x): x is string => typeof x === 'string')
}

export function asNumber(v: unknown, fallback = 0): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback
}

export function asEnum<T extends string>(v: unknown, allowed: readonly T[], fallback: T): T {
  return typeof v === 'string' && (allowed as readonly string[]).includes(v) ? (v as T) : fallback
}

// ─── Strict JSON extraction ──────────────────────────────────────────────

/**
 * Extract a JSON object from raw model output. Strips code fences, finds the
 * outermost balanced { ... }, and parses it. Returns null on failure.
 */
export function extractJson(raw: string): unknown {
  if (!raw) return null

  // Strip `<thought>` or `<thinking>` blocks case-insensitively.
  let s = raw.replace(/<thought>[\s\S]*?<\/thought>/gi, '').replace(/<thinking>[\s\S]*?<\/thinking>/gi, '')
  // Strip unclosed thought/thinking tags that start before the first JSON brace
  s = s.replace(/<thought>[\s\S]*?(?={)/gi, '').replace(/<thinking>[\s\S]*?(?={)/gi, '')

  // Do not strip markdown fences here. Author output may contain fenced code
  // blocks inside JSON string fields, and removing the first/last fence would
  // destroy otherwise valid lesson JSON. The scanner below can parse objects
  // from prose-wrapped or ```json-wrapped responses by starting at the first {.
  s = s.trim()

  // Find outermost balanced { ... } using a simple scanner that tracks string state.
  const start = s.indexOf('{')
  if (start === -1) return null

  let depth = 0
  let inString = false
  let escape = false
  let clean = ''
  const stack: string[] = []

  for (let i = start; i < s.length; i++) {
    const ch = s[i]
    if (escape) {
      escape = false
      clean += ch
      continue
    }
    if (ch === '\\' && inString) {
      escape = true
      clean += ch
      continue
    }
    if (ch === '"') {
      inString = !inString
      clean += ch
      continue
    }
    if (inString) {
      // Escape literal newlines inside strings
      if (ch === '\n') {
        clean += '\\n'
      } else if (ch === '\r') {
        clean += '\\r'
      } else {
        clean += ch
      }
      continue
    }
    if (ch === '{') {
      depth++
      stack.push('}')
    } else if (ch === '[') {
      stack.push(']')
    } else if (ch === '}') {
      if (stack[stack.length - 1] === '}') {
        stack.pop()
        depth--
      }
    } else if (ch === ']') {
      if (stack[stack.length - 1] === ']') {
        stack.pop()
      }
    }
    clean += ch

    // If we've closed the outermost object, try parsing what we have
    if (depth === 0 && clean.endsWith('}')) {
      try {
        return JSON.parse(clean)
      } catch {
        // Continue scanning / repairing in case of earlier syntax error
      }
    }
  }

  // If the string ended but depth > 0 or inString is true, it was truncated!
  let repaired = clean
  if (inString) {
    repaired += '"'
  }
  
  // Clean up trailing commas before closing brackets
  repaired = repaired.replace(/,\s*([}\]])/g, '$1')

  // Automatically append the closing braces/brackets from our stack
  while (stack.length > 0) {
    repaired += stack.pop()
  }

  try {
    return JSON.parse(repaired)
  } catch {
    try {
      // Try to clean trailing commas one more time on the whole repaired string
      return JSON.parse(repaired.replace(/,\s*([}\]])/g, '$1'))
    } catch {
      return null
    }
  }
}

// ─── Markdown-heading fallback ───────────────────────────────────────────

/**
 * Parses a markdown-style structured response into a flat key→value map.
 *
 * Convention the prompts teach when JSON fails:
 *
 *   ## field_name
 *   value text...
 *   - list item
 *   - list item
 *
 *   ## another_field
 *   value...
 *
 * Returns an object whose keys are the heading text (snake_case) and values
 * are either the prose under the heading or an array of bullets.
 */
export function parseMarkdownSections(raw: string): Record<string, string | string[]> {
  const out: Record<string, string | string[]> = {}
  if (!raw) return out

  // Strip `<thought>` or `<thinking>` blocks case-insensitively.
  const cleanRaw = raw.replace(/<thought>[\s\S]*?<\/thought>/gi, '').replace(/<thinking>[\s\S]*?<\/thinking>/gi, '')

  const lines = cleanRaw.split('\n')
  let currentKey: string | null = null
  let buffer: string[] = []
  let listBuffer: string[] = []
  let mode: 'prose' | 'list' = 'prose'

  function flush() {
    if (!currentKey) return
    if (mode === 'list' && listBuffer.length > 0) {
      out[currentKey] = listBuffer.slice()
    } else {
      const txt = buffer.join('\n').trim()
      if (txt) out[currentKey] = txt
    }
    buffer = []
    listBuffer = []
    mode = 'prose'
  }

  for (const line of lines) {
    const heading = line.match(/^#{1,6}\s+(.+?)\s*$/)
    if (heading) {
      flush()
      currentKey = heading[1].toLowerCase().trim().replace(/\s+/g, '_')
      continue
    }
    if (!currentKey) continue
    const bullet = line.match(/^\s*[-*•]\s+(.+?)\s*$/)
    if (bullet) {
      mode = 'list'
      listBuffer.push(bullet[1].trim())
      continue
    }
    buffer.push(line)
  }
  flush()
  return out
}

// ─── Top-level "extract structured output" ───────────────────────────────

/**
 * Try strict JSON, then markdown fallback. Returns whichever parsed.
 *
 * The shape returned is `unknown` — callers must coerce with their own
 * shape-specific helpers (asString, asEnum, etc.).
 */
export function extractStructured(raw: string): { kind: 'json'; value: unknown } | { kind: 'markdown'; value: Record<string, string | string[]> } | null {
  const json = extractJson(raw)
  if (json !== null) return { kind: 'json', value: json }
  const md = parseMarkdownSections(raw)
  if (Object.keys(md).length > 0) return { kind: 'markdown', value: md }
  return null
}
