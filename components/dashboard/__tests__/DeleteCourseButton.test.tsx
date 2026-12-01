import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DeleteCourseButton } from '../DeleteCourseButton'

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    refresh: vi.fn(),
  }),
}))

describe('DeleteCourseButton', () => {
  it('renders the confirmation overlay outside the dashboard card stacking context', () => {
    const { container } = render(
      <div className="absolute z-10">
        <DeleteCourseButton id="lesson-1" />
      </div>,
    )

    fireEvent.click(screen.getByLabelText('Delete course'))

    const dialog = screen.getByRole('dialog', { name: 'Delete this course?' })
    expect(dialog.parentElement).toBe(document.body)
    expect(container).not.toContainElement(dialog)
  })
})
