const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const test = require("node:test");
const { createCanvas, loadImage } = require("@napi-rs/canvas");
const { site, edition } = require("../assets/koans.js");
const JA = require("../assets/ja.js");
const drawPostcard = require("../assets/postcard.js");

const english = edition();
const japanese = edition(JA);

test("English postcards and link previews seal the koan number and keep the full verse over the print", () => {
  const art = createCanvas(1, 1);
  const flower = createCanvas(1, 1);
  for (const height of [1800, 630]) {
    const paper = createCanvas(1200, height);
    const ctx = paper.getContext("2d");
    const inset = height === 630 ? 18 : 43;
    for (const [key, page] of english.pages) {
      let print;
      const rows = [];
      const seals = [];
      ctx.drawImage = (image, x, y, w, h) => {
        if (image === art) print = { x, y, w, h };
      };
      ctx.roundRect = (x, y, w, h) => seals.push({ x, y, w, h });
      ctx.strokeText = () => {};
      ctx.fillText = (line, x, y) => {
        const half = ctx.measureText(line).width / 2;
        assert.ok(x - half > inset && x + half < paper.width - inset, key + " " + line);
        assert.ok(y > inset && y < height - inset, key + " " + line);
        rows.push({ line, left: x - half, right: x + half, y });
      };
      drawPostcard(paper, art, flower, page.label, page.text, "en", page.art);
      assert.equal(rows.pop().line, "claudflore.com");
      const folio = rows.splice(0, page.n ? 3 : 1).sort((a, b) => a.left - b.left);
      assert.equal(folio.map(part => part.line).join(" "), page.label.toUpperCase(), key);
      assert.equal(seals.length, page.n ? 1 : 0, key);
      if (page.n) {
        const [{ x, y, w, h }] = seals;
        const [prefix, number, total] = folio;
        assert.ok(inset < y && y + h < rows[0].y, key);
        assert.ok(prefix.right < x && x + w < total.left, key);
        assert.ok(x < number.left && number.right < x + w && y < number.y && number.y < y + h, key);
      }
      assert.equal(rows.map(row => row.line).join(" "), page.text.replace(/\s+/g, " "), key);
      assert.ok(rows.some(row => row.left < print.x + print.w && row.right > print.x &&
        row.y > print.y && row.y < print.y + print.h), key);
    }
  }
});

test("every English page has a Japanese counterpart with the same illustration", () => {
  assert.deepEqual([...english.pages.keys()], [...japanese.pages.keys()]);
  for (const [key, page] of english.pages) {
    const translated = japanese.pages.get(key);
    assert.equal(translated.art, page.art);
    assert.match(translated.text, /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u);
    assert.match(japanese.descriptions[page.art], /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u);
  }
});

test("the Japanese reader can distinguish the current case from the collection total", () => {
  const count = [...japanese.pages.values()].filter(page => page.n).length;
  assert.equal(JA.caseNumber(23), "第二十三則");
  assert.equal(JA.caseNumber(count, "全"), "全四十二則");
});

test("Japanese cards and previews use a solid vertical seal only for numbered cases", () => {
  const blank = createCanvas(1, 1);
  for (const height of [1800, 630]) {
    const paper = createCanvas(1200, height);
    const ctx = paper.getContext("2d");
    ctx.strokeText = () => {};
    for (const [key, page] of japanese.pages) {
      const label = page.n ? JA.caseNumber(page.n) : page.label;
      const glyphs = [];
      ctx.fillText = (glyph, x, y) => glyphs.push({ glyph, x, y, color: ctx.fillStyle });
      drawPostcard(paper, blank, blank, label, page.text, "ja", page.art);
      const seal = glyphs.slice([...page.text.replaceAll("\n", "")].length, -1);
      assert.equal(seal.map(g => g.glyph).join(""), label.replace(" / ", "・"), key);
      for (const [i, g] of seal.entries()) {
        assert.equal(g.x, seal[0].x, key);
        assert.ok(!i || g.y > seal[i - 1].y, key);
        assert.equal(g.color, page.n ? "#faf8f2" : "#bc4126", key);
      }
      // With lettering omitted, sample the ink or paper underneath it.
      const { x, y } = seal[0];
      const pixel = ctx.getImageData(x, y, 1, 1).data;
      assert.deepEqual([...pixel], page.n ? [198, 58, 29, 255] : [250, 248, 242, 255], key);
    }
  }
});

test("narrow columns in the Japanese index and ribbon preview preserve the full verse", () => {
  for (const { n, text } of japanese.pages.values()) {
    if (!n) continue;
    assert.doesNotMatch(text, /[|~]/);
    for (const paragraph of text.split("\n\n")) {
      assert.equal(JA.indexColumns(paragraph).join(""), paragraph);
      assert.equal(JA.columns(paragraph).join(""), paragraph);
    }
  }
  const [opening, reply] = JA.verses.letter.split("\n\n");
  assert.deepEqual(JA.indexColumns(opening), ["二つの母音が", "席を入れ替えた。"]);
  assert.deepEqual(JA.columns(opening), [opening]);
  assert.deepEqual(JA.indexColumns(reply), ["あなたはここに", "降り立った。"]);
  assert.deepEqual(JA.columns(reply), [reply]);
});

test("Japanese cards and previews set Claude upright in a single column", () => {
  const blank = createCanvas(1, 1);
  for (const height of [1800, 630]) {
    const paper = createCanvas(1200, height);
    const ctx = paper.getContext("2d");
    const letters = [];
    // Check placement without tying the test to a particular font rasterizer.
    ctx.fillText = (glyph, x, y) => {
      if (/^[A-Za-z]+$/.test(glyph)) letters.push({ glyph, x, y });
    };
    drawPostcard(paper, blank, blank, JA.caseNumber(42), JA.verses.whale, "ja", "whale");
    assert.deepEqual(letters.map(letter => letter.glyph), [..."Claude"]);
    for (const [i, letter] of letters.entries()) {
      assert.equal(letter.x, letters[0].x);
      assert.ok(letter.y > (i ? letters[i - 1].y : 0) && letter.y < height);
    }
  }
});

test("Japanese portrait verses start above the print and end within it", () => {
  const paper = createCanvas(1200, 1800);
  const ctx = paper.getContext("2d");
  const art = createCanvas(1, 1);
  const flower = createCanvas(1, 1);
  for (const [key, page] of japanese.pages) {
    let top, bottom;
    const baselines = [];
    ctx.drawImage = (image, x, y, width, height) => {
      if (image === art) [top, bottom] = [y, y + height];
    };
    ctx.fillText = (glyph, x, y) => {
      if (glyph !== "claudflore.com") baselines.push(y);
    };
    const label = page.n ? JA.caseNumber(page.n) : page.label;
    drawPostcard(paper, art, flower, label, page.text, "ja", page.art);
    const last = Math.max(...baselines);
    assert.ok(baselines[0] < top && top < last && last < bottom, key);
  }
});

test("every wide Japanese preview places the verse over the illustration", () => {
  const paper = createCanvas(1200, 630);
  const ctx = paper.getContext("2d");
  const art = createCanvas(1, 1);
  const flower = createCanvas(1, 1);
  for (const [key, page] of japanese.pages) {
    let print;
    const glyphs = [];
    ctx.drawImage = (image, x, y, width, height) => {
      if (image === art) print = { x, y, width, height };
    };
    ctx.fillText = (glyph, x, y) => glyphs.push({ glyph, x, y });
    const label = page.n ? JA.caseNumber(page.n) : page.label;
    drawPostcard(paper, art, flower, label, page.text, "ja", page.art);
    // Only count the verse, excluding the seal and signature drawn after it.
    const text = page.text.replaceAll("\n", "");
    const verse = glyphs.slice(0, [...text].length);
    assert.equal(verse.map(g => g.glyph).join(""), text, key);
    assert.ok(verse.some(({ x, y }) => x > print.x && x < print.x + print.width &&
      y > print.y && y < print.y + print.height), key);
    assert.ok(glyphs.every(({ x, y }) => x > 18 && x < 1182 && y > 18 && y < 612), key);
  }
});

for (const { lang, pages } of [english, japanese]) {
  test(lang + " previews are complete without running the reader", async () => {
    const prefix = lang === "ja" ? "/ja" : "";
    for (const [key, page] of pages) {
      const path = prefix + "/koan/" + key + "/";
      const image = prefix + "/previews/" + key + ".jpg";
      const html = readFileSync("dist" + path + "index.html", "utf8");
      const description = page.text.replace(/\s+/g, " ").replaceAll("&", "&amp;").replaceAll('"', "&quot;");
      for (const tag of [
        `<html lang="${lang}">`,
        `rel="canonical" href="${site + path}"`,
        `property="og:url" content="${site + path}"`,
        `property="og:description" content="${description}"`,
        `property="og:image" content="${site + image}"`,
        `name="twitter:image" content="${site + image}"`
      ]) assert.ok(html.includes(tag), path + " is missing " + tag);
      const card = await loadImage("dist" + image);
      assert.deepEqual([card.width, card.height], [1200, 630], image);
    }
  });
}
