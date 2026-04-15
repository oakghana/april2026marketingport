-- Migration: Add attendee_count column to meeting_requests
-- Ensures meeting form submissions storing attendee estimates no longer fail

ALTER TABLE meeting_requests
  ADD COLUMN IF NOT EXISTS attendee_count INTEGER;

-- Optional: attempt to backfill from parsed description if possible (best effort)
-- This keeps the migration simple; richer backfill can be scripted later if needed.
