-- Create connections table for note relationships
CREATE TABLE IF NOT EXISTS public.connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  note1_id UUID NOT NULL REFERENCES public.notes(id) ON DELETE CASCADE,
  note2_id UUID NOT NULL REFERENCES public.notes(id) ON DELETE CASCADE,
  connection_type TEXT DEFAULT 'related',
  strength FLOAT DEFAULT 1.0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT different_notes CHECK (note1_id != note2_id),
  CONSTRAINT unique_connection UNIQUE (note1_id, note2_id)
);

-- Enable RLS
ALTER TABLE public.connections ENABLE ROW LEVEL SECURITY;

-- RLS Policies for connections
CREATE POLICY "connections_select_own" ON public.connections
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "connections_insert_own" ON public.connections
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "connections_update_own" ON public.connections
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "connections_delete_own" ON public.connections
  FOR DELETE USING (auth.uid() = user_id);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS connections_user_id_idx ON public.connections(user_id);
CREATE INDEX IF NOT EXISTS connections_note1_id_idx ON public.connections(note1_id);
CREATE INDEX IF NOT EXISTS connections_note2_id_idx ON public.connections(note2_id);
