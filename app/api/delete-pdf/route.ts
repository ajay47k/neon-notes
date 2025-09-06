import { type NextRequest, NextResponse } from "next/server"
import { storage } from "@/lib/firebase"
import { ref, deleteObject } from "firebase/storage"
import { createClient } from "@/lib/supabase/server"

export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { url, pdfId } = await request.json()

    if (!url && !pdfId) {
      return NextResponse.json({ error: "No URL or PDF ID provided" }, { status: 400 })
    }

    console.log("[v0] Delete request received:", { url, pdfId, userId: user.id })

    let pdfRecord = null
    if (pdfId) {
      const { data, error } = await supabase.from("pdfs").select("*").eq("id", pdfId).eq("user_id", user.id).single()

      if (error || !data) {
        return NextResponse.json({ error: "PDF not found or unauthorized" }, { status: 404 })
      }
      pdfRecord = data
    }

    // Determine the file path for Firebase deletion
    let filePath = ""
    if (pdfRecord) {
      filePath = pdfRecord.storage_path
    } else if (url) {
      const urlObj = new URL(url)
      console.log("[v0] URL pathname:", urlObj.pathname)

      // Handle Firebase Storage URLs with format: /v0/b/{bucket}/o/{path}
      const pathMatch = urlObj.pathname.match(/\/o\/(.+)/)
      if (!pathMatch) {
        console.log("[v0] URL parsing failed - no match found")
        return NextResponse.json({ error: "Invalid Firebase Storage URL" }, { status: 400 })
      }

      const encodedPath = pathMatch[1]
      filePath = decodeURIComponent(encodedPath)
    }

    console.log("[v0] Extracted file path:", filePath)

    // Delete from Firebase Storage
    const fileRef = ref(storage, filePath)
    console.log("[v0] Attempting to delete file:", filePath)

    await deleteObject(fileRef)
    console.log("[v0] File deleted successfully from Firebase")

    if (pdfRecord) {
      const { error: dbError } = await supabase.from("pdfs").delete().eq("id", pdfRecord.id).eq("user_id", user.id)

      if (dbError) {
        console.error("Database delete error:", dbError)
        return NextResponse.json({ error: "Failed to delete file metadata" }, { status: 500 })
      }
      console.log("[v0] PDF record deleted from database")
    } else if (url) {
      // If only URL was provided, try to find and delete the record by storage_path
      const { error: dbError } = await supabase
        .from("pdfs")
        .delete()
        .eq("storage_path", filePath)
        .eq("user_id", user.id)

      if (dbError) {
        console.error("Database delete error:", dbError)
        // Don't return error here as the file was successfully deleted from storage
      }
      console.log("[v0] PDF record deleted from database by storage path")
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[v0] Delete error:", error)
    return NextResponse.json({ error: "Delete failed" }, { status: 500 })
  }
}
