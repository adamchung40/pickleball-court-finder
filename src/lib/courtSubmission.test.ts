import { describe, expect, it } from 'vitest'
import { EMPTY_COURT_FORM, validateCourtForm, type CourtFormValues } from './courtSubmission'

const valid: CourtFormValues = {
  ...EMPTY_COURT_FORM,
  name: '  Test Park  ',
  address: '123 Main St, Atlanta, GA',
  numCourts: '4',
  lights: true,
  surface: 'concrete',
  lat: 33.75,
  lng: -84.39,
}

describe('validateCourtForm', () => {
  it('accepts valid values and converts them to a court', () => {
    const result = validateCourtForm(valid)
    expect(result).toEqual({
      success: true,
      data: {
        name: 'Test Park',
        address: '123 Main St, Atlanta, GA',
        numCourts: 4,
        indoor: false,
        lights: true,
        free: true,
        surface: 'concrete',
        notes: undefined,
        lat: 33.75,
        lng: -84.39,
      },
    })
  })

  it('turns an empty surface and blank notes into undefined', () => {
    const result = validateCourtForm({ ...valid, surface: '', notes: '   ' })
    expect(result.success && result.data.surface).toBeUndefined()
    expect(result.success && result.data.notes).toBeUndefined()
  })

  it('requires a name and address', () => {
    const result = validateCourtForm({ ...valid, name: '   ', address: '' })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.errors.name).toBe('Name is required')
      expect(result.errors.address).toBe('Address is required')
    }
  })

  it('rejects non-integer and out-of-range court counts', () => {
    for (const numCourts of ['', 'abc', '2.5', '0', '51']) {
      const result = validateCourtForm({ ...valid, numCourts })
      expect(result.success, numCourts).toBe(false)
      if (!result.success) expect(result.errors.numCourts).toBeDefined()
    }
  })

  it('requires a map location', () => {
    const result = validateCourtForm({ ...valid, lat: null, lng: null })
    expect(result.success).toBe(false)
    if (!result.success) expect(result.errors.lat).toBe('Click the map to place the court')
  })

  it('limits note length', () => {
    const result = validateCourtForm({ ...valid, notes: 'x'.repeat(501) })
    expect(result.success).toBe(false)
  })
})
