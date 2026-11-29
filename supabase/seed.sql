-- Seed Data for PCMaternal — Grand River Postpartum Clinic

-- 1. Clinic
INSERT INTO clinics (id, name)
VALUES ('11111111-1111-1111-1111-111111111111', 'Grand River Postpartum Clinic')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;

-- 2. Standardized Clinic Questionnaire
INSERT INTO questionnaires (id, clinic_id, title, version, sections, is_active)
VALUES (
    '22222222-2222-2222-2222-222222222222',
    '11111111-1111-1111-1111-111111111111',
    'Postpartum Recovery Check-In',
    '1.0',
    '[
      {
        "id": "physical",
        "tagLabel": "Physical & Pain",
        "title": "Physical Recovery & Pain",
        "questions": [
          { "id": "painScore", "label": "Current physical pain level (0 = None, 10 = Severe)", "type": "scale", "min": 0, "max": 10 },
          { "id": "incisionConcern", "label": "Any new redness, warmth, or swelling at incision/perineum?", "type": "boolean" },
          { "id": "bleedingIncrease", "label": "Has vaginal bleeding increased or turned bright red again?", "type": "boolean" }
        ]
      },
      {
        "id": "neuro_bp",
        "tagLabel": "Headache / BP",
        "title": "Headache & Blood Pressure",
        "questions": [
          { "id": "persistentHeadache", "label": "New or persistent headache that does not improve with rest?", "type": "boolean" },
          { "id": "visionChanges", "label": "Blurry vision, flashing lights, or spots?", "type": "boolean", "urgent": true }
        ]
      },
      {
        "id": "wellbeing",
        "tagLabel": "Mood & Rest",
        "title": "Emotional Well-Being & Rest",
        "questions": [
          { "id": "moodScore", "label": "How supported and rested have you felt? (1 = Overwhelmed, 5 = Supported)", "type": "scale", "min": 1, "max": 5 }
        ]
      },
      {
        "id": "feeding",
        "tagLabel": "Feeding",
        "title": "Feeding & Lactation",
        "questions": [
          { "id": "feedingConcern", "label": "Any feeding or lactation discomfort or questions?", "type": "boolean" }
        ]
      },
      {
        "id": "urgent_safety",
        "tagLabel": "Urgent Signs",
        "title": "Urgent Warning Signs",
        "questions": [
          { "id": "chestPainBreathing", "label": "Chest pain, fast heart rate, or trouble breathing?", "type": "boolean", "urgent": true },
          { "id": "heavyBleedingPad", "label": "Soaking through 1 or more pads in under an hour?", "type": "boolean", "urgent": true }
        ]
      }
    ]'::jsonb,
    TRUE
)
ON CONFLICT (id) DO UPDATE SET sections = EXCLUDED.sections;

-- 3. Clinic Educational Resource Library
INSERT INTO clinic_resources (id, clinic_id, category, title, summary, url)
VALUES
    (
        '33333333-3333-3333-3333-333333333301',
        '11111111-1111-1111-1111-111111111111',
        'Physical Recovery',
        'Postpartum Physical Recovery & Pain Guide (PHAC)',
        'What normal healing looks like in weeks 1–6 and when to contact your care team.',
        'https://www.canada.ca/en/public-health/services/publications/healthy-living/maternity-newborn-care-guidelines.html'
    ),
    (
        '33333333-3333-3333-3333-333333333302',
        '11111111-1111-1111-1111-111111111111',
        'Headache & Blood Pressure',
        'Postpartum Headaches & Blood Pressure Checklist (CDC)',
        'How to monitor headaches and blood pressure changes after delivery.',
        'https://www.cdc.gov/hearher/maternal-warning-signs/index.html'
    ),
    (
        '33333333-3333-3333-3333-333333333303',
        '11111111-1111-1111-1111-111111111111',
        'Mood & Well-Being',
        'Postpartum Mood, Anxiety & Local Support (Canada.ca)',
        'Practical rest strategies and Ontario perinatal mental health support lines.',
        'https://www.canada.ca/en/public-health/services/child-infant-health/postpartum-health-guide.html'
    ),
    (
        '33333333-3333-3333-3333-333333333304',
        '11111111-1111-1111-1111-111111111111',
        'Feeding & Lactation',
        'Ontario Health811 & Lactation Support Directory',
        '24/7 registered nurse feeding support and local breastfeeding clinics.',
        'https://health811.ontario.ca/'
    )
ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, summary = EXCLUDED.summary, url = EXCLUDED.url;

-- 4. Auth Users & Profiles for Demo Roles
-- We create seed users in auth.users if not existing (password hash for demo accounts: "Password123!")
DO $$
DECLARE
    nurse_user_id  UUID := '44444444-4444-4444-4444-444444444400';
    maya_user_id   UUID := '44444444-4444-4444-4444-444444444401';
    priya_user_id  UUID := '44444444-4444-4444-4444-444444444402';
    elena_user_id  UUID := '44444444-4444-4444-4444-444444444403';
    hannah_user_id UUID := '44444444-4444-4444-4444-444444444404';
BEGIN
    -- Ensure Auth users exist with valid GoTrue fields (confirmed email + non-null token strings)
    INSERT INTO auth.users (
        id, email, raw_app_meta_data, raw_user_meta_data,
        created_at, updated_at, email_confirmed_at,
        confirmation_token, recovery_token, email_change_token_new, email_change,
        instance_id, aud, role, encrypted_password
    )
    VALUES
        (nurse_user_id, 's.jenkins@grhosp.on.ca', '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name": "Sarah Jenkins, RN", "role": "clinician"}'::jsonb, NOW(), NOW(), NOW(), '', '', '', '', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', extensions.crypt('Password123!', extensions.gen_salt('bf'))),
        (maya_user_id, 'maya.lin@example.com', '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name": "Maya Lin", "role": "patient"}'::jsonb, NOW(), NOW(), NOW(), '', '', '', '', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', extensions.crypt('Password123!', extensions.gen_salt('bf'))),
        (priya_user_id, 'priya.patel@example.com', '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name": "Priya Patel", "role": "patient"}'::jsonb, NOW(), NOW(), NOW(), '', '', '', '', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', extensions.crypt('Password123!', extensions.gen_salt('bf'))),
        (elena_user_id, 'elena.r@example.com', '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name": "Elena Rostova", "role": "patient"}'::jsonb, NOW(), NOW(), NOW(), '', '', '', '', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', extensions.crypt('Password123!', extensions.gen_salt('bf'))),
        (hannah_user_id, 'hannah.brooks@example.com', '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name": "Hannah Brooks", "role": "patient"}'::jsonb, NOW(), NOW(), NOW(), '', '', '', '', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', extensions.crypt('Password123!', extensions.gen_salt('bf')))
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
    VALUES
        (nurse_user_id, nurse_user_id, format('{"sub":"%s","email":"s.jenkins@grhosp.on.ca"}', nurse_user_id)::jsonb, 'email', nurse_user_id::text, NOW(), NOW(), NOW()),
        (maya_user_id, maya_user_id, format('{"sub":"%s","email":"maya.lin@example.com"}', maya_user_id)::jsonb, 'email', maya_user_id::text, NOW(), NOW(), NOW()),
        (priya_user_id, priya_user_id, format('{"sub":"%s","email":"priya.patel@example.com"}', priya_user_id)::jsonb, 'email', priya_user_id::text, NOW(), NOW(), NOW()),
        (elena_user_id, elena_user_id, format('{"sub":"%s","email":"elena.r@example.com"}', elena_user_id)::jsonb, 'email', elena_user_id::text, NOW(), NOW(), NOW()),
        (hannah_user_id, hannah_user_id, format('{"sub":"%s","email":"hannah.brooks@example.com"}', hannah_user_id)::jsonb, 'email', hannah_user_id::text, NOW(), NOW(), NOW())
    ON CONFLICT DO NOTHING;

    -- User Profiles
    INSERT INTO user_profiles (id, role, clinic_id, full_name, phone)
    VALUES
        (nurse_user_id, 'clinician', '11111111-1111-1111-1111-111111111111', 'Sarah Jenkins, RN', '(519) 555-0100'),
        (maya_user_id, 'patient', '11111111-1111-1111-1111-111111111111', 'Maya Lin', '(519) 555-0148'),
        (priya_user_id, 'patient', '11111111-1111-1111-1111-111111111111', 'Priya Patel', '(519) 555-0173'),
        (elena_user_id, 'patient', '11111111-1111-1111-1111-111111111111', 'Elena Rostova', '(519) 555-0199'),
        (hannah_user_id, 'patient', '11111111-1111-1111-1111-111111111111', 'Hannah Brooks', '(519) 555-0211')
    ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, role = EXCLUDED.role;

    -- Patients
    INSERT INTO patients (id, user_id, clinic_id, dob, delivery_date, delivery_type, phipa_consent, consent_timestamp, ping_active, ping_message)
    VALUES
        (
            '55555555-5555-5555-5555-555555555501',
            maya_user_id,
            '11111111-1111-1111-1111-111111111111',
            '1996-04-12',
            CURRENT_DATE - INTERVAL '14 days',
            'Vaginal Delivery',
            TRUE,
            NOW() - INTERVAL '14 days',
            TRUE,
            'Sarah Jenkins, RN invited you to complete your Day 14 check-in'
        ),
        (
            '55555555-5555-5555-5555-555555555502',
            priya_user_id,
            '11111111-1111-1111-1111-111111111111',
            '1994-09-03',
            CURRENT_DATE - INTERVAL '6 days',
            'C-Section',
            TRUE,
            NOW() - INTERVAL '6 days',
            FALSE,
            ''
        ),
        (
            '55555555-5555-5555-5555-555555555503',
            elena_user_id,
            '11111111-1111-1111-1111-111111111111',
            '1992-11-19',
            CURRENT_DATE - INTERVAL '21 days',
            'Vaginal Delivery',
            TRUE,
            NOW() - INTERVAL '21 days',
            FALSE,
            ''
        ),
        (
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
    ON CONFLICT (id) DO UPDATE SET delivery_date = EXCLUDED.delivery_date, ping_active = EXCLUDED.ping_active;

    -- Priya's Day 2 baseline check-in (enables C++ diff vs Day 6)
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

    -- Submissions
    -- Priya's Day 6 Incision Check (Awaiting Review)
    INSERT INTO questionnaire_responses (
        id, patient_id, questionnaire_id, submission_type, checkpoint_label, selected_tags,
        answers, verbatim_comment, patient_call_requested, integrity_hash, review_status, authored_at
    )
    VALUES (
        '66666666-6666-6666-6666-666666666601',
        '55555555-5555-5555-5555-555555555502',
        '22222222-2222-2222-2222-222222222222',
        'New Concern',
        'Day 6 • Incision Check',
        ARRAY['Physical & Pain'],
        '{"painScore": 5, "incisionConcern": true, "bleedingIncrease": false, "persistentHeadache": false, "visionChanges": false, "chestPainBreathing": false, "heavyBleedingPad": false, "moodScore": 3, "feedingConcern": false}'::jsonb,
        'The right corner of my C-section bandage feels a little warm and tender since last night, no fever though.',
        TRUE,
        'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        'awaiting-review',
        NOW() - INTERVAL '2 hours'
    )
    ON CONFLICT (id) DO NOTHING;

    -- Elena's Day 21 Check-In (Reviewed)
    INSERT INTO questionnaire_responses (
        id, patient_id, questionnaire_id, submission_type, checkpoint_label, selected_tags,
        answers, verbatim_comment, patient_call_requested, integrity_hash, review_status, authored_at
    )
    VALUES (
        '66666666-6666-6666-6666-666666666602',
        '55555555-5555-5555-5555-555555555503',
        '22222222-2222-2222-2222-222222222222',
        'Scheduled Check-In',
        'Day 21 Check-In',
        ARRAY['Mood & Rest'],
        '{"painScore": 1, "incisionConcern": false, "bleedingIncrease": false, "persistentHeadache": false, "visionChanges": false, "chestPainBreathing": false, "heavyBleedingPad": false, "moodScore": 2, "feedingConcern": false}'::jsonb,
        'Physical healing is fine now, just feeling really anxious in the evenings and having trouble sleeping even when the baby sleeps.',
        FALSE,
        'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b856',
        'reviewed',
        NOW() - INTERVAL '1 day'
    )
    ON CONFLICT (id) DO NOTHING;

    -- Elena's Clinician Action
    INSERT INTO clinician_actions (
        id, response_id, clinician_id, nurse_message, assigned_resource_ids, call_requested_by_clinician, created_at
    )
    VALUES (
        '77777777-7777-7777-7777-777777777702',
        '66666666-6666-6666-6666-666666666602',
        nurse_user_id,
        'Thank you for sharing how you are feeling, Elena. Evening anxiety is very common around week 3. I have shared our postpartum mood & sleep resource below—we can also set up a supportive chat if you would like.',
        ARRAY['33333333-3333-3333-3333-333333333303'::uuid],
        FALSE,
        NOW() - INTERVAL '23 hours'
    )
    ON CONFLICT (id) DO NOTHING;

    -- Maya's Day 3 Check-In (Reviewed)
    INSERT INTO questionnaire_responses (
        id, patient_id, questionnaire_id, submission_type, checkpoint_label, selected_tags,
        answers, verbatim_comment, patient_call_requested, integrity_hash, review_status, authored_at
    )
    VALUES (
        '66666666-6666-6666-6666-666666666603',
        '55555555-5555-5555-5555-555555555501',
        '22222222-2222-2222-2222-222222222222',
        'Scheduled Check-In',
        'Day 3 Check-In',
        ARRAY['Feeding', 'Physical & Pain'],
        '{"painScore": 3, "incisionConcern": false, "bleedingIncrease": false, "persistentHeadache": false, "visionChanges": false, "chestPainBreathing": false, "heavyBleedingPad": false, "moodScore": 4, "feedingConcern": true}'::jsonb,
        'Mild cramping when nursing and a bit sore latching on the left side, otherwise resting okay.',
        FALSE,
        'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b857',
        'reviewed',
        NOW() - INTERVAL '11 days'
    )
    ON CONFLICT (id) DO NOTHING;

    -- Maya's Clinician Action
    INSERT INTO clinician_actions (
        id, response_id, clinician_id, nurse_message, assigned_resource_ids, call_requested_by_clinician, created_at
    )
    VALUES (
        '77777777-7777-7777-7777-777777777703',
        '66666666-6666-6666-6666-666666666603',
        nurse_user_id,
        'Hi Maya! Mild uterine cramping while nursing is normal in week 1. I have shared our lactation positioning guide and Health811 direct link below—let us know if soreness persists.',
        ARRAY['33333333-3333-3333-3333-333333333301'::uuid, '33333333-3333-3333-3333-333333333304'::uuid],
        FALSE,
        NOW() - INTERVAL '10 days'
    )
    ON CONFLICT (id) DO NOTHING;
END $$;
