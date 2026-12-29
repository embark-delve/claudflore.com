const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const test = require("node:test");
const { runInNewContext } = require("node:vm");
const { createCanvas } = require("@napi-rs/canvas");
const { edition } = require("../assets/koans.js");

const editions = ["bilingual", "en", "ja"];
const books = JSON.parse(readFileSync("dist/books/editions.json", "utf8"));

function anchor(html, id) {
  return html.match(/<a\s[^>]*>/g)?.find(tag => tag.includes(`id="${id}"`)) || "";
}

test("the home pages and every deep link lead to the book in the reader's language", () => {
  const paths = ["", ...Array.from(edition().pages.keys(), key => "koan/" + key + "/")];
  for (const prefix of ["", "ja/"]) {
    const target = prefix ? "/books/?lang=ja" : "/books/";
    for (const path of paths) {
      const file = "dist/" + prefix + path + "index.html";
      const link = anchor(readFileSync(file, "utf8"), "book");
      assert.ok(link.includes(`href="${target}"`), file);
    }
  }
});

test("the book offers three editions with the bilingual PDF selected by default", () => {
  const html = readFileSync("dist/books/index.html", "utf8");
  const buttons = html.match(/<button\s[^>]*>/g);
  for (const lang of editions) {
    const button = buttons.find(tag => tag.includes(`data-edition="${lang}"`));
    assert.ok(button?.includes(`aria-pressed="${lang === "bilingual"}"`), lang);
  }
  const link = anchor(html, "download");
  assert.match(link, /\sdownload(?:\s|=|>)/);
  assert.match(link, /href="files\/claudflore-bilingual\.pdf"/);
});

test("the reader turns pages by default and respects changes to reduced motion", () => {
  const html = readFileSync("dist/books/index.html", "utf8");
  assert.match(html, /<canvas id="turn" aria-hidden="true" hidden>/);
  assert.match(html, /src="turn\.js"[\s\S]*src="books\.js"/);
  const canvas = createCanvas(240, 403);
  canvas.parentElement = { clientWidth: 120 };
  canvas.hidden = true;
  let nextFrame, onMotionChange;
  const motion = {
    matches: false,
    addEventListener(event, callback) { if (event === "change") onMotionChange = callback; }
  };
  const turn = runInNewContext(readFileSync("dist/books/turn.js", "utf8") + "\ncreatePageTurn(canvas)", {
    canvas, document: { addEventListener() {} }, performance: { now: () => 0 },
    matchMedia: () => motion,
    requestAnimationFrame(callback) { nextFrame = callback; return 1; },
    cancelAnimationFrame() { nextFrame = null; }
  });
  const sheet = { from: createCanvas(120, 180), to: createCanvas(120, 180), dir: 1, tilt: 1 };
  turn.settle(sheet);
  nextFrame(200);
  assert.equal(canvas.hidden, false);
  nextFrame(1000);
  assert.equal(canvas.hidden, true);
  turn.settle({ ...sheet, dir: -1 });
  assert.equal(canvas.hidden, false);
  motion.matches = true;
  onMotionChange();
  assert.equal(canvas.hidden, true);
  turn.paint(sheet, .5);
  turn.settle(sheet);
  assert.equal(canvas.hidden, true);
  assert.equal(nextFrame, null);
});

for (const lang of editions) {
  const book = books[lang];

  test(lang + " download and preview contain all 48 pages", () => {
    const pdf = readFileSync(`dist/books/files/claudflore-${lang}.pdf`, "latin1");
    assert.equal(pdf.length, book.bytes);
    assert.match(pdf, /^%PDF-/);
    assert.match(pdf, /%%EOF\s*$/);
    // ReportLab emits each page dictionary outside the compressed content streams.
    assert.equal(pdf.match(/\/Type\s*\/Page\b/g)?.length, 48);
    assert.equal(book.pages, 48);
    for (let n = 1; n <= book.pages; n++) {
      const file = `dist/books/pages/${lang}/${n}.webp`;
      const image = readFileSync(file);
      assert.equal(image.toString("ascii", 0, 4), "RIFF", file);
      assert.equal(image.readUInt32LE(4) + 8, image.length, file);
      assert.match(image.toString("ascii", 8, 16), /^WEBPVP8[ LX]$/, file);
    }
  });

  test(lang + " has an index entry and a return seal for every koan", () => {
    assert.equal(book.first, 5);
    for (const group of ["index", "seals"]) {
      const cells = [...book[group]].sort((a, b) => a.n - b.n);
      assert.equal(cells.length, 42);
      for (const [i, { n, page, x, y, w, h }] of cells.entries()) {
        assert.equal(n, i + 1);
        assert.equal(page, group === "index" ? (n <= 21 ? 3 : 4) : book.first + i);
        assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= 1 && y + h <= 1,
          group + " hit area for " + n);
      }
    }
  });
}
