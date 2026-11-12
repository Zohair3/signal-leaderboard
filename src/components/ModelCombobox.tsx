import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronsUpDown, Plus, Search, X } from 'lucide-react'
import { formatScore } from '../lib/format'
import type { ScoredModel } from '../lib/scoring'
import { CreatorGlyph } from './ui'

export function ModelCombobox({
  options,
  onSelect,
  disabled = false,
}: {
  options: ScoredModel[]
  onSelect: (slug: string) => void
  disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return options
      .filter((result) => {
        if (!needle) return true
        return `${result.model.name} ${result.model.fullName} ${result.model.creator.name} ${result.model.variant ?? ''}`
          .toLowerCase()
          .includes(needle)
      })
      .slice(0, 12)
  }, [options, query])

  const safeIndex = Math.min(activeIndex, Math.max(0, filtered.length - 1))

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [open])

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20)
    return () => window.clearTimeout(timer)
  }, [open])

  const close = () => {
    setOpen(false)
    setQuery('')
    setActiveIndex(0)
  }

  const choose = (slug: string) => {
    onSelect(slug)
    close()
  }

  return (
    <div className="model-combobox" ref={rootRef}>
      <button
        type="button"
        className="model-combobox__trigger"
        onClick={() => {
          if (disabled) return
          if (open) close()
          else {
            setQuery('')
            setActiveIndex(0)
            setOpen(true)
          }
        }}
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        <Plus size={13} />
        <span>{disabled ? 'Four slots filled' : 'Add a model'}</span>
        <ChevronsUpDown size={13} />
      </button>
      {open && (
        <div className="model-combobox__popover">
          <div className="model-combobox__search">
            <Search size={14} />
            <input
              ref={inputRef}
              type="search"
              value={query}
              placeholder="Search by model or lab…"
              aria-label="Search models to add"
              role="combobox"
              aria-expanded="true"
              aria-autocomplete="list"
              aria-controls="model-combobox-list"
              aria-activedescendant={
                filtered[safeIndex] ? `model-option-${filtered[safeIndex].model.slug}` : undefined
              }
              onChange={(event) => {
                setQuery(event.target.value)
                setActiveIndex(0)
              }}
              onKeyDown={(event) => {
                if (event.key === 'ArrowDown') {
                  event.preventDefault()
                  setActiveIndex((current) => (current + 1) % Math.max(1, filtered.length))
                } else if (event.key === 'ArrowUp') {
                  event.preventDefault()
                  setActiveIndex(
                    (current) =>
                      (current - 1 + filtered.length) % Math.max(1, filtered.length),
                  )
                } else if (event.key === 'Enter') {
                  event.preventDefault()
                  const item = filtered[safeIndex]
                  if (item) choose(item.model.slug)
                } else if (event.key === 'Escape') {
                  event.preventDefault()
                  close()
                }
              }}
            />
            <button type="button" onClick={close} aria-label="Close model search">
              <X size={13} />
            </button>
          </div>
          <div className="model-combobox__list" id="model-combobox-list" role="listbox">
            {filtered.map((result, index) => (
              <button
                type="button"
                role="option"
                aria-selected={index === safeIndex}
                id={`model-option-${result.model.slug}`}
                key={result.model.slug}
                className={`model-combobox__option${index === safeIndex ? ' is-active' : ''}`}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => choose(result.model.slug)}
              >
                <CreatorGlyph creator={result.model.creator} size="sm" />
                <span className="model-combobox__copy">
                  <b>{result.model.name}</b>
                  <small>
                    {result.model.creator.name} · rank #{result.rank} ·{' '}
                    {formatScore(result.score)}
                  </small>
                </span>
                {index === safeIndex && <Check size={13} />}
              </button>
            ))}
            {!filtered.length && (
              <p className="model-combobox__empty">No model matches that search.</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
