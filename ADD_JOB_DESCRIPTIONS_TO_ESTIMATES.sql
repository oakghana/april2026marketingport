-- Add job descriptions field to estimates for tracking exact services performed
-- This allows marketing staff to select multiple job types (SPRAYING, FOGGING, FUMIGATION, DERRATING, TERMITE CONTROL)
-- which will appear with checkmarks on the estimate PDF

ALTER TABLE estimates_table
  ADD COLUMN IF NOT EXISTS job_descriptions JSONB DEFAULT '[]'::jsonb;

COMMENT ON COLUMN estimates_table.job_descriptions IS 'Array of selected job types from: SPRAYING, FOGGING, FUMIGATION, DERRATING, TERMITE CONTROL';

-- Create index for faster queries on job descriptions
CREATE INDEX IF NOT EXISTS idx_estimates_job_descriptions 
  ON estimates_table USING gin (job_descriptions);
