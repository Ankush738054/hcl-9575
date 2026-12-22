// Provides a reusable keyboard-accessible input for comma-separated skill chips.
import { useId, useState, type KeyboardEvent } from 'react'
import { X } from 'lucide-react'
import { SkillPill } from './SkillPill'

export type SkillsInputProps = {
  value: string[]
  onChange: (value: string[]) => void
  error?: string
  placeholder?: string
  maxLength?: number
  label?: string
  id?: string
  disabled?: boolean
}

export function SkillsInput({
  value,
  onChange,
  error,
  placeholder = 'Type a skill, then Enter',
  maxLength = 1000,
  label = 'Skills',
  id,
  disabled = false,
}: SkillsInputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = `${inputId}-error`
  const [inputValue, setInputValue] = useState('')
  const [localError, setLocalError] = useState('')
  const serializedValue = value.join(', ')
  const displayedError = error ?? localError

  function addSkill(rawSkill: string) {
    const skill = rawSkill.trim()

    if (!skill) {
      setInputValue('')
      return
    }

    if (value.some((existing) => existing.toLowerCase() === skill.toLowerCase())) {
      setInputValue('')
      setLocalError('')
      return
    }

    const nextValue = [...value, skill]
    if (nextValue.join(', ').length > maxLength) {
      setLocalError(`Skills should not exceed ${maxLength} characters`)
      return
    }

    onChange(nextValue)
    setInputValue('')
    setLocalError('')
  }

  function removeSkill(skillToRemove: string) {
    onChange(
      value.filter(
        (skill) => skill.toLowerCase() !== skillToRemove.toLowerCase(),
      ),
    )
    setLocalError('')
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      addSkill(inputValue)
    }
  }

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="mb-2 block text-sm font-medium text-text"
        >
          {label}
        </label>
      )}
      <div
        className={`flex min-h-12 flex-wrap items-center gap-2 rounded-control border bg-surface px-3 py-2 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20 ${
          displayedError ? 'border-danger' : 'border-border'
        } ${disabled ? 'bg-page' : ''}`}
      >
        {value.map((skill) => (
          <span
            key={skill.toLowerCase()}
            className="inline-flex items-center gap-1"
          >
            <SkillPill>{skill}</SkillPill>
            <button
              type="button"
              aria-label={`Remove ${skill}`}
              disabled={disabled}
              className="inline-grid size-7 place-items-center rounded-pill text-muted hover:bg-page hover:text-text focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50"
              onClick={() => removeSkill(skill)}
            >
              <X aria-hidden="true" size={14} />
            </button>
          </span>
        ))}
        <input
          id={inputId}
          type="text"
          maxLength={maxLength}
          value={inputValue}
          disabled={disabled}
          aria-invalid={displayedError ? true : undefined}
          aria-describedby={displayedError ? errorId : undefined}
          className="h-9 min-w-32 flex-1 bg-transparent px-2 text-sm text-text outline-none placeholder:text-muted disabled:cursor-not-allowed"
          placeholder={placeholder}
          onChange={(event) => {
            setInputValue(event.target.value)
            setLocalError('')
          }}
          onKeyDown={handleKeyDown}
          onBlur={() => addSkill(inputValue)}
        />
      </div>
      {displayedError && (
        <p id={errorId} className="mt-2 text-sm text-danger">
          {displayedError}
        </p>
      )}
      <p className="mt-2 text-right text-xs text-muted">
        {serializedValue.length}/{maxLength}
      </p>
    </div>
  )
}
