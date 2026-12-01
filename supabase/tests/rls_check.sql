\set ON_ERROR_STOP off
\pset format unaligned
\pset tuples_only on
-- users
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'),('22222222-2222-2222-2222-222222222222'),('33333333-3333-3333-3333-333333333333');
update public.profiles set role='super_admin' where id='11111111-1111-1111-1111-111111111111';
update public.profiles set role='viewer'      where id='22222222-2222-2222-2222-222222222222';
update public.profiles set role='editor'      where id='33333333-3333-3333-3333-333333333333';
select 'profiles auto-created: ' || count(*) from public.profiles;

-- numbering as service_role
set role service_role;
select 'numbers: ' || public.next_number('RHS-2026-12-') || ', ' || public.next_number('RHS-2026-12-') || ', ' || public.next_number('CRN-2026-12-');
insert into public.members (registration_no,cnic,full_name,status) values ('RHS-2026-12-01','35201-1234567-1','Ali','Active');
insert into public.news (title,body,is_published) values ('{"en":"pub"}','{"en":"x"}',true),('{"en":"draft"}','{"en":"x"}',false);
insert into public.charity_donations (cnic,amount) values ('35201-1234567-1',500);
-- one open case per CNIC
insert into public.grant_requests (crn,cnic,name) values ('CRN-1','35201-1234567-1','Ali');
insert into public.grant_requests (crn,cnic,name) values ('CRN-2','35201-1234567-1','Ali');   -- must FAIL (duplicate open)
update public.grant_requests set status='Closed' where crn='CRN-1';
insert into public.grant_requests (crn,cnic,name) values ('CRN-3','35201-1234567-1','Ali');   -- ok after closing
update public.grant_requests set decision='Rejected' where crn='CRN-3';
insert into public.grant_requests (crn,cnic,name) values ('CRN-4','35201-1234567-1','Ali');   -- ok after rejection
select 'grants: ' || count(*) from public.grant_requests;
reset role;

-- anon (the public browser key)
set role anon;
select 'anon news visible: ' || count(*) from public.news;
select 'anon members visible: ' || count(*) from public.members;
select 'anon donations visible: ' || count(*) from public.charity_donations;
select 'anon grants visible: ' || count(*) from public.grant_requests;
insert into public.members (registration_no,cnic,full_name) values ('X','1','hack');            -- must FAIL
select public.next_number('RHS-2026-12-');                                                       -- must FAIL (permission)
update public.news set is_published = true;                                                      -- affects 0 rows
select 'anon site_content write: ' || (select count(*) from (select 1) s);
insert into public.site_content (key,data) values ('home','{}');                                 -- must FAIL
reset role;

-- viewer
set role authenticated; set request.jwt.claim.sub='22222222-2222-2222-2222-222222222222';
select 'viewer sees members: ' || count(*) from public.members;
update public.members set status='Banned';                                                      -- 0 rows (read-only role)
insert into public.news (title,body) values ('{}','{}');                                         -- must FAIL
select 'viewer sees audit: ' || count(*) from public.audit_log;
reset role;

-- editor
set role authenticated; set request.jwt.claim.sub='33333333-3333-3333-3333-333333333333';
insert into public.news (title,body) values ('{"en":"by editor"}','{"en":"x"}');                 -- ok
select 'editor sees donations: ' || count(*) from public.charity_donations;                     -- 0 (no finance access)
select 'editor sees drafts: ' || count(*) from public.news where not is_published;
update public.profiles set role='super_admin' where id='33333333-3333-3333-3333-333333333333';  -- 0 rows: cannot promote self
reset role;
select 'editor still: ' || role from public.profiles where id='33333333-3333-3333-3333-333333333333';

-- single current APK
insert into public.app_versions (version_name,version_code,apk_url,is_current) values ('1.0',1,'u',true);
insert into public.app_versions (version_name,version_code,apk_url,is_current) values ('1.1',2,'u',true);  -- must FAIL
