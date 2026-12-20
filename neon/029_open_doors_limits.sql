-- 029: tighter limits on the three doors open to visitors (no login):
--   hr_apply (job form), hr_apply_cv (CV upload), hr_lead_capture (landing-page leads).
-- Same signatures and grants as before; only the bodies change. Safe to run twice.
--
-- What changes:
--  1. hr_lead_capture: sending the same phone again no longer adds an activity and
--     a notification every time (once per 10 minutes at most), and the "new lead"
--     notification to the distributors stops after 20 landing leads in an hour,
--     the same way the job form already does.
--  2. hr_apply_cv: CV storage is capped (100 uploads an hour, 150 MB a day in total)
--     so a flood of fake applications cannot fill the database.

create or replace function hr_lead_capture(p jsonb)
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare ph text; nm text; pid int; lid bigint; camp text; l crm_leads;
begin
  if p is null or jsonb_typeof(p) <> 'object' or length(p::text) > 4000 then raise exception 'bad form'; end if;
  ph := hr_phone(p->>'phone'); nm := left(btrim(coalesce(p->>'name', '')), 120);
  if ph !~ '^[0-9]{10,15}$' then raise exception 'bad phone'; end if;
  if nm = '' then raise exception 'name required'; end if;
  perform pg_advisory_xact_lock(hashtext('hr_lead_capture'));
  select id into pid from crm_projects where name = btrim(coalesce(p->>'project', '')) and active;
  camp := left(concat_ws(' / ', nullif(btrim(coalesce(p->>'campaign', '')), ''), nullif(btrim(coalesce(p->>'utm_source', '')), ''),
                         nullif(btrim(coalesce(p->>'utm_campaign', '')), ''), nullif(btrim(coalesce(p->>'page', '')), '')), 120);
  select * into l from crm_leads where phone = ph and stage not in ('won', 'lost');
  if l.id is not null then
    -- the same person pressing the button again: one note and one ping per 10 minutes
    if exists (select 1 from crm_activities where lead_id = l.id and kind = 'system'
                 and note like 'سجّل تاني%' and at > now() - interval '10 minutes') then
      return 'ok';
    end if;
    insert into crm_activities (lead_id, kind, note) values (l.id, 'system', left('سجّل تاني من صفحة الإنزال' || coalesce(' (' || camp || ')', ''), 1000));
    if l.owner_code is not null then
      perform hr_notify(l.owner_code, null, 'lead', l.name || ' سجّل تاني من الإعلان', 'العميل مهتم. كلّمه دلوقتي.', 'crm_leads', l.id);
    end if;
    return 'ok';
  end if;
  if (select count(*) from crm_leads where source = 'landing' and created_at > now() - interval '1 hour') >= 300 then raise exception 'busy'; end if;
  insert into crm_leads (name, phone, source, campaign, project_id, notes)
  values (nm, ph, 'landing', nullif(camp, ''), pid, left(nullif(btrim(coalesce(p->>'message', '')), ''), 2000))
  returning id into lid;
  insert into crm_activities (lead_id, kind, note) values (lid, 'system', 'وصل من صفحة الإنزال');
  -- a flood doesn't ping the distributors without end: past 20 an hour, leads still save quietly
  if (select count(*) from crm_leads where source = 'landing' and created_at > now() - interval '1 hour') <= 20 then
    perform hr_lead_notify_distributors(lid, 'ليد جديد من الإعلانات: ' || nm, 'مستني توزيع.');
  end if;
  return 'ok';
end $$;

create or replace function hr_apply_cv(p_ref text, p_mobile text, p_name text, p_mime text, p_b64 text)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare aid uuid; bin bytea; mob text; head bytea; ok boolean;
begin
  mob := regexp_replace(translate(coalesce(p_mobile, ''), '٠١٢٣٤٥٦٧٨٩', '0123456789'), '[^0-9]', '', 'g');
  select id into aid from applications
   where ref = upper(btrim(coalesce(p_ref, ''))) and mobile = mob and created_at > now() - interval '2 hours';
  if aid is null then raise exception 'not found'; end if;
  if exists (select 1 from application_files where application_id = aid) then raise exception 'already uploaded'; end if;
  if p_b64 is null or length(p_b64) > 4200000 then raise exception 'too big'; end if;
  -- total storage guard (checked before the heavy decode)
  perform pg_advisory_xact_lock(hashtext('hr_apply_cv'));
  if (select count(*) from application_files where created_at > now() - interval '1 hour') >= 100
     or (select coalesce(sum(size), 0) from application_files where created_at > now() - interval '1 day') > 157286400 then
    raise exception 'busy';
  end if;
  begin
    bin := decode(p_b64, 'base64');
  exception when others then raise exception 'bad file';
  end;
  if length(bin) > 3145728 then raise exception 'too big'; end if;
  head := substring(bin from 1 for 4);
  ok := case p_mime
      when 'application/pdf' then head = '\x25504446'::bytea
      when 'application/msword' then head = '\xd0cf11e0'::bytea
      when 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' then head = '\x504b0304'::bytea
      when 'image/jpeg' then substring(head from 1 for 3) = '\xffd8ff'::bytea
      when 'image/png' then head = '\x89504e47'::bytea
      else false end;
  if not coalesce(ok, false) then raise exception 'bad file'; end if;
  insert into application_files (application_id, name, mime, size, data)
  values (aid, left(coalesce(nullif(btrim(p_name), ''), 'cv'), 120), p_mime, length(bin), bin);
  update applications set has_cv = true where id = aid;
  return true;
end $$;
