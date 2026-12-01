import { spawn } from 'child_process'
import type { ProviderOptions, ReasoningEffort } from './provider-catalog'
import { isReasoningEffort, providerDefaultEffort, providerDefaultModel } from './provider-catalog'

const DEFAULT_CODEX_TIMEOUT_MS = 15 * 60 * 1000

function codexModel(options?: ProviderOptions): string {
  return options?.model?.trim()
    || process.env.TEACHME_CODEX_MODEL?.trim()
    || providerDefaultModel('codex-cli')
    || 'gpt-5.4-mini'
}

function codexReasoning(options?: ProviderOptions): ReasoningEffort {
  if (isReasoningEffort(options?.reasoningEffort)) return options.reasoningEffort
  const value = process.env.TEACHME_CODEX_REASONING?.trim()
  return isReasoningEffort(value) ? value : (providerDefaultEffort('codex-cli') ?? 'low')
}

function codexTimeoutMs(): number {
  const value = Number(process.env.TEACHME_CODEX_TIMEOUT_MS)
  return Number.isFinite(value) && value > 0 ? value : DEFAULT_CODEX_TIMEOUT_MS
}

export function buildCodexExecArgs(prompt: string, systemPrompt?: string, options?: ProviderOptions): string[] {
  const fullPrompt = systemPrompt
    ? `[SYSTEM]\n${systemPrompt}\n[/SYSTEM]\n\n${prompt}`
    : prompt

  return [
    'exec',
    '--skip-git-repo-check',
    '--ephemeral',
    '--ignore-rules',
    '--ignore-user-config',
    '--sandbox', 'read-only',
    '-m', codexModel(options),
    '-c', `model_reasoning_effort="${codexReasoning(options)}"`,
    fullPrompt,
  ]
}

/**
 * Stream text from the Codex CLI (OpenAI's `codex` command).
 *
 * Codex has no first-class `--system-prompt` flag, so we prepend the system
 * prompt to the user prompt with a clear separator. We invoke `codex exec`
 * for non-interactive runs that emit the model's output to stdout.
 *
 * The user's Codex config may be tuned for agentic coding work, which is much
 * slower than TeachMe needs. This adapter runs Codex in an isolated, read-only,
 * low-reasoning mode and keeps stdout as model text only.
 *
 * Falls back gracefully if `codex` is not installed — the caller will see
 * a clear "command not found" error and can switch providers.
 */
export async function* streamFromCodexCLI(
  prompt: string,
  systemPrompt?: string,
  options?: ProviderOptions,
): AsyncGenerator<string> {
  const args = buildCodexExecArgs(prompt, systemPrompt, options)

  const proc = spawn('codex', args, {
    env: process.env,
    stdio: ['ignore', 'pipe', 'pipe'],
  })

  let stderr = ''
  let timedOut = false
  const exit = new Promise<number | null>((resolve, reject) => {
    proc.once('error', reject)
    proc.once('close', resolve)
  })
  const timeout = setTimeout(() => {
    timedOut = true
    proc.kill('SIGTERM')
  }, codexTimeoutMs())

  proc.stderr?.on('data', (d: Buffer) => { stderr += d.toString() })

  for await (const chunk of proc.stdout as AsyncIterable<Buffer>) {
    yield chunk.toString()
  }

  const code = await exit
  clearTimeout(timeout)
  if (timedOut) throw new Error(`Codex CLI timed out after ${Math.round(codexTimeoutMs() / 1000)}s`)
  if (code !== 0) throw new Error(`Codex CLI failed (exit ${code}): ${stderr.trim() || 'no stderr'}`)
}
