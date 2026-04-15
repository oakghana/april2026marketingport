-- Migration: Add duration_hours column to meeting_requests
-- Allows UI payload to persist meeting length metrics

ALTER TABLE meeting_requests
  ADD COLUMN IF NOT EXISTS duration_hours NUMERIC(5,2);
