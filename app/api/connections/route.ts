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
    const noteId = searchParams.get("note_id")

    let query = supabase
      .from("connections")
      .select(`
        *,
        note1:notes!connections_note1_id_fkey (
          id,
          title,
          content
        ),
        note2:notes!connections_note2_id_fkey (
          id,
          title,
          content
        )
      `)
      .eq("user_id", user.id)

    if (noteId) {
      query = query.or(`note1_id.eq.${noteId},note2_id.eq.${noteId}`)
    }

    const { data: connections, error } = await query

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ connections })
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
    const { note1_id, note2_id, connection_type, strength } = body

    if (!note1_id || !note2_id) {
      return NextResponse.json({ error: "Both note IDs are required" }, { status: 400 })
    }

    if (note1_id === note2_id) {
      return NextResponse.json({ error: "Cannot connect a note to itself" }, { status: 400 })
    }

    const { data: connection, error } = await supabase
      .from("connections")
      .insert({
        user_id: user.id,
        note1_id,
        note2_id,
        connection_type: connection_type || "related",
        strength: strength || 1.0,
      })
      .select(`
        *,
        note1:notes!connections_note1_id_fkey (
          id,
          title,
          content
        ),
        note2:notes!connections_note2_id_fkey (
          id,
          title,
          content
        )
      `)
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ connection }, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
