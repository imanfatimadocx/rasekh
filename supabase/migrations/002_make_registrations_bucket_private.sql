-- =============================================================================
-- 002  Make the registrations bucket private
-- Run this AFTER the new code is deployed. B-Forms / Smart Cards of students
-- under 16 and payment receipts were reachable by anyone who had (or guessed)
-- the public URL. After this step they are only reachable through short-lived
-- signed URLs generated for admins on the Registrations page.
-- =============================================================================
update storage.buckets set public = false where id = 'registrations';
