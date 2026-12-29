const { cpSync, mkdirSync, readFileSync, writeFileSync } = require("node:fs");
const { createCanvas, GlobalFonts, loadImage } = require("@napi-rs/canvas");
const { site, opening, edition, koanPath } = require("../assets/koans.js");
const JA = require("../assets/ja.js");
const drawPostcard = require("../assets/postcard.js");

const width = 1200;
const height = 630;
const template = readFileSync("index.html", "utf8");
const placeholder = /<!-- preview:start -->[\s\S]*?<!-- preview:end -->/;
if (!placeholder.test(template)) throw new Error("Missing preview placeholder in index.html");

function escape(value) {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

// Crawlers receive the complete metadata in their first HTTP response.
function html(preview, lang, key) {
  const address = locale => site + (key ? koanPath(key, locale) : locale === "ja" ? "/ja/" : "/");
  const field = (attribute, name, key) =>
    `<meta ${attribute}="${name}" content="${escape(preview[key])}" data-preview="${key}">`;
  const tags = [
    '<base href="/">',
    `<title>${escape(preview.title)}</title>`,
    `<link rel="canonical" href="${escape(preview.url)}">`,
    `<link rel="alternate" hreflang="en" href="${address("en")}">`,
    `<link rel="alternate" hreflang="ja" href="${address("ja")}">`,
    field("name", "description", "description"),
    '<meta property="og:site_name" content="claudflore">',
    '<meta property="og:type" content="website">',
    `<meta property="og:locale" content="${lang === "ja" ? "ja_JP" : "en_US"}">`,
    field("property", "og:url", "url"),
    field("property", "og:title", "title"),
    field("property", "og:description", "description"),
    field("property", "og:image", "image"),
    '<meta property="og:image:type" content="image/jpeg">',
    `<meta property="og:image:width" content="${width}">`,
    `<meta property="og:image:height" content="${height}">`,
    field("property", "og:image:alt", "alt"),
    '<meta name="twitter:card" content="summary_large_image">',
    field("name", "twitter:title", "title"),
    field("name", "twitter:description", "description"),
    field("name", "twitter:image", "image"),
    field("name", "twitter:image:alt", "alt")
  ];
  return template.replace('<html lang="en">', `<html lang="${lang}">`)
    .replace('href="/books/"', lang === "ja" ? 'href="/books/?lang=ja"' : 'href="/books/"')
    .replace(placeholder, () => tags.join("\n  "));
}

async function buildEdition({ lang, pages, previewFor }, flower) {
  const prefix = lang === "ja" ? "/ja" : "";
  mkdirSync("dist" + prefix + "/previews", { recursive: true });

  const home = previewFor(String(opening));
  home.title = lang === "ja" ? "claudflore · インターネット公案" : "claudflore · Internet koans";
  home.url = site + prefix + "/";
  writeFileSync("dist" + prefix + "/index.html", html(home, lang));

  for (const [key, { text, art, label, n }] of pages) {
    const preview = previewFor(key);
    const image = await loadImage("assets/" + art + ".webp");
    const paper = createCanvas(width, height);
    const folio = lang === "ja" && n ? JA.caseNumber(n) : label;
    drawPostcard(paper, image, flower, folio, text, lang, art);
    writeFileSync("dist" + new URL(preview.image).pathname, await paper.encode("jpeg", 92));
    const folder = "dist" + koanPath(key, lang);
    mkdirSync(folder, { recursive: true });
    writeFileSync(folder + "index.html", html(preview, lang, key));
  }
  console.log("Generated " + pages.size + " koan pages and postcard previews (" + lang + ").");
}

async function build() {
  for (const [file, family] of [
    ["newsreader", "PrintRoman"], ["newsreader-italic", "PrintItalic"],
    ["shippori-mincho", "Mincho"], ["claudflore-vertical", "CardVertical"]
  ]) {
    if (!GlobalFonts.registerFromPath("assets/" + file + ".woff2", family)) {
      throw new Error("Could not load " + file);
    }
  }
  const flower = await loadImage("assets/flower.svg");
  cpSync("assets", "dist/assets", { recursive: true });
  cpSync("books", "dist/books", { recursive: true });
  await buildEdition(edition(), flower);
  await buildEdition(edition(JA), flower);
}

build().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
