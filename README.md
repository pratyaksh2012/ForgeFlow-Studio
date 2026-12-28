# FORGEFLOW — Browser-Based Software Development Studio

## Publish directly on GitHub Pages (zero build / zero Actions needed)

Option A — **Using this repository's pre-built `docs/` folder:**
1. Push this repository to GitHub.
2. Open **Settings → Pages → Build and deployment**.
3. Under **Source**, choose **Deploy from a branch**.
4. Select branch **`main`** and folder **`/docs`**, then click **Save**.

Option B — **Upload directly to a repo root (no config at all):**
1. Inside FORGEFLOW, click **ZIP → GitHub-Ready Site (.zip)** in the top bar.
2. Unzip it and upload all files (`index.html`, `.nojekyll`, `assets/`, `src/`) directly to your GitHub repo root.
3. Open **Settings → Pages**, pick **`main`** / **`/ (root)`**, and click **Save**.

## Run locally
```bash
npm install
npm run dev
```

## Rebuild the pre-built `docs/` folder after editing source code
```bash
npm run build:pages
```
