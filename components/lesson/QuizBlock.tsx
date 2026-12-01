'use client'
import { useState } from 'react'
import type { LessonQuizQuestion } from '@/types/lesson'
import { inline } from './inline-md'
import { labelsFor } from './labels'

function SparklesIcon() {
  return (
    <svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m11.314 11.314l.707.707M12 7a5 5 0 100 10 5 5 0 000-10z"/>
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}

function CrossIcon() {
  return (
    <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  )
}

export function QuizBlock({ question, index, language }: { question: LessonQuizQuestion; index: number; language?: string }) {
  const [selected, setSelected] = useState<string | null>(null)
  const [showFeedback, setShowFeedback] = useState(false)
  const L = labelsFor(language)

  const isCorrect = selected === question.answer.trim().toLowerCase()

  return (
    <div
      className="rounded-[14px] overflow-hidden my-6 transition-all duration-300"
      style={{
        border: showFeedback
          ? isCorrect
            ? '1px solid var(--success)'
            : '1px solid var(--warning)'
          : selected
          ? '1px solid var(--accent)'
          : '1px solid var(--border)',
        background: 'var(--bg-elev)',
        boxShadow: selected ? '0 4px 12px rgba(0,0,0,0.02)' : 'none',
      }}
    >
      {/* Header banner */}
      <div
        className="px-5 py-3 flex items-center gap-2.5 transition-all duration-300"
        style={{
          background: showFeedback
            ? isCorrect
              ? 'var(--success-soft)'
              : 'var(--warning-soft)'
            : selected
            ? 'var(--accent-soft)'
            : 'var(--bg-sunken)',
          borderBottom: '1px solid var(--border)',
          color: showFeedback
            ? isCorrect
              ? 'var(--success)'
              : 'var(--warning)'
            : selected
            ? 'var(--accent)'
            : 'var(--fg-3)',
        }}
      >
        <SparklesIcon />
        <span className="text-[10px] font-bold uppercase tracking-[0.12em]">
          🧠 {L.watchOut ? 'Quick Check' : 'Concept Check'}
        </span>
        <span className="text-[10px] opacity-60">· Question {index + 1}</span>
      </div>

      <div className="p-5 space-y-4">
        {/* Question prompt */}
        <p
          className="text-[15.5px] font-medium leading-[1.65]"
          style={{ color: 'var(--fg)', fontFamily: 'var(--font-general-sans, system-ui)' }}
        >
          {inline(question.question)}
        </p>

        {/* Options grid */}
        <div className="grid gap-2.5">
          {question.options.map((opt, i) => {
            const letter = String.fromCharCode(97 + i) // 'a', 'b', 'c', 'd'
            const isSelected = selected === letter
            const isAnswerKey = letter === question.answer.trim().toLowerCase()

            let borderStyle = '1px solid var(--border)'
            let bgStyle = 'transparent'
            let colorStyle = 'var(--fg-2)'
            let fontWeight = 400

            if (isSelected) {
              fontWeight = 500
              if (showFeedback) {
                if (isCorrect) {
                  borderStyle = '1.5px solid var(--success)'
                  bgStyle = 'var(--success-soft)'
                  colorStyle = 'var(--success)'
                } else {
                  borderStyle = '1.5px solid var(--warning)'
                  bgStyle = 'var(--warning-soft)'
                  colorStyle = 'var(--warning)'
                }
              } else {
                borderStyle = '1.5px solid var(--accent)'
                bgStyle = 'var(--accent-soft)'
                colorStyle = 'var(--accent)'
              }
            } else if (showFeedback && isAnswerKey) {
              // Highlight the correct answer if the user got it wrong
              borderStyle = '1.5px dashed var(--success)'
              bgStyle = 'var(--success-soft)'
              colorStyle = 'var(--success)'
            }

            return (
              <button
                key={letter}
                onClick={() => {
                  if (showFeedback) return
                  setSelected(letter)
                }}
                disabled={showFeedback}
                className="w-full text-left px-4 py-3.5 rounded-[10px] text-[14.5px] leading-[1.6] transition-all duration-200 flex gap-3.5 items-baseline cursor-pointer disabled:cursor-default"
                style={{
                  border: borderStyle,
                  background: bgStyle,
                  color: colorStyle,
                  fontWeight,
                }}
              >
                <span
                  className="font-mono text-[11px] font-bold w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{
                    background: isSelected
                      ? showFeedback
                        ? isCorrect
                          ? 'var(--success-soft)'
                          : 'var(--warning-soft)'
                        : 'var(--accent-soft)'
                      : 'var(--bg-sunken)',
                    border: '1px solid currentColor',
                  }}
                >
                  {letter.toUpperCase()}
                </span>
                <span className="flex-1">{inline(opt)}</span>
              </button>
            )
          })}
        </div>

        {/* Action button */}
        {selected && !showFeedback && (
          <button
            onClick={() => setShowFeedback(true)}
            className="px-4.5 py-2 text-[13px] font-semibold rounded-[8px] text-white transition-all duration-150 active:scale-[0.98] cursor-pointer hover:opacity-95"
            style={{
              background: 'var(--accent)',
              boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
            }}
          >
            Submit Answer
          </button>
        )}

        {/* Feedback block */}
        {showFeedback && (
          <div
            className="rounded-[10px] p-4 text-[14px] leading-[1.65] flex gap-3 items-start animate-fade-in"
            style={{
              border: isCorrect ? '1px solid var(--success)' : '1px solid var(--warning)',
              background: isCorrect ? 'var(--success-soft)' : 'var(--warning-soft)',
              color: isCorrect ? 'var(--success)' : 'var(--warning)',
            }}
          >
            <div className="mt-0.5 flex-shrink-0">
              {isCorrect ? <CheckIcon /> : <CrossIcon />}
            </div>
            <div>
              {isCorrect ? (
                <span>
                  <strong>✓ Correct!</strong> {question.feedback?.correct ? inline(question.feedback.correct) : 'Great job!'}
                </span>
              ) : (
                <span>
                  <strong>✗ Incorrect.</strong> {question.feedback?.wrong ? inline(question.feedback.wrong) : 'Take another look at the concept above.'}
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
