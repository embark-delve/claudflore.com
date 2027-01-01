# claudflore

Claudflore is an independent art project featuring 42 illustrated internet koans. Open `index.html` directly or serve it with its `assets/` directory to read offline. Build the site to include individual pages and link previews.

## Trademarks

Claude is a trademark of Anthropic, PBC. Cloudflare is a trademark of Cloudflare, Inc. Neither company is affiliated with, sponsors, or endorses this art project.

## Reading

- **Again** shuffles. Use the arrows to step through the collection or **Index** to jump to an entry.
- On desktop and on phones in portrait mode, the verse overlaps the illustration in both languages. In English, the drawing sits between the opening and the italic reply. In Japanese, the columns descend into the open space in the drawing. Very short desktop windows keep the compact side-by-side layout.
- **日本語** in the footer opens the same koan in Japanese. The Japanese reader, postcards and link previews use vertical type (縦書き). Read each column from top to bottom, starting on the right. A solid red seal marks the current koan (第二十三則 for koan 23). The reader shows the total (全四十二則) beneath it. **English** switches back.
- **Index** (**目次**) always opens at Koan 01. Tap a number to bookmark a koan without opening it. Tap the drawing or verse to read it. Follow each row from left to right in English or right to left in Japanese. Swipe up or down anywhere on a card to scroll. The heading and close button stay in view.
- The **red seal** in the reader and the numbers in the index control the same bookmark. Tap the same number again to remove it, or tap another number to move it. The solid seal marks the current koan. A tiny ribbon marks your saved place on the seal, in the index and on the **Book** icon.
- On iPhone and other touchscreens, **hold the red ribbon** on **Index** or **Book** for about half a second to preview your saved koan. The preview stays open for three seconds after you lift your finger. Tap the preview to dismiss it, or give either ribbon a quick tap to jump straight to the koan.
- On desktop, hover over either ribbon or use **Tab** to focus it. Press **Escape** to dismiss the preview. The miniature shows the full verse and illustration in the current language, with vertical type in Japanese. Text-only mode shows just the verse and seal.
- The **Index** ribbon replaces the top-right square. Tap the label or any other square to open the index. The ribbon beside the index title also takes you to your bookmark.
- **Aa** switches between illustrated and text-only reading. The browser remembers this choice and the light or dark theme.
- **Autoplay** shuffles every 22 seconds. It pauses while a dialog is open or the tab is hidden.
- Tap the **Book** (**公案集**) label or the rest of its icon to open [the illustrated book](https://www.claudflore.com/books/) at your saved page. The book starts at the bilingual cover on your first visit. Switch to English or Japanese without losing your place. **Download PDF** saves the selected edition.
- **Share** opens an illustrated 1200 × 1800 PNG postcard. Share or copy the image where supported, save it, or copy the public link. Hidden koans without a permalink offer **Copy text**. The browser's Print command still makes a 4 × 6 inch art card.
- Postcards are rendered in your browser. For local image sharing, use a local web server because browsers can block image export when opening a file directly.
- Selected illustrations respond to a tap or click with a short animation. Keyboard readers can focus those prints and press Enter or Space. Reduced motion and stillness mode keep all prints still.

## The book

Each 48-page, 4 × 6 inch edition includes all 42 illustrated koans. Tap a drawing in the index to open its verse, or tap a red seal to return. The flower below each verse in the PDF opens its page on the website.

On desktop the book opens into two-page spreads. The Japanese edition reads from right to left. On iPhone the reader shows one page at a time in both portrait and landscape. Resizing the window keeps your place.

Tap the red ribbon or press **B** to bookmark your page. A white flower appears on the ribbon, and a smaller ribbon marks the koan in the index. Tap the flower to remove the bookmark. From another page, tap the ribbon to return to your place, move the bookmark, or remove it.

Your browser remembers one bookmark across all three editions. The reader’s red seal starts a new bookmark in the bilingual edition and keeps the saved edition when you move it. Hover over **Book** to see the saved page number. If you bookmark a page without a koan, such as the cover, only **Book** shows a ribbon in the main reader. Tapping anywhere on that icon, including the ribbon, reopens the saved page. A direct link opens its own page and leaves the bookmark in place. If browser storage is unavailable, the ribbon works for the current visit.

Tap either side of the book, use the arrow keys, or drag a corner to turn a page. Flick the page or pull it about a fifth of the way across and let go to finish the turn. Pull it back to the starting edge to cancel. The reader skips the animation when reduced motion is enabled, when switching editions and when jumping through the index.

The site serves the files in `books/` directly. The interactive preview loads individual WebP pages, so the PDFs are only requested when someone downloads a book. When opening the site from local files, the book link offers all three downloads.

To publish revised editions, install Poppler (for `pdftoppm`) and the Python packages `reportlab`, `Pillow`, `fonttools` and `brotli`. Run `python3 scripts/books.py` from the repository root, then `npm test`. Review the regenerated PDFs, page previews and index positions together before committing `books/`. Regular site builds only require Node.

## Link previews

**Share → Copy link** gives each koan a public address such as `/koan/31/`. Its HTML includes Open Graph and Twitter Card metadata pointing to a 1200 × 630 JPEG with the illustration and verse. Older links such as `/#31` still open the same koan in the reader. Use the new address for a koan-specific preview.

To try the full site locally, run these commands from the repository root.

```sh
npm ci
npm run build
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [koan 31](http://127.0.0.1:8000/koan/31/), its [Japanese edition](http://127.0.0.1:8000/ja/koan/31/) and its [preview image](http://127.0.0.1:8000/previews/31.jpg). Copied links and preview metadata always use the public domain. Run `npm test` to rebuild and check both editions. The generated `dist/` directory stays out of Git.

## Editing

Append entries to `KOANS` in `assets/koans.js` so existing numbered links keep working. Use a blank line between the opening and the italic reply. Give each entry a unique `art` name and a description in `illustrations`. Both the reader and the preview build use this file and the postcard layout in `assets/postcard.js`.

English postcards and link previews overlap the verse and illustration. Adjust each drawing in `englishPositions` in `assets/postcard.js`. All measurements are in pixels on a 1200-pixel-wide canvas.

- For portrait postcards, the first two values set the horizontal center of the opening and how far it extends into the top of the drawing. The next two do the same for the italic reply at the bottom. The English reader scales these values to the illustration width and normally uses 90% of the overlap. Desktop adjustments for individual drawings live in `assets/reader.css`.
- For wide previews, the final three values set the horizontal center of the verse, the illustration width and the horizontal center of the flower postmark. A verse center of 600 places the lines between two subjects, as in the wind chimes.

Add Japanese verses and descriptions under the same art name in `assets/ja.js`. Wrap the text in `verse(...)` and use `|` to start a new column in the reader, index, postcards and previews. Use `~` for extra column breaks in the narrow index and ribbon previews. Both marks are stripped from the verse, copied text and link metadata.

Japanese postcards, 4 × 6 prints and wide link previews place the verse over the illustration and keep the current number in the seal. Adjust each illustration in `assets/ja.js`.

- For portrait cards, `postcardPositions` gives the horizontal shift from center and how far the verse extends into the artwork. Both are fractions of the image width.
- For wide previews, `previewPositions` gives the horizontal center of the verse and seal, the illustration width and the horizontal center of the flower postmark, all in pixels. Set the first value to 600 to center the verse between two subjects. The Japanese desktop reader scales the first two values to the available space. Adjust individual drawings in `assets/reader.css`.

The reader uses a local subset of [Shippori Mincho Regular](https://github.com/google/fonts/tree/main/ofl/shipporimincho) under the [SIL Open Font License](assets/shippori-mincho-OFL.txt). When adding kanji, refresh the subset from the original TTF with FontTools and Brotli installed.

```sh
cat index.html assets/*.js assets/*.css scripts/*.js > /tmp/claudflore-chars.txt
pyftsubset ShipporiMincho-Regular.ttf --output-file=assets/shippori-mincho.woff2 \
  --flavor=woff2 --text-file=/tmp/claudflore-chars.txt \
  --unicodes='20-7E,A0-FF,2000-206F,2190-21FF,3000-30FF,31F0-31FF,FF01-FF9F' \
  '--name-IDs=*' '--name-languages=*'
python3 scripts/vertical-font.py assets/shippori-mincho.woff2 assets/claudflore-vertical.woff2
```

`vertical-font.py` extracts Shippori Mincho’s vertical forms for Canvas. Both font files are bundled under the same license, so ordinary builds only need Node.js.

Each name has a 1100 × 550 WebP in `assets/` and a 160 × 80 WebP with the same filename in `assets/thumbs/`. Add a scene in `assets/motion.js` only when motion suits the print. Animation coordinates use a 1000 × 500 canvas over the print.

The 42 illustrations were generated with OpenAI's built-in image generator. The locally hosted Newsreader fonts are distributed under the [SIL Open Font License](assets/newsreader-OFL.txt). The [GitHub mark](assets/github-mark.svg) comes from [Octicons](https://github.com/primer/octicons) under the MIT license.

## What is already wired
- Vercel uses `vercel.json` to run `npm run build` and serve `dist/`. Unmatched routes fall back to `/index.html`.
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
