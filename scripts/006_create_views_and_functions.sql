-- Create view for user statistics
CREATE OR REPLACE VIEW public.user_stats AS
SELECT 
  p.id as user_id,
  p.name,
  p.email,
  COALESCE(t.topic_count, 0) as no_topics,
  COALESCE(n.note_count, 0) as no_notes,
  COALESCE(pdf.pdf_count, 0) as no_pdfs,
  COALESCE(c.connection_count, 0) as no_connections
FROM public.profiles p
LEFT JOIN (
  SELECT user_id, COUNT(*) as topic_count 
  FROM public.topics 
  GROUP BY user_id
) t ON p.id = t.user_id
LEFT JOIN (
  SELECT user_id, COUNT(*) as note_count 
  FROM public.notes 
  GROUP BY user_id
) n ON p.id = n.user_id
LEFT JOIN (
  SELECT user_id, COUNT(*) as pdf_count 
  FROM public.pdfs 
  GROUP BY user_id
) pdf ON p.id = pdf.user_id
LEFT JOIN (
  SELECT user_id, COUNT(*) as connection_count 
  FROM public.connections 
  GROUP BY user_id
) c ON p.id = c.user_id;

-- Function to update topic counts
CREATE OR REPLACE FUNCTION update_topic_counts()
RETURNS TRIGGER AS $$
BEGIN
  -- This function can be used to maintain denormalized counts if needed
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Function to get notes with topic info
CREATE OR REPLACE FUNCTION get_notes_with_topics(p_user_id UUID)
RETURNS TABLE (
  note_id UUID,
  title TEXT,
  content JSONB,
  tags TEXT[],
  is_favorite BOOLEAN,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  topic_id UUID,
  topic_name TEXT,
  topic_color TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    n.id,
    n.title,
    n.content,
    n.tags,
    n.is_favorite,
    n.created_at,
    n.updated_at,
    t.id,
    t.name,
    t.color
  FROM public.notes n
  LEFT JOIN public.topics t ON n.topic_id = t.id
  WHERE n.user_id = p_user_id
  ORDER BY n.updated_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
