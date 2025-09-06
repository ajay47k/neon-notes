import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"

export default async function ProtectedPage() {
  const supabase = await createClient()

  const { data, error } = await supabase.auth.getUser()
  if (error || !data?.user) {
    redirect("/auth/login")
  }

  // Get user profile
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", data.user.id).single()

  return (
    <div className="flex-1 w-full flex flex-col gap-12 p-6">
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-bold">Welcome to Your Notes App</h1>
        <p className="text-muted-foreground">You're successfully authenticated! This is a protected page.</p>
      </div>

      <div className="bg-muted p-4 rounded-lg">
        <h2 className="text-lg font-semibold mb-2">Your Profile</h2>
        <pre className="text-sm overflow-auto">{JSON.stringify({ user: data.user, profile }, null, 2)}</pre>
      </div>
    </div>
  )
}
