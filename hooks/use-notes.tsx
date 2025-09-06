"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import type { User } from "@supabase/supabase-js"

interface ContentBlock {
  id: string
  type: "text" | "image"
  content: string
  imageUrl?: string
}

interface Note {
  id: string
  title: string
  blocks: ContentBlock[]
  tags: string[]
  createdAt: Date
  updatedAt: Date
  topicId?: string
  userId: string
}

interface Topic {
  id: string
  name: string
  isExpanded: boolean
  createdAt: Date
  userId: string
  pdfs?: PDFFile[]
}

interface PDFFile {
  id: string
  filename: string
  url: string
  size: number
  uploadedAt: Date
  topicId: string
}

export function useNotes() {
  const [notes, setNotes] = useState<Note[]>([])
  const [topics, setTopics] = useState<Topic[]>([])
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<User | null>(null)

  const supabase = createClient()

  useEffect(() => {
    const getUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      setUser(user)
    }
    getUser()
  }, [])

  // Load data when user is available
  useEffect(() => {
    if (user) {
      loadNotes()
      loadTopics()
    }
  }, [user])

  const loadNotes = async () => {
    if (!user) return

    try {
      const response = await fetch(`/api/notes?userId=${user.id}`)
      if (response.ok) {
        const data = await response.json()
        const parsedNotes = data.map((note: any) => ({
          ...note,
          createdAt: new Date(note.created_at),
          updatedAt: new Date(note.updated_at),
          blocks: note.content_blocks || [{ id: Date.now().toString(), type: "text", content: "" }],
          topicId: note.topic_id,
          userId: note.user_id,
        }))
        setNotes(parsedNotes)
      }
    } catch (error) {
      console.error("Error loading notes:", error)
    } finally {
      setLoading(false)
    }
  }

  const loadTopics = async () => {
    if (!user) return

    try {
      const response = await fetch(`/api/topics?userId=${user.id}`)
      if (response.ok) {
        const data = await response.json()
        const parsedTopics = data.map((topic: any) => ({
          ...topic,
          createdAt: new Date(topic.created_at),
          userId: topic.user_id,
          isExpanded: true, // Default to expanded
        }))
        setTopics(parsedTopics)

        // Load PDFs for each topic
        for (const topic of parsedTopics) {
          loadTopicPdfs(topic.id)
        }
      }
    } catch (error) {
      console.error("Error loading topics:", error)
    }
  }

  const loadTopicPdfs = async (topicId: string) => {
    try {
      const response = await fetch(`/api/pdfs?topicId=${topicId}`)
      if (response.ok) {
        const pdfs = await response.json()
        const parsedPdfs = pdfs.map((pdf: any) => ({
          ...pdf,
          uploadedAt: new Date(pdf.uploaded_at),
          topicId: pdf.topic_id,
        }))

        setTopics((prev) => prev.map((topic) => (topic.id === topicId ? { ...topic, pdfs: parsedPdfs } : topic)))
      }
    } catch (error) {
      console.error("Error loading PDFs:", error)
    }
  }

  const createNote = async (noteData: Partial<Note>) => {
    if (!user) return null

    try {
      const response = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: noteData.title || "",
          content_blocks: noteData.blocks || [{ id: Date.now().toString(), type: "text", content: "" }],
          tags: noteData.tags || [],
          topic_id: noteData.topicId,
          user_id: user.id,
        }),
      })

      if (response.ok) {
        const newNote = await response.json()
        const parsedNote: Note = {
          ...newNote,
          createdAt: new Date(newNote.created_at),
          updatedAt: new Date(newNote.updated_at),
          blocks: newNote.content_blocks,
          topicId: newNote.topic_id,
          userId: newNote.user_id,
        }
        setNotes((prev) => [parsedNote, ...prev])
        return parsedNote
      }
    } catch (error) {
      console.error("Error creating note:", error)
    }
    return null
  }

  const updateNote = async (noteId: string, updates: Partial<Note>) => {
    if (!user) return false

    try {
      const response = await fetch(`/api/notes/${noteId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: updates.title,
          content_blocks: updates.blocks,
          tags: updates.tags,
          topic_id: updates.topicId,
        }),
      })

      if (response.ok) {
        const updatedNote = await response.json()
        const parsedNote: Note = {
          ...updatedNote,
          createdAt: new Date(updatedNote.created_at),
          updatedAt: new Date(updatedNote.updated_at),
          blocks: updatedNote.content_blocks,
          topicId: updatedNote.topic_id,
          userId: updatedNote.user_id,
        }
        setNotes((prev) => prev.map((note) => (note.id === noteId ? parsedNote : note)))
        return true
      }
    } catch (error) {
      console.error("Error updating note:", error)
    }
    return false
  }

  const deleteNote = async (noteId: string) => {
    if (!user) return false

    try {
      const response = await fetch(`/api/notes/${noteId}`, {
        method: "DELETE",
      })

      if (response.ok) {
        setNotes((prev) => prev.filter((note) => note.id !== noteId))
        return true
      }
    } catch (error) {
      console.error("Error deleting note:", error)
    }
    return false
  }

  const createTopic = async (name: string) => {
    if (!user) return null

    try {
      const response = await fetch("/api/topics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          user_id: user.id,
        }),
      })

      if (response.ok) {
        const newTopic = await response.json()
        const parsedTopic: Topic = {
          ...newTopic,
          createdAt: new Date(newTopic.created_at),
          userId: newTopic.user_id,
          isExpanded: true,
          pdfs: [],
        }
        setTopics((prev) => [...prev, parsedTopic])
        return parsedTopic
      }
    } catch (error) {
      console.error("Error creating topic:", error)
    }
    return null
  }

  const deleteTopic = async (topicId: string) => {
    if (!user) return false

    try {
      const response = await fetch(`/api/topics/${topicId}`, {
        method: "DELETE",
      })

      if (response.ok) {
        // Move notes to uncategorized
        setNotes((prev) => prev.map((note) => (note.topicId === topicId ? { ...note, topicId: undefined } : note)))
        setTopics((prev) => prev.filter((topic) => topic.id !== topicId))
        return true
      }
    } catch (error) {
      console.error("Error deleting topic:", error)
    }
    return false
  }

  const toggleTopicExpansion = (topicId: string) => {
    setTopics((prev) =>
      prev.map((topic) => (topic.id === topicId ? { ...topic, isExpanded: !topic.isExpanded } : topic)),
    )
  }

  return {
    notes,
    topics,
    loading,
    user,
    createNote,
    updateNote,
    deleteNote,
    createTopic,
    deleteTopic,
    toggleTopicExpansion,
    loadTopicPdfs,
    setTopics,
  }
}
