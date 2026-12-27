// Compose a 4 × 6 portrait locally. The preview, clipboard, download, and
// system share sheet all use the same PNG.
async function makePostcard(image, label, text, lang, art) {
  const flower = document.querySelector("h1 img");
  await Promise.all([
    image.decode(), flower.decode(),
    document.fonts.load("405 88px Newsreader"),
    document.fonts.load("italic 385 88px Newsreader"),
    lang === "ja" && document.fonts.load("400 60px Mincho", text),
    lang === "ja" && document.fonts.load("400 60px CardVertical", "。「ー")
  ]);

  const paper = document.createElement("canvas");
  paper.width = 1200;
  paper.height = 1800;
  drawPostcard(paper, image, flower, label, text, lang, art);
  // Encode on demand instead of waiting for an idle period between animations.
  // This data URL is local to the page and never sent over the network.
  const png = paper.toDataURL("image/png");
  return (await fetch(png)).blob();
}

// The build uses a wide canvas so social sites can show the entire print.
function drawPostcard(paper, image, flower, label, text, lang, art) {
  const ctx = paper.getContext("2d");
  const wide = paper.width > paper.height;
  const jp = lang === "ja";
  const ja = jp && (typeof module === "undefined" ? JA : require("./ja.js"));
  const portrait = jp && !wide && { ...ja.postcardPlacement(art, text), width: 1080, top: 990 };
  const inset = wide ? 18 : 43;
  ctx.fillStyle = "#faf8f2";
  ctx.fillRect(0, 0, paper.width, paper.height);
  ctx.strokeStyle = "#cfc6b4";
  ctx.lineWidth = 2;
  ctx.strokeRect(inset, inset, paper.width - 2 * inset, paper.height - 2 * inset);

  // A flower postmark with three cancellation lines.
  ctx.save();
  if (jp) {
    const scale = wide ? .56 : .85;
    // Keep the postmark in the open corner opposite the verse.
    ctx.translate(wide ? 595 : portrait.shift > 0 ? 374 : 990, wide ? 102 : 180);
    ctx.scale(scale, scale);
  } else if (wide) {
    ctx.translate(1076, 108);
    ctx.scale(.62, .62);
  } else {
    ctx.translate(982, 208);
  }
  ctx.rotate(-.18);
  ctx.strokeStyle = "#dc5436";
  ctx.lineWidth = 3;
  for (const r of [82, 72]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, 2 * Math.PI);
    ctx.stroke();
  }
  ctx.drawImage(flower, -53, -53, 106, 106);
  for (const y of [-20, 0, 20]) {
    ctx.beginPath();
    ctx.moveTo(-302, y);
    ctx.bezierCurveTo(-232, y - 40, -168, y + 40, -96, y);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.filter = "contrast(1.035) saturate(.86)";
  if (jp && wide) ctx.drawImage(image, 56, 153, 646, 323);
  else if (portrait) ctx.drawImage(image, (paper.width - portrait.width) / 2, portrait.top,
    portrait.width, portrait.width / 2);
  else if (wide) ctx.drawImage(image, 326, 42, 548, 274);
  else ctx.drawImage(image, 85, 330, 1030, 515);
  ctx.restore();

  ctx.textAlign = "center";
  if (jp) drawJapaneseVerse(ctx, ja, portrait, label, text);
  else drawEnglishVerse(ctx, wide, label, text);

  ctx.fillStyle = "#26251f";
  ctx.letterSpacing = wide ? "-1px" : "-2px";
  ctx.font = wide ? "500 30px PrintRoman" : "500 54px Newsreader, Georgia, serif";
  const x = jp && wide ? 379 : 600;
  const y = jp ? (wide ? 546 : 1660) : (wide ? 580 : 1620);
  ctx.fillText("claudflore.com", x, y);
  if (jp) {
    const offset = ctx.measureText("claudflore.com").width / 2 + (wide ? 24 : 36);
    ctx.fillStyle = "#cfc6b4";
    for (const dir of [-1, 1]) {
      ctx.fillRect(x + dir * offset, y - (wide ? 10 : 17), dir * (wide ? 68 : 90), 2);
    }
  }
}

function drawEnglishVerse(ctx, wide, label, text) {
  ctx.save();
  ctx.translate(600, wide ? 353 : 961);
  if (wide) ctx.scale(.7, .7);
  ctx.fillStyle = "#bc4126";
  ctx.font = wide ? "500 30px PrintRoman" : "500 30px ui-monospace, Menlo, monospace";
  ctx.letterSpacing = "4px";
  const folio = label.toUpperCase();
  const halfWidth = ctx.measureText(folio).width / 2;
  ctx.fillText(folio, 0, 0);
  for (const dir of [-1, 1]) {
    ctx.fillStyle = "#cfc6b4";
    ctx.fillRect(dir * (halfWidth + 40), -12, dir * 94, 2);
  }
  ctx.restore();

  // Honor intentional breaks and balance each wrapped line by finding
  // the narrowest column that fits the same number of lines.
  function wrap(line) {
    const words = line.split(" ");
    const widths = words.map(word => ctx.measureText(word).width);
    const space = ctx.measureText(" ").width;
    function fit(width) {
      const rows = [];
      let used = 0;
      words.forEach((word, i) => {
        if (!i || used + space + widths[i] > width) {
          rows.push(word);
          used = widths[i];
        } else {
          rows[rows.length - 1] += " " + word;
          used += space + widths[i];
        }
      });
      return rows;
    }
    let low = Math.max(...widths);
    let high = 976;
    const rows = fit(high);
    if (rows.length === 1) return rows;
    while (high - low > 1) {
      const mid = (high + low) / 2;
      if (fit(mid).length > rows.length) low = mid;
      else high = mid;
    }
    return fit(high);
  }

  const originalLines = text.split(/\n+/).length;
  let lines, height, leading;
  const maxSize = wide ? 58 : 88;
  const maxHeight = wide ? 172 : 390;
  for (let size = maxSize; size >= (wide ? 28 : 40); size -= 2) {
    ctx.letterSpacing = -size * .034 + "px";
    leading = size * 1.22;
    lines = [];
    text.split("\n\n").forEach((paragraph, i) => {
      const family = wide ? (i ? "PrintItalic" : "PrintRoman") : "Newsreader, Georgia, serif";
      const font = (i ? "italic 385 " : "405 ") + size + "px " + family;
      ctx.font = font;
      for (const line of paragraph.split("\n").flatMap(wrap)) {
        lines.push({ line, font });
      }
    });
    height = leading * lines.length;
    if (height <= maxHeight && (lines.length === originalLines || size <= maxSize - 10)) break;
  }
  ctx.fillStyle = "#26251f";
  let y = (wide ? 460 : 1210) - height / 2 + leading * .78;
  for (const { line, font } of lines) {
    ctx.font = font;
    ctx.fillText(line, 600, y, 980);
    y += leading;
  }
}

// Like text-orientation: upright, reserve one cell per character, including
// Latin letters. CardVertical supplies the vertical kana and punctuation.
function verticalColumn(text, tracking) {
  const cells = [...text];
  return { cells, step: 1 + tracking, length: cells.length + (cells.length - 1) * tracking };
}

function paintColumn(ctx, column, size, x, top) {
  ctx.font = "400 " + size + "px CardVertical, Mincho";
  // Shippori Mincho's vertical origin is 880 units above the baseline
  // in a 1000-unit em. Keep punctuation in its designed corner.
  column.cells.forEach((glyph, i) => {
    ctx.fillText(glyph, x, top + (i * column.step + .88) * size);
  });
}

function drawJapaneseVerse(ctx, ja, portrait, label, text) {
  const wide = !portrait;
  ctx.save();
  const columns = [];
  let extent = 0;
  let offset = 0;
  text.split("\n\n").forEach((paragraph, i) => {
    if (i) offset += .4;
    const indent = i ? 1.4 : 0;
    for (const line of ja.columns(paragraph).flatMap(part => part.split("\n"))) {
      const column = verticalColumn(line, .075);
      columns.push({ column, offset, indent });
      extent = Math.max(extent, column.length + indent);
      offset += 1.84;
    }
  });

  const seal = verticalColumn(label.replace(" / ", "・"), .18);
  const sealSize = wide ? 21 : 34;
  const sealWidth = sealSize * 1.8;
  const sealHeight = sealSize * (seal.length + 1.36);
  // Fit the poem and seal as one block. For the portrait, anchor the
  // longest column in the picture and leave room above for the postmark.
  const bottom = portrait && portrait.top + portrait.width * portrait.depth;
  const width = wide ? 408 : 968;
  const height = wide ? 488 : bottom - 292;
  const gap = 1.15;
  const span = columns.at(-1).offset + 1 + gap;
  const size = Math.min(wide ? 46 : 82, height / extent, (width - sealWidth) / span);
  const half = (span * size + sealWidth) / 2;
  const room = width / 2 - half;
  const right = wide ? 920 + half
    : 600 + half + Math.max(-room, Math.min(room, portrait.shift * portrait.width));
  const blockHeight = Math.max(extent * size, sealHeight);
  const top = wide ? 315 - blockHeight / 2 : bottom - blockHeight;
  const first = right - sealWidth - (gap + .5) * size;
  ctx.save();
  if (portrait) {
    ctx.shadowColor = "#faf8f2";
    ctx.shadowBlur = size * .18;
  }
  for (const { column, offset, indent } of columns) {
    ctx.fillStyle = indent ? "#48473f" : "#26251f";
    paintColumn(ctx, column, size, first - offset * size, top + indent * size);
  }
  ctx.restore();

  ctx.strokeStyle = ctx.fillStyle = "#bc4126";
  ctx.lineWidth = wide ? 1.6 : 2.4;
  ctx.beginPath();
  ctx.roundRect(right - sealWidth, top, sealWidth, sealHeight, sealSize * .22);
  ctx.stroke();
  paintColumn(ctx, seal, sealSize, right - sealWidth / 2, top + sealSize * .68);
  ctx.restore();
}

if (typeof module !== "undefined") module.exports = drawPostcard;
