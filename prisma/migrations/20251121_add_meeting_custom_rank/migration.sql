-- Migration: Add custom_rank column to meeting_requests
-- Enables form submissions with user-entered ranks/designations

ALTER TABLE meeting_requests
  ADD COLUMN IF NOT EXISTS custom_rank TEXT;
