// No sensitive keys are hardcoded. All keys must be set via environment variables.
import { createClient } from "@/lib/supabase/client"
import { createServerClient } from "@/lib/supabase/server"

export async function syncUserProfile(userId: string, email: string, name?: string, avatarUrl?: string) {
  const supabase = createClient()

  try {
    // Check if profile exists
    const { data: existingProfile } = await supabase.from("profiles").select("*").eq("id", userId).single()

    if (!existingProfile) {
      // Create new profile with default data
      const { error } = await supabase.from("profiles").insert({
        id: userId,
        email,
        name: name || email.split("@")[0],
        avatar_url: avatarUrl,
        no_topics: 0,
        no_notes: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })

      if (error) {
        console.error("Error creating profile:", error)
        throw error
      }
    } else {
      // Update existing profile
      const { error } = await supabase
        .from("profiles")
        .update({
          name: name || existingProfile.name,
          avatar_url: avatarUrl || existingProfile.avatar_url,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId)

      if (error) {
        console.error("Error updating profile:", error)
        throw error
      }
    }
  } catch (error) {
    console.error("Error syncing user profile:", error)
    throw error
  }
}

export async function getServerUser() {
  const supabase = await createServerClient()

  try {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()

    if (error || !user) {
      return null
    }

    return user
  } catch (error) {
    console.error("Error getting server user:", error)
    return null
  }
}
