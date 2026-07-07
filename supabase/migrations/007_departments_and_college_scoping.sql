-- ============================================================
-- Full department list for all 18 MSU Main colleges (real org
-- chart, supplied by the user), plus a fix for a real scoping
-- bug: `users` never got a direct `college` column (004 only
-- added dept_id), so current_app_college() returned NULL for
-- any dean not artificially anchored to a department — a real
-- self-registered dean would be locked out of their own
-- college's applications under RLS. Depends on 001, 004, 005.
-- ============================================================

-- ============================================
-- Rename the 4 pre-existing departments to match the official
-- names, and drop the "College of " prefix from `college` so it
-- matches the bare strings in src/data/colleges.js exactly
-- (COLLEGES has no "College of " prefix — this mismatch meant
-- department-derived college and self-registered college never
-- string-matched for the same real college).
-- ============================================
UPDATE departments SET name = 'Information Sciences Department', college = 'Information and Computing Sciences'
  WHERE id = 'a1000000-0000-4000-8000-000000000001';
UPDATE departments SET name = 'Computing Sciences Department', college = 'Information and Computing Sciences'
  WHERE id = 'a1000000-0000-4000-8000-000000000002';
UPDATE departments SET name = 'Mathematics Department', college = 'Natural Sciences and Mathematics'
  WHERE id = 'a1000000-0000-4000-8000-000000000003';
UPDATE departments SET name = 'English Department', college = 'Social Sciences and Humanities'
  WHERE id = 'a1000000-0000-4000-8000-000000000004';

-- ============================================
-- Remaining departments across all colleges
-- ============================================
INSERT INTO departments (name, college) VALUES
  -- Agriculture
  ('Agribusiness Management Department', 'Agriculture'),
  ('Agricultural Education & Extension Department', 'Agriculture'),
  ('Animal Science Department', 'Agriculture'),
  ('Graduate (COA)', 'Agriculture'),
  ('Plant Science Department', 'Agriculture'),
  -- Business Administration and Accountancy
  ('Accountancy Department', 'Business Administration and Accountancy'),
  ('Economics Department', 'Business Administration and Accountancy'),
  ('Graduate (CBAA)', 'Business Administration and Accountancy'),
  ('Management Department', 'Business Administration and Accountancy'),
  ('Marketing Department', 'Business Administration and Accountancy'),
  -- Education
  ('Elementary Teaching Department', 'Education'),
  ('Graduate (CED)', 'Education'),
  ('Home Economics Department', 'Education'),
  ('Secondary Teaching Department', 'Education'),
  -- Engineering
  ('Agricultural Engineering Department', 'Engineering'),
  ('Chemical Engineering Department', 'Engineering'),
  ('Civil Engineering Department', 'Engineering'),
  ('Electrical & Electronic Engineering Department', 'Engineering'),
  ('Mechanical Engineering Department', 'Engineering'),
  -- Division of Engineering Technology
  ('Graduate (Division of Engineering Technology)', 'Division of Engineering Technology'),
  ('Metal Department', 'Division of Engineering Technology'),
  ('Wood Department', 'Division of Engineering Technology'),
  -- Fisheries and Aquatic Sciences
  ('Fisheries Department', 'Fisheries and Aquatic Sciences'),
  ('Fisheries Technology', 'Fisheries and Aquatic Sciences'),
  -- Forestry and Environmental Studies
  ('Environmental Studies Department', 'Forestry and Environmental Studies'),
  ('Forestry Department', 'Forestry and Environmental Studies'),
  ('Graduate (CFES)', 'Forestry and Environmental Studies'),
  -- Health Sciences
  ('Graduate (CHS)', 'Health Sciences'),
  ('Nursing Department', 'Health Sciences'),
  -- Hospitality and Tourism Management
  ('Hospitality Management Department', 'Hospitality and Tourism Management'),
  ('Tourism Management Department', 'Hospitality and Tourism Management'),
  -- King Faisal Center for Islamic, Arabic and Asian Studies
  ('Graduate (KFCIAAS)', 'King Faisal Center for Islamic, Arabic and Asian Studies'),
  ('International Relations Department', 'King Faisal Center for Islamic, Arabic and Asian Studies'),
  ('Islamic Studies Department', 'King Faisal Center for Islamic, Arabic and Asian Studies'),
  ('Teaching Arabic Department', 'King Faisal Center for Islamic, Arabic and Asian Studies'),
  -- Law and Medicine: single-unit colleges, one department each
  ('Law Department', 'Law College/Department'),
  ('Medicine Department', 'Medicine College/Department'),
  -- Natural Sciences and Mathematics (Mathematics Department renamed above)
  ('Biology Department', 'Natural Sciences and Mathematics'),
  ('Chemistry Department', 'Natural Sciences and Mathematics'),
  ('Graduate (CNSM)', 'Natural Sciences and Mathematics'),
  ('Physics Department', 'Natural Sciences and Mathematics'),
  -- Public Affairs
  ('Graduate Studies', 'Public Affairs'),
  ('Public Administration Department', 'Public Affairs'),
  ('Social Work Department', 'Public Affairs'),
  ('Sustainable Community Development Department', 'Public Affairs'),
  -- Social Sciences and Humanities (English Department renamed above)
  ('Communication & Media Studies Department', 'Social Sciences and Humanities'),
  ('Filipino Department', 'Social Sciences and Humanities'),
  ('History Department', 'Social Sciences and Humanities'),
  ('Library and Information Science Department', 'Social Sciences and Humanities'),
  ('Philosophy Department', 'Social Sciences and Humanities'),
  ('Political Science Department', 'Social Sciences and Humanities'),
  ('Psychology Department', 'Social Sciences and Humanities'),
  ('Sociology Department', 'Social Sciences and Humanities'),
  -- Sports, Physical Education and Recreation
  ('Physical Education Department', 'Sports, Physical Education and Recreation'),
  ('Graduate Studies Department', 'Sports, Physical Education and Recreation')
ON CONFLICT (name) DO UPDATE SET college = EXCLUDED.college;

-- ============================================
-- Fix: users needs a direct college column for roles that are
-- college-scoped rather than department-scoped (dean, and any
-- self-registered role without a dept_id) — mirrors the client's
-- own getUserCollege() fallback (department college, else the
-- user's own college field) in src/lib/db.js.
-- ============================================
ALTER TABLE users ADD COLUMN IF NOT EXISTS college VARCHAR(255);

CREATE OR REPLACE FUNCTION current_app_college()
RETURNS VARCHAR AS $$
  SELECT COALESCE(d.college, u.college)
  FROM public.users u
  LEFT JOIN public.departments d ON d.id = u.dept_id
  WHERE u.id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Auth signup trigger: also copy `college` from signup metadata
-- (createAuthUser in remoteDb.js now passes it through).
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
SECURITY DEFINER SET search_path = public
LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO public.users (id, email, full_name, role, status, dept_id, position, employee_id, must_change_password, college)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'role', 'faculty'),
    'active',
    NULLIF(NEW.raw_user_meta_data->>'dept_id', '')::uuid,
    NEW.raw_user_meta_data->>'position',
    NEW.raw_user_meta_data->>'employee_id',
    COALESCE((NEW.raw_user_meta_data->>'must_change_password')::boolean, false),
    NULLIF(NEW.raw_user_meta_data->>'college', '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END $$;

-- ============================================
-- access_requests: fallback for the one college with no
-- department data yet (Institute of Science Education (Graduate))
-- or any future gap — lets an applicant name their department in
-- free text when it isn't in the picker; admin creates the real
-- department row on approval.
-- ============================================
ALTER TABLE access_requests ADD COLUMN IF NOT EXISTS department_name VARCHAR(255);
