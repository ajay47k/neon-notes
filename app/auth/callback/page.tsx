"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { syncUserProfile } from "@/lib/auth-sync"

export default function AuthCallback() {
  const router = useRouter()

  useEffect(() => {
    const handleAuthCallback = async () => {
      const supabase = createClient()

      try {
        const { data, error } = await supabase.auth.getSession()

        if (error) {
          console.error("Auth callback error:", error)
          router.replace("/auth/error")
          return
        }

        if (data.session?.user) {
          // Sync user profile data after OAuth login
          await syncUserProfile(
            data.session.user.id,
            data.session.user.email!,
            data.session.user.user_metadata?.full_name || data.session.user.user_metadata?.name,
            data.session.user.user_metadata?.avatar_url || data.session.user.user_metadata?.picture,
          )

          router.replace("/")
        } else {
          router.replace("/auth/login")
        }
      } catch (error) {
        console.error("Unexpected error in auth callback:", error)
        router.replace("/auth/error")
      }
    }

    handleAuthCallback()
  }, [router])

  return (
    <div className="flex min-h-svh w-full items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
        <p className="mt-4 text-sm text-muted-foreground">Completing sign in...</p>
      </div>
    </div>
  )
}
