-- The verification photos and the place are shown on Our Work and in the PDF by default.
-- The super admin can still untick either one on the case page (Our Work section).
alter table public.grant_requests alter column show_verification_photos set default true;
alter table public.grant_requests alter column show_verification_location set default true;
update public.grant_requests set show_verification_photos = true, show_verification_location = true
 where (cardinality(verification_photos) > 0 or verification_location <> '') and not (show_verification_photos and show_verification_location);
