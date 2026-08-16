This project is a tiny static page of koans deployed on Vercel.

## What is already wired
- Vercel uses `vercel.json` at the root:
  - `index.html` is served using `@vercel/static`
  - all routes are routed to `/index.html`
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
2. `git commit -m "..."
3. `git push`
4. Confirm push landed: `git log -1 --oneline --decorate`
5. Confirm GitHub status: `gh api repos/embark-delve/claudflore.com/commits/HEAD/status --jq '.state'`
6. Optional sanity check: open the Vercel target URL from that status entry and verify the koan count updates.
