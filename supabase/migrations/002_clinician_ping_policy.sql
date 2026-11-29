-- Allow clinic nurses to invite any mother in their clinic caseload to complete a scheduled check-in
DROP POLICY IF EXISTS "Clinicians can invite clinic patients to check in" ON patients;
CREATE POLICY "Clinicians can invite clinic patients to check in"
    ON patients FOR UPDATE
    TO authenticated
    USING (auth_current_user_role() = 'clinician' AND clinic_id = auth_current_user_clinic_id())
    WITH CHECK (auth_current_user_role() = 'clinician' AND clinic_id = auth_current_user_clinic_id());
