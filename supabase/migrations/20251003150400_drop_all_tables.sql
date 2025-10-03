/*
  # Drop All Existing Tables
  
  This migration removes all existing tables to start fresh with a new project.
  
  1. Tables Dropped
    - user_sessions
    - user_domain_access
    - domains
    - users
  
  2. Notes
    - All data will be permanently deleted
    - All foreign key constraints will be removed automatically
    - Storage buckets (if any) are not affected by this migration
*/

-- Drop tables in order (child tables first to avoid foreign key constraint issues)
DROP TABLE IF EXISTS user_sessions CASCADE;
DROP TABLE IF EXISTS user_domain_access CASCADE;
DROP TABLE IF EXISTS domains CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Drop any functions that might depend on these tables
DROP FUNCTION IF EXISTS set_user_context(uuid) CASCADE;
