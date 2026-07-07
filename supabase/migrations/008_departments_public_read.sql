-- ============================================================
-- Allow anon (pre-login) reads on `departments`. The chair
-- department picker on /request-access — a public page, visited
-- before sign-in — needs this list to populate; department
-- names/colleges aren't sensitive, unlike every other table here.
-- Depends on 004.
-- ============================================================
DROP POLICY IF EXISTS departments_read ON departments;
CREATE POLICY departments_read ON departments FOR SELECT TO anon, authenticated USING (true);
