import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { getSupabaseClient } from '../lib/api'

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Authentication failed. Please try again.'
}

export function useSupabaseAuth() {
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    let unsubscribe: (() => void) | undefined

    void Promise.resolve().then(() => {
      if (!active) return

      try {
        const { data: { subscription } } = getSupabaseClient().auth.onAuthStateChange((_event, nextSession) => {
          if (active) {
            setSession(nextSession)
            setIsLoading(false)
          }
        })
        unsubscribe = () => subscription.unsubscribe()
      } catch (authError) {
        if (active) {
          setError(errorMessage(authError))
          setIsLoading(false)
        }
      }
    })

    return () => {
      active = false
      unsubscribe?.()
    }
  }, [])

  async function signInWithGoogle() {
    setIsSubmitting(true)
    setError(null)

    try {
      const { error: signInError } = await getSupabaseClient().auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.href },
      })
      if (signInError) setError(signInError.message)
    } catch (authError) {
      setError(errorMessage(authError))
    } finally {
      setIsSubmitting(false)
    }
  }

  async function signOut() {
    setIsSubmitting(true)
    setError(null)

    try {
      const { error: signOutError } = await getSupabaseClient().auth.signOut()
      if (signOutError) setError(signOutError.message)
    } catch (authError) {
      setError(errorMessage(authError))
    } finally {
      setIsSubmitting(false)
    }
  }

  return { session, isLoading, isSubmitting, error, signInWithGoogle, signOut }
}
