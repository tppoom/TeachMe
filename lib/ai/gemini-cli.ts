import { spawn } from 'child_process'

import type { ProviderOptions } from './provider-catalog'

function promptWithSystem(prompt: string, systemPrompt?: string): string {
  return systemPrompt ? `[SYSTEM]\n${systemPrompt}\n[/SYSTEM]\n\n${prompt}` : prompt
}

export function buildGeminiCLIPrintArgs(prompt: string, systemPrompt?: string): string[] {
  return [
    '--print',
    promptWithSystem(prompt, systemPrompt),
    '--dangerously-skip-permissions',
  ]
}

export async function* streamFromGeminiCLI(
  prompt: string,
  systemPrompt?: string,
  options?: ProviderOptions,
): AsyncGenerator<string> {
  const home = process.env.HOME || ''
  const env: Record<string, string | undefined> = {
    ...process.env,
    PATH: home ? `${home}/.local/bin:${process.env.PATH ?? ''}` : process.env.PATH,
  }
  if (options?.model) {
    env.ANTIGRAVITY_MODEL = options.model
  }
  if (options?.reasoningEffort) {
    env.ANTIGRAVITY_REASONING_EFFORT = options.reasoningEffort
  }
  const proc = spawn(
    process.env.TEACHME_GEMINI_BIN || process.env.TEACHME_ANTIGRAVITY_BIN || 'agy',
    buildGeminiCLIPrintArgs(prompt, systemPrompt),
    {
      env: env as NodeJS.ProcessEnv,
      cwd: '/tmp', // Run in an empty directory to skip expensive workspace indexing
      stdio: ['ignore', 'pipe', 'pipe'], // Prevent CLI from blocking on stdin
    }
  )

  let stderr = ''
  proc.stderr?.on('data', (d: Buffer) => { stderr += d.toString() })

  for await (const chunk of proc.stdout as AsyncIterable<Buffer>) {
    yield chunk.toString()
  }

  const code = await new Promise<number>(resolve => proc.on('close', resolve))
  if (code !== 0) throw new Error(`Gemini CLI failed (exit ${code}): ${stderr.trim() || 'no stderr'}`)
}
