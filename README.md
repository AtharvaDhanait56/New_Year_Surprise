# Midnight Studio

A personalized New Year surprise creator and viewing experience. The production server serves both the studio at `/` and published surprises at `/view.html?person=ID`.

## Deploy on Render

1. Push this project to your Git repository. Include `server/seed-workspace.json` and `public/people/` if you want the current workspace and published surprises included on first launch. These files contain personal content, so review them before pushing.
2. In Render, create a Blueprint from the repository using `render.yaml`.
3. Render builds with `npm ci && npm run build` and starts with `npm start`.
4. Open the Render service URL to use the creator. Publish a person and copy their link to share it.

The Blueprint uses a Starter web service and a 1 GB persistent disk mounted at `/var/data`. These resources may incur charges. The disk stores the workspace and published pages across restarts and deployments. Use a single service instance with this file-based storage.

For a manually created Web Service, use the same build and start commands, attach a persistent disk at `/var/data`, and set `DATA_DIR=/var/data`. Render supplies `PORT`.

## Creator access

The creator and its editing endpoints are currently accessible to anyone who can reach the service. Anyone with access can modify or delete surprises and read the workspace. Use a deployment with restricted access if the content needs to remain private. Published viewing links are publicly readable and are not private access controls.

## Local development

```powershell
npm ci
npm run dev
```

The Vite development editor saves to `.local/workspace.json` and publishes to `public/people/`. Production uses `DATA_DIR`, or `.data/` locally when unset. The seed workspace and published files are copied only when the production workspace does not yet exist. Later changes in the development workspace do not automatically sync to the deployed disk.

To run the production build locally

```powershell
npm run build
npm start
```

Run `node server/smoke-test.mjs` after building to verify production routes, publishing, persistence across restart, and deletion using a temporary directory.

## Using the studio

Add a person, customize messages and themes, add dated photos, and configure surprise activities. Changes save automatically. Select **Publish this person** to update their viewing page, then use **Copy link**. Publishing again updates the same URL. Deleting a person also removes their published page.

Photos are resized to a maximum of 1400 pixels and saved as JPEG data. Keep original photos separately. Activities set to chance are rolled each time the experience opens or replays. Wishes written during viewing stay in that viewing session.
