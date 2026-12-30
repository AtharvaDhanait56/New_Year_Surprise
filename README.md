# Midnight Studio

A local editor for personalized New Year surprises. Each person has their own messages, theme, dated photos, captions, and viewing URL.

## Run the editor

```powershell
npm install
npm run dev
```

Open the URL printed by Vite. Use **Add person** in the sidebar to create a surprise. Select a person to edit their content. Changes save automatically to `.local/workspace.json`.

Use the trash button beside any name in the people list to delete that person after confirmation. Their local published page is removed too. When updating a hosted site, remove the corresponding `people/<id>.json` file from the host as well.

## Publish and share

1. Select a person and customize their surprise.
2. Click **Publish this person**. Their published file is written to `public/people/<id>.json`.
3. Run `npm run build` and upload the contents of `dist/` to your static host.
4. Use **Copy link** to get the person’s viewing path. Replace the local origin with your hosted site’s address when sharing.

Publish each person you want to share. To update an existing page, publish again, rebuild, and upload the new build to the same host. The viewing URL stays the same. Links copied from the local editor work only locally until you replace the origin with the hosted address.

Published pages are view-only and contain publicly readable content. The links are not private access controls. Keep drafts in `.local/` and share only the static build.

## Memories

Choose **Add dated photos**, select a date, and pick multiple images. Photos are grouped by date. Choose shared or individual captions for each group. The viewing experience plays full-window slides with date headings and cinematic effects, then settles each group into an overlapping collage before advancing. The album uses a horizontal date selector to feature one group at a time.

## Activities

Each surprise includes editable reveal cards, a personal quiz, and a New Year wish ritual. Configure them under **Surprise activities**. Remove all cards or quiz questions to hide those activities, and uncheck the wish ritual to hide it. Wishes written during viewing stay in that viewing session.

Activities appear together in one scrollable chapter by default. Each can be set to always show, never show, or show by chance in the editor. Chance is rolled independently when the experience opens and on replay.

Photos are resized to a maximum of 1400 pixels and saved as JPEG data. Keep original photos separately. Reduced-motion devices show collages directly.

## Preview a production build

```powershell
npm run build
npm run preview
```

The editor runs through `npm run dev`. The production build contains the viewing experience only.
