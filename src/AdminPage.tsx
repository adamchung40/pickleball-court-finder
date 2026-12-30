import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { AuthControl } from './components/AuthControl'
import { useIsAdmin } from './hooks/useIsAdmin'
import { useSupabaseAuth } from './hooks/useSupabaseAuth'
import { approveCourt, fetchPendingCourts, rejectCourt, type PendingCourt } from './lib/api'

export default function AdminPage() {
  const { session, isLoading: authLoading } = useSupabaseAuth()
  const { isAdmin, isChecking, error: adminError } = useIsAdmin(session)

  let content
  if (authLoading || isChecking) {
    content = <p className="muted" role="status">Checking access...</p>
  } else if (!session) {
    content = <p className="muted">Sign in with an admin account to review submissions.</p>
  } else if (adminError) {
    content = <p className="error" role="alert">{adminError.message}</p>
  } else if (!isAdmin) {
    content = <p className="muted">Your account doesn't have admin access.</p>
  } else {
    content = <PendingCourtList />
  }

  return (
    <main className="detail-page">
      <div className="detail-topbar">
        <Link className="back-link" to="/">Back to courts</Link>
        <AuthControl />
      </div>
      <header className="admin-header">
        <h1>Review submissions</h1>
      </header>
      {content}
    </main>
  )
}

function PendingCourtList() {
  const { data: courts = [], isPending, error } = useQuery({
    queryKey: ['pending-courts'],
    queryFn: fetchPendingCourts,
  })

  if (isPending) return <p className="muted" role="status">Loading submissions...</p>
  if (error) return <p className="error" role="alert">{error.message}</p>
  if (courts.length === 0) return <p className="muted">No submissions waiting for review.</p>

  return (
    <>
      <p className="muted">
        {courts.length} {courts.length === 1 ? 'submission' : 'submissions'} waiting for review
      </p>
      <ul className="pending-list">
        {courts.map((court) => (
          <PendingCourtCard key={court.id} court={court} />
        ))}
      </ul>
    </>
  )
}

function PendingCourtCard({ court }: { court: PendingCourt }) {
  const queryClient = useQueryClient()
  const onSuccess = () => {
    void queryClient.invalidateQueries({ queryKey: ['pending-courts'] })
    void queryClient.invalidateQueries({ queryKey: ['courts'] })
  }
  const approve = useMutation({ mutationFn: () => approveCourt(court.id), onSuccess })
  const reject = useMutation({ mutationFn: () => rejectCourt(court.id), onSuccess })
  const busy = approve.isPending || reject.isPending
  const error = approve.error ?? reject.error

  const handleReject = () => {
    if (window.confirm(`Reject and delete "${court.name}"? This can't be undone.`)) reject.mutate()
  }

  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${court.lat},${court.lng}`

  return (
    <li className="pending-card">
      <div className="pending-card-top">
        <div>
          <h2>{court.name}</h2>
          <p className="muted">{court.address}</p>
        </div>
        <p className="muted">Submitted {new Date(court.createdAt).toLocaleDateString()}</p>
      </div>

      <div className="tags">
        <span className="tag">{court.numCourts} {court.numCourts === 1 ? 'court' : 'courts'}</span>
        <span className="tag">{court.indoor ? 'Indoor' : 'Outdoor'}</span>
        {court.lights && <span className="tag">Lights</span>}
        <span className="tag">{court.free ? 'Free' : 'Paid'}</span>
        {court.surface && <span className="tag">{court.surface}</span>}
      </div>

      {court.notes && <p className="pending-notes">{court.notes}</p>}

      <a className="back-link" href={mapUrl} target="_blank" rel="noreferrer">
        Check location on Google Maps ({court.lat.toFixed(5)}, {court.lng.toFixed(5)})
      </a>

      {error && <p className="error" role="alert">{error.message}</p>}

      <div className="form-actions">
        <button type="button" className="secondary" onClick={handleReject} disabled={busy}>
          {reject.isPending ? 'Rejecting...' : 'Reject'}
        </button>
        <button type="button" onClick={() => approve.mutate()} disabled={busy}>
          {approve.isPending ? 'Approving...' : 'Approve'}
        </button>
      </div>
    </li>
  )
}
