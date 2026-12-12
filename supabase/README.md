# Database changes

Run these in the Supabase SQL editor, in order:

1. `001_batch_sessions_and_access_control.sql` - **before** deploying. Adds the `batch_sessions` table, batch-targeted notifications, and tightens policies on notifications, client leads, profiles and registration uploads.
2. Deploy the app.
3. `002_make_registrations_bucket_private.sql` - after deploying.
4. `003_lock_down_performance_OPTIONAL.sql` - after deploying; read the header first.

## Review the rest of your policies

The repo does not contain the policies for the other tables, so they could not be audited from code. Run this and check that no table lets students write where they should not (profiles, enrollments, performance, quiz_submissions, reviews, registrations, newsletter_subscribers):

```sql
select schemaname, tablename, policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname in ('public', 'storage')
order by tablename, policyname;
```

## Environment variables

`SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `RESEND_API_KEY`, `NEXT_PUBLIC_SITE_URL` (the old `NEXT_PUBLIC_APP_URL` still works as a fallback).
