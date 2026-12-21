-- Everest Eco System, part 32: employee names in English.
--
-- Run in the Neon SQL Editor AFTER neon/031 (or any time; it changes no data). Safe to re-run.
-- Then: notify pgrst, 'reload schema';
--
--   * employees.name_en: the English spelling of the name, shown when the portal's language is English.
--     Empty is fine: the portal then spells the Arabic name itself, and it can be edited any time.
--   * hr_apply(): the job form may now send an optional English name (full_name_en, up to 80 characters).
--     It is kept inside the application's answers. Nothing else in the function changes, and who may call
--     it (the grants) stays exactly as it is.

begin;

alter table employees add column if not exists name_en text;
alter table employees drop constraint if exists employees_name_en_len;
alter table employees add constraint employees_name_en_len check (name_en is null or length(name_en) <= 80);

create or replace function hr_apply(p_answers jsonb)
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare
  allowed text[] := array[
    'position', 'position_other', 'source', 'referrer', 'full_name', 'full_name_en', 'dob', 'nationality', 'marital', 'mobile', 'whatsapp',
    'email', 'military', 'address', 'governorate', 'city', 'district', 'lives_with', 'transport', 'commute',
    'instagram', 'facebook', 'linkedin', 'brothers_count', 'sisters_count', 'sibling_order',
    'school_type', 'university', 'faculty', 'major', 'grad_year', 'grade',
    'job1_company', 'job1_title', 'job1_period', 'job1_salary', 'job1_reason',
    'job2_company', 'job2_title', 'job2_period', 'job2_salary', 'job2_reason',
    'job3_company', 'job3_title', 'job3_period', 'job3_salary', 'job3_reason',
    'sales_exp', 'sales_years', 're_exp', 'prev_re_company',
    'skill_0', 'skill_1', 'skill_2', 'skill_3', 'skill_4', 'skill_5', 'skill_6', 'skill_7', 'skills_notes',
    'lang_0', 'lang_1', 'other_lang_name', 'course1_name', 'course1_org', 'course2_name', 'course2_org', 'course3_name', 'course3_org',
    'expected_salary', 'expected_commission', 'join_time', 'accept_kpi', 'accept_commission', 'weekend_work', 'career_goal',
    'emg_name', 'emg_relation', 'emg_phone', 'declare_name', 'declare_ok'];
  a jsonb; k text; pos text; mob text; ref text; aid uuid;
begin
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' or length(p_answers::text) > 20000 then
    raise exception 'bad form';
  end if;
  -- keep known fields only, as trimmed text of sane length
  select coalesce(jsonb_object_agg(key, left(btrim(value #>> '{}'), 1000)), '{}') into a
  from jsonb_each(p_answers) where key = any(allowed) and jsonb_typeof(value) in ('string', 'number') and btrim(value #>> '{}') <> '';

  if a ? 'full_name_en' then a := jsonb_set(a, '{full_name_en}', to_jsonb(left(a->>'full_name_en', 80))); end if;
  foreach k in array array['position', 'full_name', 'mobile', 'dob', 'city', 'declare_name', 'declare_ok'] loop
    if a->>k is null then raise exception 'missing %', k; end if;
  end loop;
  if length(a->>'full_name') < 5 then raise exception 'missing full_name'; end if;
  mob := regexp_replace(translate(a->>'mobile', '٠١٢٣٤٥٦٧٨٩', '0123456789'), '[^0-9]', '', 'g');
  if length(mob) not between 10 and 15 then raise exception 'bad mobile'; end if;
  if a->>'email' is not null and a->>'email' !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'bad email'; end if;
  if (a->>'dob') !~ '^\d{4}-\d{2}-\d{2}$' or (a->>'dob')::date not between current_date - interval '70 years' and current_date - interval '16 years' then
    raise exception 'bad dob';
  end if;
  if a->>'position' = 'أخرى' then
    if a->>'position_other' is null then raise exception 'missing position_other'; end if;
    pos := 'أخرى: ' || (a->>'position_other');
  elsif exists (select 1 from job_positions where title = a->>'position' and active) then
    pos := a->>'position';
  else raise exception 'bad position'; end if;

  -- one application per mobile per 30 days; at most 300 an hour in total
  perform pg_advisory_xact_lock(hashtext('hr_apply'));
  if exists (select 1 from applications where mobile = mob and created_at > now() - interval '30 days') then
    raise exception 'already applied';
  end if;
  if (select count(*) from applications where created_at > now() - interval '1 hour') >= 300 then
    raise exception 'busy';
  end if;

  ref := 'EV' || to_char(now() at time zone 'Africa/Cairo', 'YYMM') || '-' || lpad(nextval('application_ref_seq')::text, 4, '0');
  insert into applications (ref, position, full_name, mobile, email, source, answers, auto_score)
  values (ref, pos, a->>'full_name', mob, a->>'email', a->>'source', a || jsonb_build_object('mobile', mob), hr_apply_score(a))
  returning id into aid;

  -- a flood doesn't bury the inbox: past 20 an hour, applications still save quietly
  insert into notifications (user_id, kind, title, body, ref_table, ref_id)
  select user_id, 'application', 'طلب توظيف جديد: ' || (a->>'full_name'), pos || ' · ' || ref, 'applications', null
  from app_users where ('admin' = any(roles) or 'recruiter' = any(roles))
    and (select count(*) from applications where created_at > now() - interval '1 hour') <= 20;
  return ref;
end $$;

commit;

notify pgrst, 'reload schema';
