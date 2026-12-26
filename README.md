# claudflore

An illustrated collection of internet koans. Open `index.html` directly or serve it with its `assets/` directory. No build step or external requests are needed.

## Reading

- **Again** shuffles. Use the arrows to step through the collection or **Index** to jump to an entry.
- **Aa** switches between illustrated and text-only reading. The browser remembers this choice and the light or dark theme.
- **Autoplay** shuffles every 22 seconds. It pauses while the index is open or the tab is hidden.
- **Copy link** shares the current koan. The browser's Print command makes a 4 × 6 inch art card.
- Tap or click an illustration to play a short animation. Keyboard readers can focus it and press Enter or Space. Reduced motion and stillness mode keep the print still.

## Editing

Append entries to `KOANS` in `assets/reader.js` so existing numbered links keep working. Use a blank line between the opening and the italic reply. Give each entry a unique `art` name and a description in `illustrations`.

Each name has a 1100 × 550 WebP in `assets/`, a 160 × 80 WebP with the same filename in `assets/thumbs/`, and a scene in `assets/motion.js`. Animation coordinates use a 1000 × 500 canvas over the print.

The 35 illustrations were generated with OpenAI's built-in image generator. The locally hosted Newsreader fonts are distributed under the [SIL Open Font License](assets/newsreader-OFL.txt).

## What is already wired
- Vercel uses `vercel.json` at the root:
  - `index.html`, `assets/*` and `assets/thumbs/*.webp` are served using `@vercel/static`
  - unmatched routes fall back to `/index.html`
- Vercel deployment is typically driven from the Vercel app integration + GitHub push hook.
- In practice, this means push-to-main triggers a production build/deploy in Vercel without needing custom GitHub Actions.

## Release flow
Current branch is `main`, tracked as `origin/main`.

- Commit changes:
  - `git add <files>`
  - `git commit -m "message"`
- Push:
  - `git push`
## Where deployment docs live
- Vercel-side settings and links are managed in the Vercel dashboard, not in this repository.

## Quick commands
- Local preview: open `index.html` in a browser or serve locally
- `git status` before push to confirm only intended files changed
- `git push` to ship to `origin/main`
- Check Vercel dashboard deployment for latest production URL
- This repo intentionally does not include a deployment workflow.

## 1-minute release checklist
1. `git add <changed files>`
2. `git commit -m "..."`
3. `git push`
4. Confirm push landed: `git log -1 --oneline --decorate`
5. Confirm GitHub status: `gh api repos/embark-delve/claudflore.com/commits/HEAD/status --jq '.state'`
6. Optional sanity check: open the Vercel target URL from that status entry and verify the koan count updates.
