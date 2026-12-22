import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Button } from '@/components/ui/Button'
import { installForeignDomGuard } from './foreignDomGuard'

/** Replaces every text node the way browser translation does. */
function translate(root: Node) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const texts: Text[] = []
  while (walker.nextNode()) texts.push(walker.currentNode as Text)
  for (const t of texts) {
    const font = document.createElement('font')
    font.textContent = `[${t.data}]`
    t.replaceWith(font)
  }
}

describe('pages translated by the browser (ADR-0083)', () => {
  const { insertBefore, removeChild } = Node.prototype
  afterEach(() => {
    Object.assign(Node.prototype, { insertBefore, removeChild })
    vi.restoreAllMocks()
  })

  it('a translated Button takes its spinner and its new label, without the guard', () => {
    const { rerender, container } = render(<Button>Save</Button>)
    translate(container)
    rerender(<Button loading>Saving</Button>)
    expect(screen.getByRole('button', { name: 'Saving' }).querySelector('svg')).not.toBeNull()
  })

  const Bare = ({ busy, note }: { busy: boolean; note: boolean }) => (
    <p>
      {busy ? <b>busy</b> : null}
      {'bare text'}
      {note && 'a note'}
    </p>
  )

  it('the guard keeps a page alive where bare text was replaced', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    installForeignDomGuard()
    const { rerender, container } = render(<Bare busy={false} note />)
    translate(container)
    rerender(<Bare busy note={false} />)
    expect(screen.getByText('busy')).toBeInTheDocument()
  })

  it('the guard leaves ordinary calls and other DOM errors alone', () => {
    installForeignDomGuard()
    const parent = document.createElement('div')
    const [a, b] = [document.createElement('i'), document.createElement('b')]
    parent.appendChild(b)
    parent.insertBefore(a, b)
    expect(parent.innerHTML).toBe('<i></i><b></b>')
    parent.removeChild(a)
    expect(parent.innerHTML).toBe('<b></b>')
    expect(() => b.insertBefore(parent, null)).toThrow() // a parent cannot go inside its own child
  })
})
