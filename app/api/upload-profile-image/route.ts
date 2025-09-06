import { type NextRequest, NextResponse } from "next/server"
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage"
import { app } from "@/lib/firebase"
import { createServerClient } from "@/lib/supabase/server"

const storage = getStorage(app)

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const supabase = await createServerClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get("file") as File
    const userId = formData.get("userId") as string

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 })
    }

    if (userId !== user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Validate file type
    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "File must be an image" }, { status: 400 })
    }

    // Validate file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "File size must be less than 5MB" }, { status: 400 })
    }

    // Create unique filename
    const timestamp = Date.now()
    const fileExtension = file.name.split(".").pop()
    const filename = `profile-${userId}-${timestamp}.${fileExtension}`

    // Upload to Firebase Storage
    const storageRef = ref(storage, `profile-images/${filename}`)
    const arrayBuffer = await file.arrayBuffer()
    const buffer = new Uint8Array(arrayBuffer)

    await uploadBytes(storageRef, buffer, {
      contentType: file.type,
    })

    const downloadURL = await getDownloadURL(storageRef)

    return NextResponse.json({
      url: downloadURL,
      filename: file.name,
      size: file.size,
    })
  } catch (error) {
    console.error("Profile image upload error:", error)
    return NextResponse.json({ error: "Upload failed" }, { status: 500 })
  }
}
