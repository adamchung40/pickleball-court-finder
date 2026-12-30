import { useQuery } from '@tanstack/react-query'
import type { Session } from '@supabase/supabase-js'
import { fetchIsAdmin } from '../lib/api'

/** Whether the signed-in user is an admin. Always false when signed out. */
export function useIsAdmin(session: Session | null) {
  const userId = session?.user.id
  const { data: isAdmin = false, isPending, error } = useQuery({
    queryKey: ['is-admin', userId],
    queryFn: () => fetchIsAdmin(userId!),
    enabled: Boolean(userId),
  })

  return { isAdmin, isChecking: Boolean(userId) && isPending, error }
}
