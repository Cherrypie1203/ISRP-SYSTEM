-- ============================================================
-- ISRP (Integrated Scheme for Ranking and Promotion) schema
-- Encodes the MSU ISRP Revised 2005 scheme: the seven criteria,
-- the coded point reference table, weights, base points, the
-- rank scheme, per-application credential entries, per-criterion
-- previous points, and TER history.
-- Depends on 001_initial_schema.sql.
-- ============================================================

-- ============================================
-- The seven ISRP criteria
-- ============================================
CREATE TABLE IF NOT EXISTS isrp_criteria (
  criterion_no INTEGER PRIMARY KEY CHECK (criterion_no BETWEEN 1 AND 7),
  roman VARCHAR(5) NOT NULL,
  key VARCHAR(20) UNIQUE NOT NULL,
  name VARCHAR(120) NOT NULL
);

INSERT INTO isrp_criteria (criterion_no, roman, key, name) VALUES
  (1, 'I',   'edu',    'Educational Attainment'),
  (2, 'II',  'work',   'Work Experience'),
  (3, 'III', 'prod',   'Productivity'),
  (4, 'IV',  'ter',    'Teaching Efficiency Rating'),
  (5, 'V',   'growth', 'Professional Growth'),
  (6, 'VI',  'inst',   'Institutional Services / Extra-Academic Activities'),
  (7, 'VII', 'ext',    'Extension Services')
ON CONFLICT (criterion_no) DO NOTHING;

-- ============================================
-- Coded point reference (the TableofWeightsRANK lookup)
-- points        : fixed point value (null when evaluator must set it)
-- points_min/max: allowed range when the scheme gives a range (e.g. trainings)
-- yearly_cap    : max creditable items per year (seminars 3, trainings 1, ...)
-- ============================================
CREATE TABLE IF NOT EXISTS isrp_criteria_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code VARCHAR(20) UNIQUE NOT NULL,
  criterion_no INTEGER NOT NULL REFERENCES isrp_criteria(criterion_no),
  section VARCHAR(120) NOT NULL,
  label TEXT NOT NULL,
  points NUMERIC(8,4),
  points_min NUMERIC(8,4),
  points_max NUMERIC(8,4),
  unit VARCHAR(80) NOT NULL DEFAULT 'per item',
  level VARCHAR(30),
  yearly_cap INTEGER,
  requires_evaluator_input BOOLEAN NOT NULL DEFAULT false,
  notes TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_isrp_criteria_items_criterion ON isrp_criteria_items(criterion_no);

-- ============================================
-- Table of Weights (per target rank category)
-- ============================================
CREATE TABLE IF NOT EXISTS isrp_weights (
  rank_category VARCHAR(50) NOT NULL,
  criterion_key VARCHAR(20) NOT NULL REFERENCES isrp_criteria(key),
  weight NUMERIC(4,2) NOT NULL,
  PRIMARY KEY (rank_category, criterion_key)
);

INSERT INTO isrp_weights (rank_category, criterion_key, weight) VALUES
  ('Associate Professor',  'edu', 0.3), ('Associate Professor',  'work', 0.4),
  ('Associate Professor',  'prod', 0.7), ('Associate Professor', 'ter', 0.4),
  ('Associate Professor',  'growth', 0.2), ('Associate Professor', 'inst', 0.2),
  ('Associate Professor',  'ext', 0.2),
  ('Full Professor',       'edu', 0.2), ('Full Professor',       'work', 0.3),
  ('Full Professor',       'prod', 0.8), ('Full Professor',      'ter', 0.4),
  ('Full Professor',       'growth', 0.1), ('Full Professor',    'inst', 0.3),
  ('Full Professor',       'ext', 0.3),
  ('Research Professor',   'edu', 0.1), ('Research Professor',   'work', 0.2),
  ('Research Professor',   'prod', 0.9), ('Research Professor',  'ter', 0.4),
  ('Research Professor',   'growth', 0.0), ('Research Professor','inst', 0.4),
  ('Research Professor',   'ext', 0.4),
  ('University Professor', 'edu', 0.0), ('University Professor', 'work', 0.1),
  ('University Professor', 'prod', 1.0), ('University Professor','ter', 0.4),
  ('University Professor', 'growth', 0.0), ('University Professor','inst', 0.6),
  ('University Professor', 'ext', 0.6)
ON CONFLICT (rank_category, criterion_key) DO UPDATE SET weight = EXCLUDED.weight;

-- ============================================
-- Base points per rank category
-- ============================================
CREATE TABLE IF NOT EXISTS isrp_base_points (
  rank_category VARCHAR(50) PRIMARY KEY,
  base_points NUMERIC(6,2) NOT NULL
);

INSERT INTO isrp_base_points (rank_category, base_points) VALUES
  ('Instructor', 0), ('Assistant Professor', 0), ('Associate Professor', 70),
  ('Full Professor', 100), ('Research Professor', 280), ('University Professor', 420)
ON CONFLICT (rank_category) DO UPDATE SET base_points = EXCLUDED.base_points;

-- ============================================
-- Rank scheme: grand-total thresholds -> rank
-- ============================================
CREATE TABLE IF NOT EXISTS isrp_rank_scheme (
  min_points NUMERIC(6,2) NOT NULL,
  rank VARCHAR(60) NOT NULL,
  track VARCHAR(20) NOT NULL DEFAULT 'collegiate' CHECK (track IN ('collegiate', 'teacher')),
  PRIMARY KEY (track, min_points)
);

INSERT INTO isrp_rank_scheme (min_points, rank, track) VALUES
  (30,'Instructor I','collegiate'),(40,'Instructor II','collegiate'),(50,'Instructor III','collegiate'),
  (60,'Assistant Professor I','collegiate'),(70,'Assistant Professor II','collegiate'),
  (80,'Assistant Professor III','collegiate'),(90,'Assistant Professor IV','collegiate'),
  (100,'Associate Professor I','collegiate'),(110,'Associate Professor II','collegiate'),
  (120,'Associate Professor III','collegiate'),(130,'Associate Professor IV','collegiate'),
  (140,'Associate Professor V','collegiate'),
  (155,'Full Professor I','collegiate'),(170,'Full Professor II','collegiate'),
  (185,'Full Professor III','collegiate'),(200,'Full Professor IV','collegiate'),
  (215,'Full Professor V','collegiate'),(230,'Full Professor VI','collegiate'),
  (350,'Research Professor','collegiate'),(500,'University Professor','collegiate'),
  (30,'Teacher I','teacher'),(40,'Teacher II','teacher'),(50,'Teacher III','teacher'),
  (60,'Master Teacher I','teacher'),(70,'Master Teacher II','teacher'),
  (80,'Master Teacher III','teacher'),(90,'Master Teacher IV','teacher')
ON CONFLICT (track, min_points) DO UPDATE SET rank = EXCLUDED.rank;

-- ============================================
-- Applications: ISRP-specific columns
-- ============================================
ALTER TABLE promotion_applications
  ADD COLUMN IF NOT EXISTS rank_category VARCHAR(50),
  ADD COLUMN IF NOT EXISTS current_rank VARCHAR(60),
  ADD COLUMN IF NOT EXISTS date_of_last_evaluation DATE,
  ADD COLUMN IF NOT EXISTS evaluation_snapshot JSONB;

-- ============================================
-- Per-criterion previous points (carried over from the last
-- approved evaluation; weighted together with current points,
-- exactly as the official Summary-2 sheet does)
-- ============================================
CREATE TABLE IF NOT EXISTS application_previous_points (
  application_id UUID NOT NULL REFERENCES promotion_applications(id) ON DELETE CASCADE,
  criterion_key VARCHAR(20) NOT NULL REFERENCES isrp_criteria(key),
  points NUMERIC(10,4) NOT NULL DEFAULT 0,
  PRIMARY KEY (application_id, criterion_key)
);

-- ============================================
-- Credential line items (one row per certificate, publication,
-- committee S.O., service period, ...). Points are derived from
-- the referenced criteria item; evaluators may override within
-- the allowed range, with a recorded reason.
-- ============================================
CREATE TABLE IF NOT EXISTS application_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  application_id UUID NOT NULL REFERENCES promotion_applications(id) ON DELETE CASCADE,
  criteria_item_id UUID NOT NULL REFERENCES isrp_criteria_items(id),
  description TEXT NOT NULL,
  reference_no VARCHAR(255),           -- S.O. / O.O. / certificate / DOI
  event_date DATE,
  event_date_to DATE,                  -- service periods, multi-day trainings
  quantity NUMERIC(10,4) NOT NULL DEFAULT 1,  -- days served, advisees, pieces
  specialization_credit NUMERIC(4,3) NOT NULL DEFAULT 1
    CHECK (specialization_credit IN (1, 0.667, 0.333, 0.5)),  -- full / allied / unrelated / outside-field productivity
  authorship_share NUMERIC(4,3) NOT NULL DEFAULT 1
    CHECK (authorship_share > 0 AND authorship_share <= 1),   -- co-authorship split
  computed_points NUMERIC(10,4),
  points_override NUMERIC(10,4),
  override_reason TEXT,
  validated BOOLEAN,                   -- null = pending, true/false = evaluator decision
  evaluator_remarks TEXT,
  locked_by_application UUID REFERENCES promotion_applications(id),  -- set when consumed by an approved evaluation
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_application_entries_application ON application_entries(application_id);
CREATE INDEX idx_application_entries_item ON application_entries(criteria_item_id);

-- ============================================
-- TER history: one row per faculty per semester. Only rows not
-- yet credited to an approved evaluation may earn points in a
-- new application ("credentials are used once" rule).
-- Points formula (ISRP 2005): (rating - 75) * 0.20, rating 50-100.
-- ============================================
CREATE TABLE IF NOT EXISTS ter_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  faculty_id UUID NOT NULL REFERENCES faculty_profiles(id) ON DELETE CASCADE,
  school_year VARCHAR(20) NOT NULL,     -- '2021-2022'
  semester VARCHAR(20) NOT NULL CHECK (semester IN ('1st Semester', '2nd Semester', 'Summer')),
  rating NUMERIC(7,4) NOT NULL CHECK (rating >= 50 AND rating <= 100),
  credited_application_id UUID REFERENCES promotion_applications(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (faculty_id, school_year, semester)
);

CREATE INDEX idx_ter_records_faculty ON ter_records(faculty_id);

-- Descriptive band + points, derived (single source of truth in SQL)
CREATE OR REPLACE FUNCTION ter_band(rating NUMERIC)
RETURNS TEXT AS $$
  SELECT CASE
    WHEN rating >= 93 THEN 'Outstanding'
    WHEN rating >= 85 THEN 'Very Satisfactory'
    WHEN rating >= 75 THEN 'Satisfactory'
    WHEN rating >= 66 THEN 'Poor'
    ELSE 'Failed'
  END;
$$ LANGUAGE sql IMMUTABLE;

CREATE OR REPLACE FUNCTION ter_points(rating NUMERIC)
RETURNS NUMERIC AS $$
  SELECT GREATEST(0, ROUND((rating - 75) * 0.20, 4));
$$ LANGUAGE sql IMMUTABLE;

-- ============================================
-- updated_at triggers (uses function from 001)
-- ============================================
CREATE TRIGGER update_isrp_criteria_items_updated_at BEFORE UPDATE ON isrp_criteria_items
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_application_entries_updated_at BEFORE UPDATE ON application_entries
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- Row Level Security
-- Reference tables: readable by any signed-in user.
-- Faculty data: owner, evaluators and admins.
-- ============================================
CREATE OR REPLACE FUNCTION current_app_role()
RETURNS TEXT AS $$
  SELECT role FROM public.users WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

ALTER TABLE isrp_criteria          ENABLE ROW LEVEL SECURITY;
ALTER TABLE isrp_criteria_items    ENABLE ROW LEVEL SECURITY;
ALTER TABLE isrp_weights           ENABLE ROW LEVEL SECURITY;
ALTER TABLE isrp_base_points       ENABLE ROW LEVEL SECURITY;
ALTER TABLE isrp_rank_scheme       ENABLE ROW LEVEL SECURITY;
ALTER TABLE application_previous_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE application_entries    ENABLE ROW LEVEL SECURITY;
ALTER TABLE ter_records            ENABLE ROW LEVEL SECURITY;

-- Reference data: read for all authenticated, write for admins
CREATE POLICY ref_read_isrp_criteria ON isrp_criteria FOR SELECT TO authenticated USING (true);
CREATE POLICY ref_read_isrp_items    ON isrp_criteria_items FOR SELECT TO authenticated USING (true);
CREATE POLICY ref_read_isrp_weights  ON isrp_weights FOR SELECT TO authenticated USING (true);
CREATE POLICY ref_read_isrp_base     ON isrp_base_points FOR SELECT TO authenticated USING (true);
CREATE POLICY ref_read_isrp_scheme   ON isrp_rank_scheme FOR SELECT TO authenticated USING (true);
CREATE POLICY ref_admin_isrp_items   ON isrp_criteria_items FOR ALL TO authenticated
  USING (current_app_role() = 'admin') WITH CHECK (current_app_role() = 'admin');

-- Entries / previous points: the owning faculty, evaluators, admins
CREATE POLICY entries_rw ON application_entries FOR ALL TO authenticated
  USING (
    current_app_role() IN ('admin', 'evaluator')
    OR application_id IN (
      SELECT pa.id FROM promotion_applications pa
      JOIN faculty_profiles fp ON fp.id = pa.faculty_id
      WHERE fp.user_id = auth.uid()
    )
  )
  WITH CHECK (
    current_app_role() IN ('admin', 'evaluator')
    OR application_id IN (
      SELECT pa.id FROM promotion_applications pa
      JOIN faculty_profiles fp ON fp.id = pa.faculty_id
      WHERE fp.user_id = auth.uid()
    )
  );

CREATE POLICY prev_points_rw ON application_previous_points FOR ALL TO authenticated
  USING (
    current_app_role() IN ('admin', 'evaluator')
    OR application_id IN (
      SELECT pa.id FROM promotion_applications pa
      JOIN faculty_profiles fp ON fp.id = pa.faculty_id
      WHERE fp.user_id = auth.uid()
    )
  )
  WITH CHECK (current_app_role() IN ('admin', 'evaluator'));

CREATE POLICY ter_read ON ter_records FOR SELECT TO authenticated
  USING (
    current_app_role() IN ('admin', 'evaluator')
    OR faculty_id IN (SELECT id FROM faculty_profiles WHERE user_id = auth.uid())
  );
CREATE POLICY ter_write ON ter_records FOR ALL TO authenticated
  USING (current_app_role() IN ('admin', 'evaluator'))
  WITH CHECK (current_app_role() IN ('admin', 'evaluator'));
