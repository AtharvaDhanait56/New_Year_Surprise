# Midnight Studio

A New Year surprise creator and viewer. The production Node service serves the creator at `/` and published pages at `/view.html?person=ID`.

## Free Render deployment with Supabase

1. Create a Free project at https://supabase.com/dashboard.
2. Open **SQL Editor**, paste the contents of `supabase-setup.sql`, and run it.
3. Open **Storage**, create a bucket named `surprise-photos`, and mark it **Public**. Photos in this bucket are publicly viewable by URL.
4. In the project settings/API keys, copy the Project URL and the server secret key. Keep the secret key in Render's environment settings only.
5. Push the project to GitHub. In Render, create a **Web Service** from the repository using Node, Free instance, build command `npm ci && npm run build`, and start command `npm start`.
6. In Render's Environment, set `SUPABASE_URL` to the project URL, `SUPABASE_SECRET_KEY` to the server secret key, and `SUPABASE_BUCKET` to `surprise-photos`. Remove the old `DATA_DIR` variable if present. Optionally set `NODE_VERSION` to `22.16.0`.
7. Deploy. Open the Render URL, add a person, publish and copy their link.

The included `render.yaml` also supports a Free Blueprint deployment with the same variables. Supabase Free has database and storage quotas and may pause inactive projects. Check https://supabase.com/pricing for current limits.

## Preserve existing data before deploying

If the old Render service is still running, export its workspace **before** redeploying. On the old version, open `https://YOUR-SERVICE.onrender.com/api/workspace`, copy the complete JSON into a file named `workspace-backup.json`, and save it. If the new version is already running, use **Export backup** in the creator instead.

After the Supabase deployment, select **Import backup**, choose the file and confirm replacement. Embedded photos are uploaded to Supabase during import. Publish each person again to restore their viewing links. Import replaces the current workspace; it does not remove old published links. If the old data has already disappeared and no backup exists, this project cannot recover it.

The first startup seeds the database from `server/seed-workspace.json` and the repository's `public/people/` files if no workspace exists yet. Later deployments do not overwrite the database. Review those files for personal content before pushing.

## How saving works

The workspace and published page documents live in Supabase Postgres. New photos are resized in the browser and uploaded individually to Supabase Storage, with up to three uploads at a time. Saves contain photo URLs, so editing text does not re-upload photos.

Deleting a person or replacing a published page removes its photos when no draft or published page still references them. Removing a photo from a draft keeps it if a published page still uses it. Use **Clean unused photos** to remove older unreferenced uploads. Finish uploads and save changes in all open Studio tabs before running cleanup. Cleanup permanently deletes unreferenced app-managed photos from the configured bucket.

The creator is publicly accessible in this version. Anyone who can reach it can read and edit the workspace. Published pages and public bucket images are accessible to anyone with their URLs. Avoid storing private content on a public deployment.

## Local development

```powershell
npm ci
npm run dev
```

The Vite development server uses local files and data URLs. For a production-mode test, run `npm run build` and `npm start`. Set the Supabase environment variables in your shell first to use the cloud database. Without them, local production mode uses `.data/`.

Run `node server/smoke-test.mjs` after building for the local file-storage smoke test.
