const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const test = require("node:test");
const { loadImage } = require("@napi-rs/canvas");
const { site, edition } = require("../assets/koans.js");
const JA = require("../assets/ja.js");

const english = edition();
const japanese = edition(JA);

test("every English page has a Japanese counterpart with the same illustration", () => {
  assert.deepEqual([...english.pages.keys()], [...japanese.pages.keys()]);
  for (const [key, page] of english.pages) {
    const translated = japanese.pages.get(key);
    assert.equal(translated.art, page.art);
    assert.match(translated.text, /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u);
    assert.match(japanese.descriptions[page.art], /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u);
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
