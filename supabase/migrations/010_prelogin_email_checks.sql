-- ============================================================
-- Narrow, anon-callable existence checks for /request-access
-- (a pre-login page). The duplicate-account and duplicate-
-- request guards in RequestAccessPage.jsx previously only read
-- db.js's synchronous local cache, which is empty pre-login in
-- remote mode (bootstrap() only runs after sign-in) — the guards
-- were silently no-ops there, letting duplicate requests through.
-- These RPCs return a bare boolean (never row data), so anon can
-- call them without exposing the users/access_requests tables
-- themselves (both stay authenticated-only for SELECT).
-- Depends on 001, 006.
-- ============================================================
CREATE OR REPLACE FUNCTION public.email_has_account(check_email TEXT)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.users WHERE lower(email) = lower(check_email));
$$;
GRANT EXECUTE ON FUNCTION public.email_has_account(TEXT) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.email_has_open_request(check_email TEXT)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.access_requests
    WHERE lower(email) = lower(check_email) AND status IN ('pending', 'deferred')
  );
$$;
GRANT EXECUTE ON FUNCTION public.email_has_open_request(TEXT) TO anon, authenticated;
