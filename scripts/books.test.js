const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const test = require("node:test");
const { runInNewContext } = require("node:vm");
const { createCanvas, loadImage } = require("@napi-rs/canvas");
const { edition } = require("../assets/koans.js");

const editions = ["bilingual", "en", "ja"];
const books = JSON.parse(readFileSync("dist/books/editions.json", "utf8"));

function anchor(html, id) {
  return html.match(/<a\s[^>]*>/g)?.find(tag => tag.includes(`id="${id}"`)) || "";
}

test("each reader page links to the localized book and includes the bookmark shortcuts", () => {
  const paths = ["", ...Array.from(edition().pages.keys(), key => "koan/" + key + "/")];
  for (const prefix of ["", "ja/"]) {
    const target = prefix ? "/books/?lang=ja" : "/books/";
    for (const path of paths) {
      const file = "dist/" + prefix + path + "index.html";
      const html = readFileSync(file, "utf8");
      const link = anchor(html, "book");
      assert.ok(link.includes(`href="${target}"`), file);
      assert.match(html, /<div id="bookmarkPreview" role="tooltip" hidden\b/, file);
      for (const id of ["browseRibbon", "indexRibbon", "bookRibbon"]) {
        const ribbon = html.match(new RegExp(`<button\\s[^>]*id="${id}"[^>]*>`))?.[0] || "";
        assert.match(ribbon, /\shidden\b/, file);
        assert.equal(ribbon.includes('aria-describedby="bookmarkPreview"'), id !== "indexRibbon", file);
      }
    }
  }
});

test("the footer recognizes the same bookmark pages as the book without loading its page map", () => {
  let saved;
  const localStorage = { getItem: key => key === "claudflore-bookmark" ? JSON.stringify(saved) : null };
  const read = runInNewContext(readFileSync("dist/assets/koans.js", "utf8") + "\nreadBookmark", { localStorage });
  for (const edition of editions) {
    const { pages } = books[edition];
    for (const page of [0, 1, pages, pages + 1]) {
      saved = { edition, page };
      assert.deepEqual(read(), read(books));
      assert.equal(!!read(), page === 1 || page === pages);
    }
  }
});

test("the main index marks only the koan on the saved book page in every edition", () => {
  const koan = runInNewContext(readFileSync("dist/assets/koans.js", "utf8") + "\nbookmarkedKoan");
  assert.equal(koan(null), null);
  for (const edition of editions) {
    const { pages, first, index } = books[edition];
    for (let page = 1; page <= pages; page++) {
      const entry = index.find(cell => first + cell.n - 1 === page);
      assert.equal(koan({ edition, page }), entry?.n ?? null, edition + " page " + page);
    }
  }
});

test("the reader seal saves a bilingual page, keeps the edition on moves and clears on a second tap", () => {
  const { toggleKoanBookmark, bookmarkedKoan } = runInNewContext(
    readFileSync("dist/assets/koans.js", "utf8") + "\n({ toggleKoanBookmark, bookmarkedKoan })"
  );
  const first = toggleKoanBookmark(1, null);
  assert.equal(first.edition, "bilingual");
  assert.equal(first.page, books.bilingual.first);
  for (const edition of editions) {
    let mark = { edition, page: 1 };
    for (const { n } of books[edition].index) {
      mark = toggleKoanBookmark(n, mark);
      assert.equal(mark.edition, edition);
      assert.equal(mark.page, books[edition].first + n - 1);
      assert.equal(bookmarkedKoan(mark), n);
      assert.equal(toggleKoanBookmark(n, mark), null);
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

async function pointerReader(hash = "#bilingual/11", localStorage) {
  const nodes = new Map();
  function element() {
    return {
      style: {}, classList: { remove() {}, toggle() {} }, contains: () => false, focus() {}, removeAttribute() {},
      addEventListener(name, fn) { this["on" + name] = fn; },
      append() {}, replaceChildren() {}, setAttribute() {}, getAttribute() {}, setPointerCapture() {},
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 })
    };
  }
  function get(id) {
    if (!nodes.has(id)) nodes.set(id, element());
    return nodes.get(id);
  }
  const location = { hash };
  const desktop = { ...element(), matches: true };
  const changes = [];
  const releases = [];
  const turn = {
    paint() {}, stop() {},
    settle(sheet, start, end = 1, velocity = 0) { releases.push({ start, end, velocity }); }
  };
  const code = ["assets/koans.js", "assets/ja.js", "books/books.js"]
    .map(file => readFileSync("dist/" + file, "utf8")).join("\n");
  runInNewContext(code, {
    localStorage, setTimeout() {}, clearTimeout() {},
    document: { ...element(), body: element(), documentElement: { lang: "en" },
      getElementById: get, createElement: element, querySelector: get, querySelectorAll: () => [] },
    window: { ...element(), createPageTurn: () => turn }, location, URLSearchParams, performance,
    history: { replaceState(_, title, hash) { changes.push(hash); location.hash = hash; } },
    fetch: async () => ({ ok: true, json: async () => books }),
    matchMedia: () => desktop,
    Image: class { complete = true; naturalWidth = 960; async decode() {} }
  });
  const ready = () => new Promise(resolve => setImmediate(resolve));
  await ready();
  const volume = get("volume");
  const point = (clientX, clientY, timeStamp = 0, type = "pointermove") =>
    ({ clientX, clientY, pointerId: 1, button: 0, isPrimary: true, type, timeStamp, target: volume });
  return { volume, point, ready, changes, releases, desktop, get };
}

test("the ribbon keeps one exact leaf and edition while browsing, and explicit links take precedence", async () => {
  const data = new Map();
  const storage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key)
  };
  const book = await pointerReader("#ja/16", storage);
  book.get("ribbon").onclick();
  book.get("next").onclick();
  await book.ready();
  assert.deepEqual(book.changes, ["#ja/17"]);
  assert.deepEqual((await pointerReader("", storage)).changes, ["#ja/16"]);
  const link = await pointerReader("#en/33", storage);
  assert.equal(link.get("page").src, "pages/en/33.webp");
  link.get("ribbon").onclick();
  assert.equal(link.get("bookmarkCard").hidden, false);
  assert.equal(link.get("bookmarkName").textContent, "Koan 12");
  link.get("bookmarkGo").onclick();
  await link.ready();
  assert.deepEqual(link.changes, ["#ja/16"]);
  book.get("ribbon").onclick();
  book.get("bookmarkMove").onclick();
  const moved = await pointerReader("", storage);
  assert.deepEqual(moved.changes, ["#ja/17"]);
  moved.get("ribbon").onclick();
  assert.deepEqual((await pointerReader("", storage)).changes, ["#bilingual/1"]);
});

test("invalid or unavailable storage leaves the book readable and the ribbon usable for this visit", async () => {
  for (const value of ["{", '{"edition":"en","page":49}', '{"edition":"constructor","page":7}']) {
    const reader = await pointerReader("", { getItem: () => value });
    assert.deepEqual(reader.changes, ["#bilingual/1"]);
  }
  const { get, ready, changes } = await pointerReader("", undefined);
  get("ribbon").onclick();
  assert.match(get("bookmarkNote").textContent, /this visit/);
  get("next").onclick();
  await ready();
  get("ribbon").onclick();
  get("bookmarkGo").onclick();
  await ready();
  assert.deepEqual(changes, ["#bilingual/1", "#bilingual/2", "#bilingual/1"]);
});

test("a desktop spread keeps the selected page when switching to a single page", async () => {
  for (const lang of editions) {
    const { desktop, get, ready, changes } = await pointerReader("#" + lang + "/12");
    assert.equal(get("page").src, "pages/" + lang + "/11.webp");
    assert.equal(get("facing").hidden, false);
    assert.equal(get("facing").src, "pages/" + lang + "/12.webp");
    desktop.matches = false;
    desktop.onchange();
    await ready();
    assert.equal(get("page").src, "pages/" + lang + "/12.webp");
    assert.equal(get("facing").hidden, true);
    assert.deepEqual(changes, []);
    get("next").onclick();
    await ready();
    assert.deepEqual(changes, ["#" + lang + "/13"]);
  }
});

test("a diagonal pull across the spine turns exactly once, even with a trailing click", async () => {
  const { volume, point, ready, changes } = await pointerReader();
  const click = { ...point(300, 80), detail: 0, target: { closest: () => null },
    preventDefault() {}, stopPropagation() {} };
  volume.onpointerdown(point(720, 550));
  volume.onpointermove(point(560, 530));
  volume.onpointermove(point(300, 80));
  volume.onpointerup(point(300, 80, 100, "pointerup"));
  await ready();
  volume.onclick(click);
  assert.deepEqual(changes, ["#bilingual/13"]);
  // The very next intentional click on the same spot can turn back.
  volume.onpointerdown(click);
  volume.onpointerup(click);
  volume.onclick({ ...click, detail: 1 });
  await ready();
  assert.deepEqual(changes, ["#bilingual/13", "#bilingual/11"]);
});

test("a fifth of one leaf is enough to finish, even if the pointer is lost or resets", async () => {
  for (const event of ["pointerup", "lostpointercapture", "pointercancel", "pointermove"]) {
    const { volume, point, ready, changes, releases } = await pointerReader();
    volume.onpointerdown(point(760, 450));
    volume.onpointermove(point(680, 450, 200));
    volume["on" + event]({ ...point(760, 450, 400, event), pointerType: "mouse", buttons: 0 });
    volume.onpointerup(point(760, 450, 410, "pointerup"));
    await ready();
    assert.deepEqual(changes, ["#bilingual/13"], event);
    assert.equal(releases.length, 1);
    assert.equal(releases[0].start, .1);
    assert.equal(releases[0].end, 1);
  }
});

test("a quick flick carries momentum while a deliberate pullback cancels", async () => {
  const { volume, point, ready, changes, releases } = await pointerReader();
  volume.onpointerdown(point(760, 450));
  volume.onpointermove(point(660, 450, 100));
  volume.onpointermove(point(748, 450, 230));
  volume.onpointerup(point(748, 450, 240, "pointerup"));
  await ready();
  assert.deepEqual(changes, []);
  assert.equal(releases[0].end, 0);
  volume.onpointerdown(point(760, 450, 500));
  volume.onpointermove(point(732, 450, 520));
  volume.onpointerup(point(732, 450, 522, "pointerup"));
  await ready();
  assert.deepEqual(changes, ["#bilingual/13"]);
  assert.equal(releases[1].end, 1);
  assert.ok(releases[1].velocity > 0);
});

test("a tiny drag eases home even if released quickly", async () => {
  const { volume, point, ready, changes, releases } = await pointerReader();
  volume.onpointerdown(point(760, 450));
  volume.onpointermove(point(736, 450, 12));
  volume.onpointerup(point(736, 450, 14, "pointerup"));
  await ready();
  assert.deepEqual(changes, []);
  assert.equal(releases[0].end, 0);
});

test("a spread turns the printed leaf over without mirroring fine strokes in either binding", async () => {
  const canvas = createCanvas(1280, 1075);
  canvas.parentElement = { clientHeight: 480 };
  canvas.hidden = true;
  const turn = runInNewContext(readFileSync("dist/books/turn.js", "utf8") + "\ncreatePageTurn(canvas)", {
    canvas, devicePixelRatio: 2, document: { addEventListener() {} }, matchMedia: () => ({ addEventListener() {} })
  });
  // A fine rule on a different part of each page makes reversed strips visible.
  const pages = await Promise.all([102, 202, 302, 402].map(x => {
    const face = createCanvas(640, 960);
    const ctx = face.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 640, 960);
    ctx.fillStyle = "black";
    ctx.fillRect(x - 1, 0, 3, 960);
    return loadImage(face.toBuffer("image/png"));
  }));
  const ctx = canvas.getContext("2d");
  for (const rtl of [false, true]) {
    const sheet = { pair: true, before: pages.slice(0, 2), after: pages.slice(2), dir: 1, tilt: 1, rtl };
    for (const progress of [0, 1]) {
      turn.paint(sheet, progress);
      for (const side of [0, 1]) {
        const page = progress * 2 + side;
        const x = (rtl ? 1 - side : side) * 640 + 102 + page * 100;
        assert.ok(ctx.getImageData(x, 500, 1, 1).data[0] < 64, "page " + page + ", rtl " + rtl);
      }
    }
  }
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
