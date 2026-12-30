import { z } from 'zod'
import type { Court } from '../types'

export const SURFACES = ['concrete', 'asphalt', 'sport-court', 'wood'] as const

/** Raw values straight from the form inputs. */
export type CourtFormValues = {
  name: string
  address: string
  numCourts: string
  indoor: boolean
  lights: boolean
  free: boolean
  surface: '' | (typeof SURFACES)[number]
  notes: string
  lat: number | null
  lng: number | null
}

export const EMPTY_COURT_FORM: CourtFormValues = {
  name: '',
  address: '',
  numCourts: '',
  indoor: false,
  lights: false,
  free: true,
  surface: '',
  notes: '',
  lat: null,
  lng: null,
}

const courtSubmissionSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100, 'Name must be 100 characters or less'),
  address: z.string().trim().min(1, 'Address is required').max(200, 'Address must be 200 characters or less'),
  numCourts: z
    .string()
    .trim()
    .regex(/^\d+$/, 'Enter a whole number of courts')
    .transform(Number)
    .pipe(z.number().int().min(1, 'At least 1 court').max(50, 'At most 50 courts')),
  indoor: z.boolean(),
  lights: z.boolean(),
  free: z.boolean(),
  surface: z
    .union([z.literal(''), z.enum(SURFACES)])
    .transform((value) => (value === '' ? undefined : value)),
  notes: z
    .string()
    .trim()
    .max(500, 'Notes must be 500 characters or less')
    .transform((value) => (value === '' ? undefined : value)),
  lat: z.number({ error: 'Click the map to place the court' }).min(-90).max(90),
  lng: z.number({ error: 'Click the map to place the court' }).min(-180).max(180),
})

export type CourtSubmission = Omit<Court, 'id'>

export type CourtFormErrors = Partial<Record<keyof CourtFormValues, string>>

export type ValidationResult =
  | { success: true; data: CourtSubmission }
  | { success: false; errors: CourtFormErrors }

/** Validate form values and convert them into a court ready to insert. Pure, so it's easy to test. */
export function validateCourtForm(values: CourtFormValues): ValidationResult {
  const result = courtSubmissionSchema.safeParse(values)
  if (result.success) return { success: true, data: result.data }

  const errors: CourtFormErrors = {}
  for (const issue of result.error.issues) {
    const field = issue.path[0] as keyof CourtFormValues
    errors[field] ??= issue.message
  }
  return { success: false, errors }
}
