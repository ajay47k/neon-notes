import { type NextRequest, NextResponse } from "next/server"
import { storage } from "@/lib/firebase"
import { ref, uploadBytes, getDownloadURL } from "firebase/storage"
import { createClient } from "@/lib/supabase/server"

function sanitizeFilename(filename: string): string {
  // Remove or replace problematic characters
  return filename
    .replace(/[^a-zA-Z0-9.-]/g, "_") // Replace special chars with underscore
    .replace(/_{2,}/g, "_") // Replace multiple underscores with single
    .replace(/^_|_$/g, "") // Remove leading/trailing underscores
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

    const formData = await request.formData()
    const file = formData.get("file") as File
    const topicId = formData.get("topicId") as string

    console.log("[v0] Upload request received:", { fileName: file?.name, topicId, userId: user.id })

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 })
    }

    if (!file.type.includes("pdf")) {
      return NextResponse.json({ error: "Only PDF files are allowed" }, { status: 400 })
    }

    if (topicId) {
      const { data: topic, error: topicError } = await supabase
        .from("topics")
        .select("id")
        .eq("id", topicId)
        .eq("user_id", user.id)
        .single()

      if (topicError || !topic) {
        return NextResponse.json({ error: "Invalid topic or topic not found" }, { status: 400 })
      }
    }

    const timestamp = Date.now()
    const sanitizedFilename = sanitizeFilename(file.name)
    const filename = `pdfs/${user.id}/${topicId || "uncategorized"}/${timestamp}-${sanitizedFilename}`
    const storageRef = ref(storage, filename)

    console.log("[v0] Uploading to path:", filename)
    console.log("[v0] Original filename:", file.name, "Sanitized:", sanitizedFilename)

    // Convert file to buffer for Firebase upload
    const buffer = await file.arrayBuffer()

    const uploadResult = await uploadBytes(storageRef, buffer, {
      contentType: file.type,
    })

    console.log("[v0] Upload bytes completed")

    // Get download URL
    const downloadURL = await getDownloadURL(uploadResult.ref)

    console.log("[v0] Upload successful:", { downloadURL })

    const { data: pdfRecord, error: dbError } = await supabase
      .from("pdfs")
      .insert({
        user_id: user.id,
        topic_id: topicId || null,
        filename: sanitizedFilename,
        original_name: file.name,
        file_size: file.size,
        mime_type: file.type,
        storage_path: filename,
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

    if (dbError) {
      console.error("Database save error:", dbError)
      // Note: File is already uploaded to Firebase, but we'll return the error
      // In a production app, you might want to delete the file from Firebase here
      return NextResponse.json({ error: "Failed to save file metadata" }, { status: 500 })
    }

    return NextResponse.json({
      url: downloadURL,
      filename: file.name,
      size: file.size,
      type: file.type,
      topicId,
      timestamp,
      pdf: pdfRecord,
    })
  } catch (error) {
    console.error("PDF upload error:", error)
    console.error("Error details:", {
      message: error instanceof Error ? error.message : "Unknown error",
      code: (error as any)?.code,
      serverResponse: (error as any)?.serverResponse,
      customData: (error as any)?.customData,
      stack: error instanceof Error ? error.stack : undefined,
    })

    const errorMessage = error instanceof Error ? error.message : "Upload failed"
    return NextResponse.json(
      {
        error: "Upload failed",
        details: errorMessage,
        code: (error as any)?.code,
      },
      { status: 500 },
    )
  }
}
