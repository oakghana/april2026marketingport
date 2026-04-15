-- Migration: Add agenda column to meeting_requests
-- Description: Ensures Supabase/Postgres schema supports meeting agendas captured by the UI

ALTER TABLE meeting_requests
  ADD COLUMN IF NOT EXISTS agenda TEXT;

-- Backfill agenda with existing notes if agenda is empty to preserve historical context
UPDATE meeting_requests
SET agenda = notes
WHERE agenda IS NULL AND notes IS NOT NULL;
