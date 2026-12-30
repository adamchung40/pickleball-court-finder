import { useSupabaseAuth } from '../hooks/useSupabaseAuth'

export function AuthControl() {
  const { session, isLoading, isSubmitting, error, signInWithGoogle, signOut } = useSupabaseAuth()

  return (
    <div className="auth-control">
      {isLoading ? (
        <p className="muted" role="status">Checking sign-in...</p>
      ) : session ? (
        <>
          <span className="auth-email" title={session.user.email ?? undefined}>
            {session.user.email ?? 'Signed in'}
          </span>
          <button type="button" onClick={() => void signOut()} disabled={isSubmitting}>
            {isSubmitting ? 'Signing out...' : 'Sign out'}
          </button>
        </>
      ) : (
        <button type="button" onClick={() => void signInWithGoogle()} disabled={isSubmitting}>
          {isSubmitting ? 'Connecting...' : 'Continue with Google'}
        </button>
      )}
      {error && <p className="error auth-error" role="alert">{error}</p>}
    </div>
  )
}
