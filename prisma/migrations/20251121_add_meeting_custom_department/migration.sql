-- Migration: Add custom_department column to meeting_requests
-- Allows staff to submit department overrides captured by the UI

ALTER TABLE meeting_requests
  ADD COLUMN IF NOT EXISTS custom_department TEXT;
