-- Create pdfs table
CREATE TABLE IF NOT EXISTS public.pdfs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  topic_id UUID REFERENCES public.topics(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  original_name TEXT NOT NULL,
  file_size INTEGER,
  mime_type TEXT DEFAULT 'application/pdf',
  storage_path TEXT NOT NULL,
  uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.pdfs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for pdfs
CREATE POLICY "pdfs_select_own" ON public.pdfs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "pdfs_insert_own" ON public.pdfs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "pdfs_update_own" ON public.pdfs
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "pdfs_delete_own" ON public.pdfs
  FOR DELETE USING (auth.uid() = user_id);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS pdfs_user_id_idx ON public.pdfs(user_id);
CREATE INDEX IF NOT EXISTS pdfs_topic_id_idx ON public.pdfs(topic_id);
