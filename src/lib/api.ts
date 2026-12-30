import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Court } from '../types'
import type { CourtSubmission } from './courtSubmission'

let supabase: SupabaseClient | undefined

export function getSupabaseClient() {
	if (supabase) return supabase

	const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
	const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
	if (!supabaseUrl || !supabaseAnonKey) {
		throw new Error('Supabase is not configured. Check your .env.local values.')
	}

	supabase = createClient(supabaseUrl, supabaseAnonKey)
	return supabase
}

const COURT_COLUMNS = 'id, name, address, lat, lng, num_courts, indoor, lights, free, surface, notes'

type CourtRow = {
	id: string
	name: string
	address: string
	lat: number
	lng: number
	num_courts: number
	indoor: boolean
	lights: boolean
	free: boolean
	surface: Court['surface'] | null
	notes: string | null
}

function toCourt(row: CourtRow): Court {
	return {
		id: row.id,
		name: row.name,
		address: row.address,
		lat: row.lat,
		lng: row.lng,
		numCourts: row.num_courts,
		indoor: row.indoor,
		lights: row.lights,
		free: row.free,
		surface: row.surface ?? undefined,
		notes: row.notes ?? undefined,
	}
}

/** Fetch the courts used by the application. */
export async function fetchCourts(): Promise<Court[]> {
	const { data, error } = await getSupabaseClient()
		.from('courts')
		.select(COURT_COLUMNS)
		.eq('approved', true)
		.order('name')

	if (error) {
		throw new Error(`Unable to fetch courts: ${error.message}`)
	}

	return (data ?? []).map(toCourt)
}

/** Insert a user-submitted court. It stays hidden until an admin approves it. */
export async function submitCourt(court: CourtSubmission, userId: string): Promise<void> {
	// No .select() here: RLS hides unapproved rows, so asking for the inserted row back would fail.
	const { error } = await getSupabaseClient().from('courts').insert({
		name: court.name,
		address: court.address,
		lat: court.lat,
		lng: court.lng,
		num_courts: court.numCourts,
		indoor: court.indoor,
		lights: court.lights,
		free: court.free,
		surface: court.surface ?? null,
		notes: court.notes ?? null,
		created_by: userId,
		approved: false,
	})

	if (error) {
		throw new Error(`Unable to submit court: ${error.message}`)
	}
}

/** Whether the signed-in user is listed in the admins table. RLS only lets users see their own row. */
export async function fetchIsAdmin(userId: string): Promise<boolean> {
	const { data, error } = await getSupabaseClient()
		.from('admins')
		.select('user_id')
		.eq('user_id', userId)
		.maybeSingle()

	if (error) {
		throw new Error(`Unable to check admin access: ${error.message}`)
	}

	return data !== null
}

export type PendingCourt = Court & { createdAt: string }

/** Fetch submissions waiting for review, oldest first. Only admins can read these rows. */
export async function fetchPendingCourts(): Promise<PendingCourt[]> {
	const { data, error } = await getSupabaseClient()
		.from('courts')
		.select(`${COURT_COLUMNS}, created_at`)
		.eq('approved', false)
		.order('created_at')

	if (error) {
		throw new Error(`Unable to fetch pending courts: ${error.message}`)
	}

	return (data ?? []).map((row) => ({ ...toCourt(row), createdAt: row.created_at }))
}

/** Approve a submitted court so it shows on the map. */
export async function approveCourt(courtId: string): Promise<void> {
	// .select() so a change blocked by RLS (0 rows) is reported instead of silently ignored.
	const { data, error } = await getSupabaseClient()
		.from('courts')
		.update({ approved: true })
		.eq('id', courtId)
		.select('id')

	if (error) {
		throw new Error(`Unable to approve court: ${error.message}`)
	}
	if (!data?.length) {
		throw new Error('Unable to approve court: it was not found or you are not an admin.')
	}
}

/** Reject a submitted court by deleting it. */
export async function rejectCourt(courtId: string): Promise<void> {
	const { data, error } = await getSupabaseClient()
		.from('courts')
		.delete()
		.eq('id', courtId)
		.eq('approved', false)
		.select('id')

	if (error) {
		throw new Error(`Unable to reject court: ${error.message}`)
	}
	if (!data?.length) {
		throw new Error('Unable to reject court: it was not found or you are not an admin.')
	}
}
