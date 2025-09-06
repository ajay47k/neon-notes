// Database type definitions for the notes app
export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          name: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          name?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          name?: string | null
          updated_at?: string
        }
      }
      topics: {
        Row: {
          id: string
          user_id: string
          name: string
          description: string | null
          color: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          description?: string | null
          color?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          description?: string | null
          color?: string
          updated_at?: string
        }
      }
      notes: {
        Row: {
          id: string
          user_id: string
          topic_id: string | null
          title: string
          content: any // JSONB
          tags: string[]
          is_favorite: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          topic_id?: string | null
          title?: string
          content?: any
          tags?: string[]
          is_favorite?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          topic_id?: string | null
          title?: string
          content?: any
          tags?: string[]
          is_favorite?: boolean
          updated_at?: string
        }
      }
      pdfs: {
        Row: {
          id: string
          user_id: string
          topic_id: string | null
          filename: string
          original_name: string
          file_size: number | null
          mime_type: string
          storage_path: string
          uploaded_at: string
        }
        Insert: {
          id?: string
          user_id: string
          topic_id?: string | null
          filename: string
          original_name: string
          file_size?: number | null
          mime_type?: string
          storage_path: string
          uploaded_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          topic_id?: string | null
          filename?: string
          original_name?: string
          file_size?: number | null
          mime_type?: string
          storage_path?: string
        }
      }
      connections: {
        Row: {
          id: string
          user_id: string
          note1_id: string
          note2_id: string
          connection_type: string
          strength: number
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          note1_id: string
          note2_id: string
          connection_type?: string
          strength?: number
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          note1_id?: string
          note2_id?: string
          connection_type?: string
          strength?: number
        }
      }
    }
    Views: {
      user_stats: {
        Row: {
          user_id: string
          name: string | null
          email: string
          no_topics: number
          no_notes: number
          no_pdfs: number
          no_connections: number
        }
      }
    }
    Functions: {
      get_notes_with_topics: {
        Args: {
          p_user_id: string
        }
        Returns: {
          note_id: string
          title: string
          content: any
          tags: string[]
          is_favorite: boolean
          created_at: string
          updated_at: string
          topic_id: string | null
          topic_name: string | null
          topic_color: string | null
        }[]
      }
    }
  }
}

// Helper types for common operations
export type Profile = Database["public"]["Tables"]["profiles"]["Row"]
export type Topic = Database["public"]["Tables"]["topics"]["Row"]
export type Note = Database["public"]["Tables"]["notes"]["Row"]
export type PDF = Database["public"]["Tables"]["pdfs"]["Row"]
export type Connection = Database["public"]["Tables"]["connections"]["Row"]
export type UserStats = Database["public"]["Views"]["user_stats"]["Row"]

export type InsertProfile = Database["public"]["Tables"]["profiles"]["Insert"]
export type InsertTopic = Database["public"]["Tables"]["topics"]["Insert"]
export type InsertNote = Database["public"]["Tables"]["notes"]["Insert"]
export type InsertPDF = Database["public"]["Tables"]["pdfs"]["Insert"]
export type InsertConnection = Database["public"]["Tables"]["connections"]["Insert"]

export type UpdateProfile = Database["public"]["Tables"]["profiles"]["Update"]
export type UpdateTopic = Database["public"]["Tables"]["topics"]["Update"]
export type UpdateNote = Database["public"]["Tables"]["notes"]["Update"]
export type UpdatePDF = Database["public"]["Tables"]["pdfs"]["Update"]
export type UpdateConnection = Database["public"]["Tables"]["connections"]["Update"]
