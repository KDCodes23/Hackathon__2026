-- Add Hannah Brooks (4th postpartum mother) and Priya Patel's Day 2 baseline check-in
DO $$
DECLARE
    nurse_user_id  UUID := '44444444-4444-4444-4444-444444444400';
    hannah_user_id UUID := '44444444-4444-4444-4444-444444444404';
BEGIN
    INSERT INTO auth.users (
        id, email, raw_app_meta_data, raw_user_meta_data,
        created_at, updated_at, email_confirmed_at,
        confirmation_token, recovery_token, email_change_token_new, email_change,
        instance_id, aud, role, encrypted_password
    )
    VALUES (
        hannah_user_id,
        'hannah.brooks@example.com',
        '{"provider":"email","providers":["email"]}'::jsonb,
        '{"full_name": "Hannah Brooks", "role": "patient"}'::jsonb,
        NOW(), NOW(), NOW(), '', '', '', '',
        '00000000-0000-0000-0000-000000000000',
        'authenticated',
        'authenticated',
        extensions.crypt('Password123!', extensions.gen_salt('bf'))
    )
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO auth.identities (
        id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
    )
    VALUES (
        hannah_user_id,
        hannah_user_id,
        format('{"sub":"%s","email":"hannah.brooks@example.com"}', hannah_user_id)::jsonb,
        'email',
        hannah_user_id::text,
        NOW(), NOW(), NOW()
    )
    ON CONFLICT DO NOTHING;

    INSERT INTO user_profiles (id, role, clinic_id, full_name, phone)
    VALUES (
        hannah_user_id,
        'patient',
        '11111111-1111-1111-1111-111111111111',
        'Hannah Brooks',
        '(519) 555-0211'
    )
    ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, role = EXCLUDED.role;

    INSERT INTO patients (
        id, user_id, clinic_id, dob, delivery_date, delivery_type,
        phipa_consent, consent_timestamp, ping_active, ping_message
    )
    VALUES (
        '55555555-5555-5555-5555-555555555504',
        hannah_user_id,
        '11111111-1111-1111-1111-111111111111',
        '1995-07-10',
        CURRENT_DATE - INTERVAL '4 days',
        'C-Section',
        TRUE,
        NOW() - INTERVAL '4 days',
        FALSE,
        ''
    )
    ON CONFLICT (id) DO NOTHING;

    -- Priya's Day 2 baseline check-in (enables C++ deterministic diff vs Day 6)
    INSERT INTO questionnaire_responses (
        id, patient_id, questionnaire_id, submission_type, checkpoint_label, selected_tags,
        answers, verbatim_comment, patient_call_requested, integrity_hash, review_status, authored_at
    )
    VALUES (
        '66666666-6666-6666-6666-666666666604',
        '55555555-5555-5555-5555-555555555502',
        '22222222-2222-2222-2222-222222222222',
        'Scheduled Check-In',
        'Day 2 Check-In',
        ARRAY['Physical & Pain'],
        '{"painScore": 3, "incisionConcern": false, "bleedingIncrease": false, "persistentHeadache": false, "visionChanges": false, "chestPainBreathing": false, "heavyBleedingPad": false, "moodScore": 4, "feedingConcern": false}'::jsonb,
        'Moving slowly after discharge, managing soreness with scheduled ibuprofen.',
        FALSE,
        'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b858',
        'reviewed',
        NOW() - INTERVAL '4 days'
    )
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO clinician_actions (
        id, response_id, clinician_id, nurse_message, assigned_resource_ids, call_requested_by_clinician, created_at
    )
    VALUES (
        '77777777-7777-7777-7777-777777777704',
        '66666666-6666-6666-6666-666666666604',
        nurse_user_id,
        'Great to hear you are resting well, Priya. Keep the dressing clean and dry and let us know if warmth or redness appears.',
        ARRAY['33333333-3333-3333-3333-333333333301'::uuid],
        FALSE,
        NOW() - INTERVAL '3 days 22 hours'
    )
    ON CONFLICT (id) DO NOTHING;

    -- Hannah's Day 4 Headache Check (Awaiting Review)
    INSERT INTO questionnaire_responses (
        id, patient_id, questionnaire_id, submission_type, checkpoint_label, selected_tags,
        answers, verbatim_comment, patient_call_requested, integrity_hash, review_status, authored_at
    )
    VALUES (
        '66666666-6666-6666-6666-666666666605',
        '55555555-5555-5555-5555-555555555504',
        '22222222-2222-2222-2222-222222222222',
        'New Concern',
        'Day 4 • Headache & BP Check',
        ARRAY['Headache / BP'],
        '{"painScore": 4, "incisionConcern": false, "bleedingIncrease": false, "persistentHeadache": true, "visionChanges": false, "chestPainBreathing": false, "heavyBleedingPad": false, "moodScore": 3, "feedingConcern": false}'::jsonb,
        'Woke up with a dull frontal headache that did not go away after drinking water and resting for an hour.',
        FALSE,
        'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b859',
        'awaiting-review',
        NOW() - INTERVAL '3 hours'
    )
    ON CONFLICT (id) DO NOTHING;
END $$;
