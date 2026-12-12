-- Step 13: a private Storage bucket for the day's photo.
-- Private: no public URLs, and with no storage policies the publishable key can't read or
-- write it. The app uses the secret key on the server and shows photos through signed URLs.
-- The limits back up the app's own checks: JPEG only, at most 3 MB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 3000000, array['image/jpeg'])
on conflict (id) do nothing;
