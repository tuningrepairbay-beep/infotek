/*
  # Create set_user_context RPC function

  1. New Functions
    - `set_user_context` - Sets the current user context for RLS policies
      - Takes a user_id parameter
      - Sets a custom setting that can be accessed in RLS policies
      - Returns void

  2. Purpose
    - Allows the application to set the current user context
    - Used for Row Level Security policy enforcement
    - Enables custom authentication without Supabase Auth
*/

CREATE OR REPLACE FUNCTION set_user_context(user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  PERFORM set_config('app.current_user_id', user_id::text, false);
END;
$$;
