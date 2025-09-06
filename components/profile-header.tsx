"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { LogOut, Settings, Upload } from "lucide-react"
import { useRouter } from "next/navigation"
import type { User as SupabaseUser } from "@supabase/supabase-js"

interface ProfileHeaderProps {
  className?: string
}

export default function ProfileHeader({ className }: ProfileHeaderProps) {
  const [user, setUser] = useState<SupabaseUser | null>(null)
  const [profile, setProfile] = useState<any>(null)
  const [isOpen, setIsOpen] = useState(false)
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const supabase = createClient()

    const getUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        setUser(user)

        // Fetch user profile
        const { data: profileData } = await supabase.from("profiles").select("*").eq("id", user.id).single()

        if (profileData) {
          setProfile(profileData)
        }
      }
    }

    getUser()

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "SIGNED_OUT" || !session?.user) {
        setUser(null)
        setProfile(null)
      } else if (session?.user) {
        setUser(session.user)

        // Fetch updated profile
        const { data: profileData } = await supabase.from("profiles").select("*").eq("id", session.user.id).single()

        if (profileData) {
          setProfile(profileData)
        }
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.replace("/auth/login")
  }

  const handleProfileImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file || !user) return

    try {
      const formData = new FormData()
      formData.append("file", file)
      formData.append("userId", user.id)

      const response = await fetch("/api/upload-profile-image", {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        throw new Error("Upload failed")
      }

      const result = await response.json()

      // Update profile in database
      const supabase = createClient()
      const { error } = await supabase.from("profiles").update({ avatar_url: result.url }).eq("id", user.id)

      if (error) {
        throw error
      }

      // Update local state
      setProfile((prev: any) => ({ ...prev, avatar_url: result.url }))
    } catch (error) {
      console.error("Profile image upload failed:", error)
      alert("Failed to upload profile image. Please try again.")
    }

    // Reset file input
    event.target.value = ""
  }

  const getInitials = (email: string) => {
    return email.charAt(0).toUpperCase()
  }

  const getDisplayName = () => {
    if (profile?.name) return profile.name
    if (user?.user_metadata?.full_name) return user.user_metadata.full_name
    if (user?.user_metadata?.name) return user.user_metadata.name
    if (user?.email) return user.email.split("@")[0]
    return "User"
  }

  const getAvatarUrl = () => {
    if (profile?.avatar_url) return profile.avatar_url
    if (user?.user_metadata?.avatar_url) return user.user_metadata.avatar_url
    if (user?.user_metadata?.picture) return user.user_metadata.picture
    return null
  }

  if (!user) {
    return null
  }

  return (
    <>
      <input type="file" ref={fileInputRef} onChange={handleProfileImageUpload} accept="image/*" className="hidden" />

      <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className={`relative h-10 w-10 rounded-full neon-glow hover:scale-105 transition-transform ${className}`}
          >
            <Avatar className="h-10 w-10 border-2 border-cyan-400/30">
              <AvatarImage src={getAvatarUrl() || undefined} alt={getDisplayName()} />
              <AvatarFallback className="bg-gradient-to-r from-cyan-400/20 to-pink-400/20 text-cyan-300 font-semibold">
                {getInitials(user.email || "U")}
              </AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent
          className="w-64 neon-glow bg-background/95 backdrop-blur-sm border-border/50"
          align="end"
          sideOffset={5}
        >
          <div className="flex items-center gap-3 p-3">
            <Avatar className="h-12 w-12 border-2 border-cyan-400/30">
              <AvatarImage src={getAvatarUrl() || undefined} alt={getDisplayName()} />
              <AvatarFallback className="bg-gradient-to-r from-cyan-400/20 to-pink-400/20 text-cyan-300 font-semibold text-lg">
                {getInitials(user.email || "U")}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{getDisplayName()}</p>
              <p className="text-xs text-muted-foreground truncate">{user.email}</p>
            </div>
          </div>

          <DropdownMenuSeparator className="bg-border/50" />

          <DropdownMenuItem
            onClick={() => fileInputRef.current?.click()}
            className="cursor-pointer hover:bg-accent/50 focus:bg-accent/50"
          >
            <Upload className="mr-2 h-4 w-4 text-cyan-400" />
            <span>Change Profile Picture</span>
          </DropdownMenuItem>

          <DropdownMenuItem
            className="cursor-pointer hover:bg-accent/50 focus:bg-accent/50"
            onClick={() => {
              // TODO: Add profile settings page
              alert("Profile settings coming soon!")
            }}
          >
            <Settings className="mr-2 h-4 w-4 text-pink-400" />
            <span>Profile Settings</span>
          </DropdownMenuItem>

          <DropdownMenuSeparator className="bg-border/50" />

          <DropdownMenuItem
            onClick={handleSignOut}
            className="cursor-pointer hover:bg-destructive/10 focus:bg-destructive/10 text-destructive focus:text-destructive"
          >
            <LogOut className="mr-2 h-4 w-4" />
            <span>Sign Out</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  )
}
