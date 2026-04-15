-- =============================================
-- DEPRECATED - pest_control_estimates already exists as a TABLE
-- =============================================
-- This script is NOT needed. The table already exists.
-- The API was incorrectly using estimates_table when pest_control_estimates exists.

-- DO NOT RUN THIS SCRIPT

-- Instead, revert the API change in:
-- app/api/pest-control-estimates/route.ts
-- Change it back from "estimates_table" to "pest_control_estimates"
