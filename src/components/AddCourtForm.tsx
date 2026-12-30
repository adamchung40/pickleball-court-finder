import { useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { submitCourt } from '../lib/api'
import {
  EMPTY_COURT_FORM,
  SURFACES,
  validateCourtForm,
  type CourtFormErrors,
  type CourtFormValues,
} from '../lib/courtSubmission'
import type { LatLng } from '../types'

type Props = {
  userId: string
  location: LatLng | null
  onCancel: () => void
  onSubmitted: () => void
}

type TextField = 'name' | 'address' | 'numCourts' | 'notes'
type CheckField = 'indoor' | 'lights' | 'free'

export function AddCourtForm({ userId, location, onCancel, onSubmitted }: Props) {
  const [values, setValues] = useState<CourtFormValues>(EMPTY_COURT_FORM)
  const [errors, setErrors] = useState<CourtFormErrors>({})
  const mutation = useMutation({
    mutationFn: (court: Parameters<typeof submitCourt>[0]) => submitCourt(court, userId),
    onSuccess: onSubmitted,
  })

  const set = <K extends keyof CourtFormValues>(key: K, value: CourtFormValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }))

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const result = validateCourtForm({ ...values, lat: location?.lat ?? null, lng: location?.lng ?? null })
    if (!result.success) {
      setErrors(result.errors)
      return
    }
    setErrors({})
    mutation.mutate(result.data)
  }

  const textInput = (field: TextField, label: string, props: Record<string, unknown> = {}) => (
    <label className="form-field">
      <span>{label}</span>
      <input
        value={values[field]}
        onChange={(e) => set(field, e.target.value)}
        aria-invalid={Boolean(errors[field])}
        {...props}
      />
      {errors[field] && <span className="error">{errors[field]}</span>}
    </label>
  )

  const checkbox = (field: CheckField, label: string) => (
    <label className="check">
      <input type="checkbox" checked={values[field]} onChange={(e) => set(field, e.target.checked)} />
      {label}
    </label>
  )

  return (
    <form className="add-court-form" onSubmit={handleSubmit} noValidate>
      <h2>Add a court</h2>

      <div className={`location-hint${errors.lat ? ' invalid' : ''}`}>
        {location ? (
          <span>
            Location set ({location.lat.toFixed(5)}, {location.lng.toFixed(5)}). Click the map again to move it.
          </span>
        ) : (
          <span>Click the map to place the court.</span>
        )}
        {errors.lat && !location && <span className="error">{errors.lat}</span>}
      </div>

      {textInput('name', 'Name', { autoFocus: true, maxLength: 100 })}
      {textInput('address', 'Address', { maxLength: 200 })}
      {textInput('numCourts', 'Number of courts', { inputMode: 'numeric' })}

      <label className="form-field">
        <span>Surface</span>
        <select value={values.surface} onChange={(e) => set('surface', e.target.value as CourtFormValues['surface'])}>
          <option value="">Not sure</option>
          {SURFACES.map((surface) => (
            <option key={surface} value={surface}>
              {surface}
            </option>
          ))}
        </select>
      </label>

      <div className="filter-row">
        {checkbox('indoor', 'Indoor')}
        {checkbox('lights', 'Lights')}
        {checkbox('free', 'Free')}
      </div>

      <label className="form-field">
        <span>Notes (optional)</span>
        <textarea
          rows={3}
          maxLength={500}
          value={values.notes}
          onChange={(e) => set('notes', e.target.value)}
          aria-invalid={Boolean(errors.notes)}
        />
        {errors.notes && <span className="error">{errors.notes}</span>}
      </label>

      {mutation.error && (
        <p className="error" role="alert">
          {mutation.error.message}
        </p>
      )}

      <div className="form-actions">
        <button type="button" className="secondary" onClick={onCancel} disabled={mutation.isPending}>
          Cancel
        </button>
        <button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'Submitting...' : 'Submit for review'}
        </button>
      </div>
    </form>
  )
}
