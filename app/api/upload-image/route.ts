import { type NextRequest, NextResponse } from "next/server"
import { storage } from "@/lib/firebase"
import { ref, uploadBytes, getDownloadURL } from "firebase/storage"
import { createClient } from "@/lib/supabase/server"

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

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 })
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "Only image files are allowed" }, { status: 400 })
    }

    const timestamp = Date.now()
    const filename = `images/${user.id}/${timestamp}-${file.name}`
    const storageRef = ref(storage, filename)

    // Convert file to buffer for Firebase upload
    const buffer = await file.arrayBuffer()
    const uploadResult = await uploadBytes(storageRef, buffer, {
      contentType: file.type,
    })

    // Get download URL
    const downloadURL = await getDownloadURL(uploadResult.ref)

    return NextResponse.json({
      url: downloadURL,
      filename: file.name,
      size: file.size,
      type: file.type,
      timestamp,
      userId: user.id,
    })
  } catch (error) {
    console.error("Image upload error:", error)
    return NextResponse.json({ error: "Upload failed" }, { status: 500 })
  }
}
