-- The super admin decides, case by case, whether the verification photos and the place on the map are shown
-- on the Our Work page and in the public PDF report. Both are OFF by default (they show a poor family's home).
alter table public.grant_requests add column if not exists show_verification_photos boolean not null default false;
alter table public.grant_requests add column if not exists show_verification_location boolean not null default false;
