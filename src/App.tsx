import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { AddCourtForm } from './components/AddCourtForm'
import { AuthControl } from './components/AuthControl'
import { CourtList } from './components/CourtList'
import { CourtMap } from './components/CourtMap'
import { FilterBar } from './components/FilterBar'
import { useGeolocation } from './hooks/useGeolocation'
import { useIsAdmin } from './hooks/useIsAdmin'
import { useSupabaseAuth } from './hooks/useSupabaseAuth'
import { fetchCourts } from './lib/api'
import { filtersFromSearchParams, searchParamsFromFilters } from './lib/filterUrl'
import { applyFilters } from './lib/filters'
import type { Filters, LatLng } from './types'

export default function App() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = filtersFromSearchParams(searchParams)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const { location, status, error, locate } = useGeolocation()
  const { session } = useSupabaseAuth()
  const { isAdmin } = useIsAdmin(session)
  const [adding, setAdding] = useState(false)
  const [pickedLocation, setPickedLocation] = useState<LatLng | null>(null)
  const [submitNotice, setSubmitNotice] = useState<string | null>(null)
  const {
    data: allCourts = [],
    isPending,
    error: courtsError,
  } = useQuery({
    queryKey: ['courts'],
    queryFn: fetchCourts,
  })

  const setFilters = (nextFilters: Filters) => {
    const searchOnlyChanged =
      nextFilters.search !== filters.search &&
      nextFilters.setting === filters.setting &&
      nextFilters.lightsOnly === filters.lightsOnly &&
      nextFilters.freeOnly === filters.freeOnly

    setSearchParams(
      (currentParams) => searchParamsFromFilters(currentParams, nextFilters),
      { replace: searchOnlyChanged },
    )
  }

  const startAdding = () => {
    setSubmitNotice(null)
    setSelectedId(null)
    setAdding(true)
  }

  const stopAdding = () => {
    setAdding(false)
    setPickedLocation(null)
  }

  const handleSubmitted = () => {
    stopAdding()
    setSubmitNotice('Thanks! Your court was submitted and will appear once it is approved.')
  }

  const isAdding = adding && session !== null

  const courts = useMemo(() => applyFilters(allCourts, filters, location), [allCourts, filters, location])

  return (
    <div className="app">
      <aside className="sidebar">
        <header>
          <h1>Court Finder</h1>
          <p className="muted">Pickleball courts around Atlanta</p>
        </header>
        <AuthControl />
        {isAdmin && <Link className="back-link" to="/admin">Review submissions</Link>}
        {isAdding ? (
          <AddCourtForm
            userId={session.user.id}
            location={pickedLocation}
            onCancel={stopAdding}
            onSubmitted={handleSubmitted}
          />
        ) : (
          <>
            {session && (
              <button type="button" className="add-court-button" onClick={startAdding}>
                Add a court
              </button>
            )}
            {submitNotice && <p className="notice" role="status">{submitNotice}</p>}
            <FilterBar
              filters={filters}
              onChange={setFilters}
              onLocate={locate}
              locating={status === 'locating'}
              locationError={error}
            />
            {isPending ? (
              <p className="muted count" role="status">Loading courts...</p>
            ) : courtsError && allCourts.length === 0 ? (
              <p className="empty" role="alert">Unable to load courts: {courtsError.message}</p>
            ) : (
              <>
                {courtsError && (
                  <p className="empty" role="status">Showing cached courts; refresh failed: {courtsError.message}</p>
                )}
                <p className="muted count">
                  {courts.length} {courts.length === 1 ? 'location' : 'locations'}
                </p>
                {allCourts.length === 0 ? (
                  <p className="empty">No approved courts found in Supabase.</p>
                ) : (
                  <CourtList courts={courts} selectedId={selectedId} onSelect={setSelectedId} />
                )}
              </>
            )}
          </>
        )}
      </aside>

      <main className="map-wrap">
        <CourtMap
          courts={courts}
          selectedId={selectedId}
          onSelect={setSelectedId}
          userLocation={location}
          onPickLocation={isAdding ? setPickedLocation : undefined}
          pickedLocation={isAdding ? pickedLocation : null}
        />
      </main>
    </div>
  )
}
