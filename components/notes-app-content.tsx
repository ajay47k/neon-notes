"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { ThemeToggle } from "@/components/theme-toggle"
import ProfileHeader from "@/components/profile-header"
import { useNotes } from "@/hooks/use-notes"
import {
  Plus,
  Search,
  FileText,
  ImageIcon,
  Trash2,
  Edit3,
  Save,
  X,
  ChevronRight,
  FolderPlus,
  Mic,
  MicOff,
  Network,
  Folder,
  Upload,
  Download,
  ChevronDown,
  Tag,
} from "lucide-react"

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

export default function NotesAppContent() {
  const {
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
  } = useNotes()

  const [selectedNote, setSelectedNote] = useState<Note | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null)
  const [showTopicInput, setShowTopicInput] = useState(false)
  const [newTopicName, setNewTopicName] = useState("")
  const [isListening, setIsListening] = useState(false)
  const [showGraph, setShowGraph] = useState(false)
  const [newTag, setNewTag] = useState("")
  const [showTagInput, setShowTagInput] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const pdfInputRef = useRef<HTMLInputElement>(null)
  const recognitionRef = useRef<any>(null)

  // Speech recognition setup
  useEffect(() => {
    if (typeof window !== "undefined" && "webkitSpeechRecognition" in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition
      recognitionRef.current = new SpeechRecognition()
      recognitionRef.current.continuous = true
      recognitionRef.current.interimResults = true

      recognitionRef.current.onresult = (event: any) => {
        const transcript = Array.from(event.results)
          .map((result: any) => result[0])
          .map((result) => result.transcript)
          .join("")

        if (selectedNote && isEditing) {
          const lastBlock = selectedNote.blocks[selectedNote.blocks.length - 1]
          if (lastBlock && lastBlock.type === "text") {
            const updatedBlocks = [...selectedNote.blocks]
            updatedBlocks[updatedBlocks.length - 1] = {
              ...lastBlock,
              content: lastBlock.content + transcript,
            }
            setSelectedNote({ ...selectedNote, blocks: updatedBlocks })
          }
        }
      }

      recognitionRef.current.onerror = () => {
        setIsListening(false)
      }

      recognitionRef.current.onend = () => {
        setIsListening(false)
      }
    }
  }, [selectedNote, isEditing])

  const startListening = () => {
    if (recognitionRef.current) {
      setIsListening(true)
      recognitionRef.current.start()
    }
  }

  const stopListening = () => {
    if (recognitionRef.current) {
      setIsListening(false)
      recognitionRef.current.stop()
    }
  }

  const handleCreateNote = async () => {
    const newNote = await createNote({
      title: "New Note",
      blocks: [{ id: Date.now().toString(), type: "text", content: "" }],
      tags: [],
      topicId: selectedTopic || undefined,
    })
    if (newNote) {
      setSelectedNote(newNote)
      setIsEditing(true)
    }
  }

  const handleSaveNote = async () => {
    if (selectedNote) {
      const success = await updateNote(selectedNote.id, selectedNote)
      if (success) {
        setIsEditing(false)
      }
    }
  }

  const handleDeleteNote = async (noteId: string) => {
    const success = await deleteNote(noteId)
    if (success && selectedNote?.id === noteId) {
      setSelectedNote(null)
    }
  }

  const handleCreateTopic = async () => {
    if (newTopicName.trim()) {
      const topic = await createTopic(newTopicName.trim())
      if (topic) {
        setNewTopicName("")
        setShowTopicInput(false)
      }
    }
  }

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file || !selectedNote) return

    const formData = new FormData()
    formData.append("image", file)

    try {
      const response = await fetch("/api/upload-image", {
        method: "POST",
        body: formData,
      })

      if (response.ok) {
        const { url } = await response.json()
        const newBlock: ContentBlock = {
          id: Date.now().toString(),
          type: "image",
          content: file.name,
          imageUrl: url,
        }

        setSelectedNote({
          ...selectedNote,
          blocks: [...selectedNote.blocks, newBlock],
        })
      }
    } catch (error) {
      console.error("Error uploading image:", error)
    }
  }

  const handlePdfUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file || !selectedTopic) return

    const formData = new FormData()
    formData.append("pdf", file)
    formData.append("topicId", selectedTopic)

    try {
      const response = await fetch("/api/upload-pdf", {
        method: "POST",
        body: formData,
      })

      if (response.ok) {
        loadTopicPdfs(selectedTopic)
      }
    } catch (error) {
      console.error("Error uploading PDF:", error)
    }
  }

  const downloadPdf = async (pdf: PDFFile) => {
    try {
      const response = await fetch(pdf.url)
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`)

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)

      const link = document.createElement("a")
      link.href = url
      link.download = pdf.filename
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error("Error downloading PDF:", error)
    }
  }

  const deletePdf = async (pdfId: string, topicId: string) => {
    try {
      const response = await fetch(`/api/delete-pdf`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pdfId }),
      })

      if (response.ok) {
        loadTopicPdfs(topicId)
      }
    } catch (error) {
      console.error("Error deleting PDF:", error)
    }
  }

  const addTag = () => {
    if (newTag.trim() && selectedNote && !selectedNote.tags.includes(newTag.trim())) {
      setSelectedNote({
        ...selectedNote,
        tags: [...selectedNote.tags, newTag.trim()],
      })
      setNewTag("")
      setShowTagInput(false)
    }
  }

  const removeTag = (tagToRemove: string) => {
    if (selectedNote) {
      setSelectedNote({
        ...selectedNote,
        tags: selectedNote.tags.filter((tag) => tag !== tagToRemove),
      })
    }
  }

  const updateBlockContent = (blockId: string, content: string) => {
    if (selectedNote) {
      setSelectedNote({
        ...selectedNote,
        blocks: selectedNote.blocks.map((block) => (block.id === blockId ? { ...block, content } : block)),
      })
    }
  }

  const addTextBlock = () => {
    if (selectedNote) {
      const newBlock: ContentBlock = {
        id: Date.now().toString(),
        type: "text",
        content: "",
      }
      setSelectedNote({
        ...selectedNote,
        blocks: [...selectedNote.blocks, newBlock],
      })
    }
  }

  const deleteBlock = (blockId: string) => {
    if (selectedNote && selectedNote.blocks.length > 1) {
      setSelectedNote({
        ...selectedNote,
        blocks: selectedNote.blocks.filter((block) => block.id !== blockId),
      })
    }
  }

  const filteredNotes = notes.filter((note) => {
    const matchesSearch =
      note.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      note.blocks.some((block) => block.content.toLowerCase().includes(searchTerm.toLowerCase())) ||
      note.tags.some((tag) => tag.toLowerCase().includes(searchTerm.toLowerCase()))

    const matchesTopic = selectedTopic === null || note.topicId === selectedTopic

    return matchesSearch && matchesTopic
  })

  const uncategorizedNotes = filteredNotes.filter((note) => !note.topicId)
  const categorizedNotes = filteredNotes.filter((note) => note.topicId)

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Loading your notes...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="h-6 w-6" />
            <h1 className="text-xl font-semibold">Notes App</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowGraph(!showGraph)}>
              <Network className="h-4 w-4 mr-2" />
              {showGraph ? "List View" : "Graph View"}
            </Button>
            <ThemeToggle />
            <ProfileHeader />
          </div>
        </div>
      </header>

      <div className="container py-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[calc(100vh-8rem)]">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <Card className="h-full">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Topics</CardTitle>
                  <Button onClick={() => setShowTopicInput(true)} size="sm" variant="outline">
                    <FolderPlus className="h-4 w-4" />
                  </Button>
                </div>
                {showTopicInput && (
                  <div className="flex gap-2">
                    <Input
                      placeholder="Topic name"
                      value={newTopicName}
                      onChange={(e) => setNewTopicName(e.target.value)}
                      onKeyPress={(e) => e.key === "Enter" && handleCreateTopic()}
                    />
                    <Button onClick={handleCreateTopic} size="sm">
                      <Save className="h-4 w-4" />
                    </Button>
                    <Button onClick={() => setShowTopicInput(false)} size="sm" variant="outline">
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </CardHeader>
              <CardContent className="p-0">
                <div className="space-y-1 p-4 max-h-[calc(100vh-16rem)] overflow-y-auto">
                  <div
                    className={`p-2 rounded cursor-pointer transition-colors ${
                      selectedTopic === null ? "bg-accent" : "hover:bg-accent/50"
                    }`}
                    onClick={() => setSelectedTopic(null)}
                  >
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      <span className="text-sm">All Notes</span>
                      <Badge variant="secondary" className="ml-auto">
                        {notes.length}
                      </Badge>
                    </div>
                  </div>

                  {topics.map((topic) => (
                    <div key={topic.id} className="space-y-1">
                      <div
                        className={`p-2 rounded cursor-pointer transition-colors ${
                          selectedTopic === topic.id ? "bg-accent" : "hover:bg-accent/50"
                        }`}
                        onClick={() => setSelectedTopic(topic.id)}
                      >
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-4 w-4 p-0"
                            onClick={(e) => {
                              e.stopPropagation()
                              toggleTopicExpansion(topic.id)
                            }}
                          >
                            {topic.isExpanded ? (
                              <ChevronDown className="h-3 w-3" />
                            ) : (
                              <ChevronRight className="h-3 w-3" />
                            )}
                          </Button>
                          <Folder className="h-4 w-4" />
                          <span className="text-sm truncate">{topic.name}</span>
                          <Badge variant="secondary" className="ml-auto">
                            {notes.filter((note) => note.topicId === topic.id).length}
                          </Badge>
                        </div>
                      </div>

                      {topic.isExpanded && (
                        <div className="ml-6 space-y-1">
                          {selectedTopic === topic.id && (
                            <div className="flex gap-1">
                              <Button
                                onClick={() => pdfInputRef.current?.click()}
                                size="sm"
                                variant="outline"
                                className="h-6 text-xs"
                              >
                                <Upload className="h-3 w-3 mr-1" />
                                PDF
                              </Button>
                              <Button onClick={() => deleteTopic(topic.id)} size="sm" variant="outline" className="h-6">
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          )}

                          {topic.pdfs?.map((pdf) => (
                            <div key={pdf.id} className="flex items-center gap-2 p-1 text-xs">
                              <FileText className="h-3 w-3" />
                              <span className="truncate flex-1">{pdf.filename}</span>
                              <Button
                                onClick={() => downloadPdf(pdf)}
                                size="sm"
                                variant="ghost"
                                className="h-4 w-4 p-0"
                              >
                                <Download className="h-3 w-3" />
                              </Button>
                              <Button
                                onClick={() => deletePdf(pdf.id, topic.id)}
                                size="sm"
                                variant="ghost"
                                className="h-4 w-4 p-0"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Notes List */}
          <div className="lg:col-span-1">
            <Card className="h-full">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Notes</CardTitle>
                  <Button onClick={handleCreateNote} size="sm">
                    <Plus className="h-4 w-4 mr-2" />
                    New
                  </Button>
                </div>
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search notes..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8"
                  />
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="space-y-2 p-4 max-h-[calc(100vh-16rem)] overflow-y-auto">
                  {filteredNotes.map((note) => (
                    <div
                      key={note.id}
                      className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                        selectedNote?.id === note.id ? "bg-accent border-accent-foreground/20" : "hover:bg-accent/50"
                      }`}
                      onClick={() => {
                        setSelectedNote(note)
                        setIsEditing(false)
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="font-medium truncate">{note.title}</h3>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDeleteNote(note.id)
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <p className="text-sm text-muted-foreground truncate mt-1">
                        {note.blocks.find((block) => block.type === "text")?.content || "No content"}
                      </p>
                      {note.tags.length > 0 && (
                        <div className="flex gap-1 mt-2 flex-wrap">
                          {note.tags.slice(0, 3).map((tag) => (
                            <Badge key={tag} variant="secondary" className="text-xs">
                              {tag}
                            </Badge>
                          ))}
                          {note.tags.length > 3 && <Badge variant="secondary">+{note.tags.length - 3}</Badge>}
                        </div>
                      )}
                    </div>
                  ))}
                  {filteredNotes.length === 0 && (
                    <div className="text-center text-muted-foreground py-8">
                      {searchTerm ? "No notes found" : "No notes yet"}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Note Editor */}
          <div className="lg:col-span-2">
            <Card className="h-full">
              {selectedNote ? (
                <>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <Input
                        value={selectedNote.title}
                        onChange={(e) => setSelectedNote({ ...selectedNote, title: e.target.value })}
                        className="text-lg font-semibold border-none p-0 h-auto bg-transparent"
                        disabled={!isEditing}
                      />
                      <div className="flex items-center gap-2">
                        {isEditing ? (
                          <>
                            <Button onClick={handleSaveNote} size="sm">
                              <Save className="h-4 w-4 mr-2" />
                              Save
                            </Button>
                            <Button variant="outline" onClick={() => setIsEditing(false)} size="sm">
                              <X className="h-4 w-4 mr-2" />
                              Cancel
                            </Button>
                          </>
                        ) : (
                          <Button onClick={() => setIsEditing(true)} size="sm">
                            <Edit3 className="h-4 w-4 mr-2" />
                            Edit
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* Tags */}
                    <div className="flex items-center gap-2 flex-wrap">
                      {selectedNote.tags.map((tag) => (
                        <Badge key={tag} variant="secondary" className="flex items-center gap-1">
                          {tag}
                          {isEditing && (
                            <Button variant="ghost" size="sm" className="h-3 w-3 p-0" onClick={() => removeTag(tag)}>
                              <X className="h-2 w-2" />
                            </Button>
                          )}
                        </Badge>
                      ))}
                      {isEditing && (
                        <>
                          {showTagInput ? (
                            <div className="flex gap-1">
                              <Input
                                placeholder="Add tag"
                                value={newTag}
                                onChange={(e) => setNewTag(e.target.value)}
                                onKeyPress={(e) => e.key === "Enter" && addTag()}
                                className="h-6 text-xs w-20"
                              />
                              <Button onClick={addTag} size="sm" className="h-6">
                                <Save className="h-3 w-3" />
                              </Button>
                            </div>
                          ) : (
                            <Button onClick={() => setShowTagInput(true)} size="sm" variant="outline" className="h-6">
                              <Tag className="h-3 w-3 mr-1" />
                              Add Tag
                            </Button>
                          )}
                        </>
                      )}
                    </div>

                    {isEditing && (
                      <div className="flex gap-2">
                        <Button onClick={addTextBlock} size="sm" variant="outline">
                          <Plus className="h-4 w-4 mr-2" />
                          Text Block
                        </Button>
                        <Button onClick={() => fileInputRef.current?.click()} size="sm" variant="outline">
                          <ImageIcon className="h-4 w-4 mr-2" />
                          Image
                        </Button>
                        <Button
                          onClick={isListening ? stopListening : startListening}
                          size="sm"
                          variant="outline"
                          className={isListening ? "bg-red-100 text-red-700" : ""}
                        >
                          {isListening ? <MicOff className="h-4 w-4 mr-2" /> : <Mic className="h-4 w-4 mr-2" />}
                          {isListening ? "Stop" : "Voice"}
                        </Button>
                      </div>
                    )}
                  </CardHeader>
                  <CardContent className="h-[calc(100%-12rem)] overflow-y-auto">
                    <div className="space-y-4">
                      {selectedNote.blocks.map((block, index) => (
                        <div key={block.id} className="group relative">
                          {block.type === "text" ? (
                            <textarea
                              value={block.content}
                              onChange={(e) => updateBlockContent(block.id, e.target.value)}
                              className="w-full min-h-[100px] p-3 border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                              placeholder="Start writing..."
                              disabled={!isEditing}
                            />
                          ) : (
                            <div className="border rounded-lg p-3">
                              <img
                                src={block.imageUrl || "/placeholder.svg"}
                                alt={block.content}
                                className="max-w-full h-auto rounded"
                              />
                              <p className="text-sm text-muted-foreground mt-2">{block.content}</p>
                            </div>
                          )}
                          {isEditing && selectedNote.blocks.length > 1 && (
                            <Button
                              onClick={() => deleteBlock(block.id)}
                              size="sm"
                              variant="outline"
                              className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </>
              ) : (
                <CardContent className="flex items-center justify-center h-full">
                  <div className="text-center text-muted-foreground">
                    <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Select a note to view or edit</p>
                  </div>
                </CardContent>
              )}
            </Card>
          </div>
        </div>
      </div>

      {/* Hidden file inputs */}
      <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
      <input ref={pdfInputRef} type="file" accept=".pdf" onChange={handlePdfUpload} className="hidden" />
    </div>
  )
}
