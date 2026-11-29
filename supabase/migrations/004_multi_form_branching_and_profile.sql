-- 004_multi_form_branching_and_profile.sql
-- Adds extended patient clinical profile fields, multi-form questionnaire metadata,
-- clinician-to-patient form assignments, and immutable patient profile snapshots on submissions.

-- 1. Extended Patient Clinical Profile (from working notes)
ALTER TABLE patients
    ADD COLUMN IF NOT EXISTS baby_dob DATE,
    ADD COLUMN IF NOT EXISTS allergies TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS blood_type TEXT NOT NULL DEFAULT 'Unknown'
        CHECK (blood_type IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown')),
    ADD COLUMN IF NOT EXISTS current_medications TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS health_conditions TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS mental_health_history TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS family_history TEXT NOT NULL DEFAULT '';

-- 2. Multi-Form Questionnaire Metadata (Default Check-In + Uploaded / Preset Forms like EPDS)
ALTER TABLE questionnaires
    ADD COLUMN IF NOT EXISTS slug TEXT,
    ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'custom'
        CHECK (category IN ('default_checkin', 'screening', 'custom')),
    ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'built_in'
        CHECK (source IN ('built_in', 'uploaded_fhir', 'uploaded_json')),
    ADD COLUMN IF NOT EXISTS is_default BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS scoring_mode TEXT NOT NULL DEFAULT 'none'
        CHECK (scoring_mode IN ('none', 'sum')),
    ADD COLUMN IF NOT EXISTS max_score INTEGER;

UPDATE questionnaires
SET
    slug = COALESCE(slug, 'postpartum-recovery-checkin'),
    category = 'default_checkin',
    source = 'built_in',
    is_default = TRUE
WHERE id = '22222222-2222-2222-2222-222222222222';

-- 3. Clinician Form Assignments (FHIR Task) — assign uploaded/preset forms clinic-wide or per mother
CREATE TABLE IF NOT EXISTS patient_form_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
    patient_id UUID REFERENCES patients(id) ON DELETE CASCADE, -- NULL = clinic-wide
    questionnaire_id UUID NOT NULL REFERENCES questionnaires(id) ON DELETE CASCADE,
    assigned_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
    note TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'completed', 'dismissed')),
    completed_response_id UUID REFERENCES questionnaire_responses(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_form_assignments_clinic_patient
    ON patient_form_assignments (clinic_id, patient_id, status);

-- 4. Immutable Patient Profile Snapshot & Informational Score on Submissions
ALTER TABLE questionnaire_responses
    ADD COLUMN IF NOT EXISTS questionnaire_title TEXT NOT NULL DEFAULT 'Postpartum Recovery Check-In',
    ADD COLUMN IF NOT EXISTS patient_profile_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS computed_score INTEGER;

-- Expand immutability trigger so patient_profile_snapshot, questionnaire_title, and computed_score
-- are also locked once submitted (Zero Data Manipulation guardrail).
CREATE OR REPLACE FUNCTION prevent_patient_data_mutation()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.answers IS DISTINCT FROM OLD.answers
       OR NEW.verbatim_comment IS DISTINCT FROM OLD.verbatim_comment
       OR NEW.integrity_hash IS DISTINCT FROM OLD.integrity_hash
       OR NEW.patient_id IS DISTINCT FROM OLD.patient_id
       OR NEW.questionnaire_id IS DISTINCT FROM OLD.questionnaire_id
       OR NEW.questionnaire_title IS DISTINCT FROM OLD.questionnaire_title
       OR NEW.patient_profile_snapshot IS DISTINCT FROM OLD.patient_profile_snapshot
       OR NEW.computed_score IS DISTINCT FROM OLD.computed_score
       OR NEW.submission_type IS DISTINCT FROM OLD.submission_type
       OR NEW.checkpoint_label IS DISTINCT FROM OLD.checkpoint_label
       OR NEW.authored_at IS DISTINCT FROM OLD.authored_at THEN
        RAISE EXCEPTION 'Patient submission answers, profile snapshot, verbatim comments, and audit metadata are immutable.';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 5. Row-Level Security for patient_form_assignments (PHIPA Tenant Isolation)
ALTER TABLE patient_form_assignments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "View clinic or own form assignments" ON patient_form_assignments;
CREATE POLICY "View clinic or own form assignments"
    ON patient_form_assignments FOR SELECT
    TO authenticated
    USING (
        (patient_id = auth_current_patient_id())
        OR (patient_id IS NULL AND clinic_id = auth_current_user_clinic_id())
        OR (auth_current_user_role() = 'clinician' AND clinic_id = auth_current_user_clinic_id())
    );

DROP POLICY IF EXISTS "Clinicians can manage clinic form assignments" ON patient_form_assignments;
CREATE POLICY "Clinicians can manage clinic form assignments"
    ON patient_form_assignments FOR ALL
    TO authenticated
    USING (auth_current_user_role() = 'clinician' AND clinic_id = auth_current_user_clinic_id())
    WITH CHECK (auth_current_user_role() = 'clinician' AND clinic_id = auth_current_user_clinic_id());

DROP POLICY IF EXISTS "Patients can mark assigned forms completed" ON patient_form_assignments;
CREATE POLICY "Patients can mark assigned forms completed"
    ON patient_form_assignments FOR UPDATE
    TO authenticated
    USING (
        patient_id = auth_current_patient_id()
        OR (patient_id IS NULL AND clinic_id = auth_current_user_clinic_id())
    );

-- 6. Realtime Subscriptions for Forms & Assignments
DO $$
BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE questionnaires;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

DO $$
BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE patient_form_assignments;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;
