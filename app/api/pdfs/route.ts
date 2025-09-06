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

    let query = supabase
      .from("pdfs")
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

    query = query.order("uploaded_at", { ascending: false })

    const { data: pdfs, error } = await query

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ pdfs })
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
    const { filename, original_name, file_size, mime_type, storage_path, topic_id } = body

    if (!filename || !original_name || !storage_path) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const { data: pdf, error } = await supabase
      .from("pdfs")
      .insert({
        user_id: user.id,
        filename,
        original_name,
        file_size,
        mime_type: mime_type || "application/pdf",
        storage_path,
        topic_id,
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

    return NextResponse.json({ pdf }, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
