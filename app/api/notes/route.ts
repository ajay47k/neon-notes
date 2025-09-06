import { createClient } from "@/lib/supabase/server"
import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const topicId = searchParams.get("topic_id")
    const search = searchParams.get("search")
    const tags = searchParams.get("tags")
    const favorites = searchParams.get("favorites")

    let query = supabase
      .from("notes")
      .select(`
        *,
        topics (
          id,
          name,
          color
        )
      `)
      .eq("user_id", user.id)

    if (topicId) {
      query = query.eq("topic_id", topicId)
    }

    if (search) {
      query = query.or(`title.ilike.%${search}%,content::text.ilike.%${search}%`)
    }

    if (tags) {
      const tagArray = tags.split(",")
      query = query.overlaps("tags", tagArray)
    }

    if (favorites === "true") {
      query = query.eq("is_favorite", true)
    }

    query = query.order("updated_at", { ascending: false })

    const { data: notes, error } = await query

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ notes })
  } catch (error) {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { title, content, topic_id, tags, is_favorite } = body

    const { data: note, error } = await supabase
      .from("notes")
      .insert({
        user_id: user.id,
        title: title || "Untitled Note",
        content: content || [],
        topic_id,
        tags: tags || [],
        is_favorite: is_favorite || false,
      })
      .select(`
        *,
        topics (
          id,
          name,
          color
        )
      `)
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ note }, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
