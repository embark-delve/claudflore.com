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
  const print = !jp ? englishLayout(ctx, wide, art, text)
    : wide ? ja.previewPlacement(art)
    : { ...ja.postcardPlacement(art, text), width: 1080, left: 60, top: 990 };
  const inset = wide ? 18 : 43;
  ctx.fillStyle = "#faf8f2";
  ctx.fillRect(0, 0, paper.width, paper.height);
  ctx.strokeStyle = "#cfc6b4";
  ctx.lineWidth = 2;
  ctx.strokeRect(inset, inset, paper.width - 2 * inset, paper.height - 2 * inset);

  // A flower postmark with three cancellation lines.
  ctx.save();
  const scale = wide ? .46 : .85;
  const stamp = print.stamp ?? (print.shift > 0 ? 374 : 990);
  ctx.translate(stamp, wide ? 87 : 180);
  ctx.scale(scale, scale);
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
  ctx.drawImage(image, print.left, print.top, print.width, print.width / 2);
  ctx.restore();

  ctx.textAlign = "center";
  if (jp) drawJapaneseVerse(ctx, ja, wide, print, label, text);
  else drawEnglishVerse(ctx, wide, print, label);

  ctx.fillStyle = "#26251f";
  ctx.letterSpacing = wide ? "-1px" : "-2px";
  ctx.font = wide ? "500 30px PrintRoman" : "500 54px Newsreader, Georgia, serif";
  const x = print.left + print.width / 2;
  const y = wide ? 576 : 1660;
  ctx.fillText("claudflore.com", x, y);
  const offset = ctx.measureText("claudflore.com").width / 2 + (wide ? 24 : 36);
  ctx.fillStyle = "#cfc6b4";
  for (const dir of [-1, 1]) {
    ctx.fillRect(x + dir * offset, y - (wide ? 10 : 17), dir * (wide ? 68 : 90), 2);
  }
}

// Portrait rows give the center and overlap of each stanza. The last three
// values place the verse, artwork and postmark on the wide print. All in px.
const englishPositions = {
  thought:    [420,  84, 705, 116, 311, 748, 710],
  maples:     [600, 138, 600, 120, 884, 790, 490],
  reflection: [600,  73, 580, 110, 887, 754, 217],
  bubble:     [465, 103, 725, 123, 320, 798, 1073],
  petals:     [762, 142, 587, 107, 905, 858, 221],
  gate:       [485,  88, 698, 108, 313, 816, 680],
  lighthouse: [796, 194, 600, 133, 880, 929, 220],
  lens:       [438, 144, 600,  70, 318, 820, 1080],
  teahouse:   [600,  72, 600,  80, 888, 732, 486],
  goldfish:   [503, 100, 600,  84, 879, 791, 232],
  bloom:      [555, 110, 454, 112, 295, 780, 780],
  absence:    [682, 126, 562, 106, 898, 832, 215],
  ink:        [578, 127, 603, 105, 894, 785, 420],
  wave:       [694, 126, 700, 103, 886, 859, 523],
  snail:      [687, 146, 455, 104, 303, 816, 1062],
  peony:      [521,  77, 696,  88, 917, 745, 212],
  chimes:     [702, 103, 600,  89, 600, 978, 1095],
  edge:       [692, 109, 700, 115, 886, 805, 531],
  oracle:     [497, 100, 509,  99, 310, 748, 1059],
  delta:      [735, 132, 565,  78, 897, 830, 464],
  tea:        [775, 119, 600,  78, 895, 784, 557],
  torii:      [716, 105, 490,  97, 881, 739, 512],
  infinity:   [539,  99, 600,  80, 891, 777, 505],
  seal:       [586, 106, 600,  88, 296, 744, 1062],
  cache:      [701, 119, 610, 118, 896, 779, 235],
  cloud:      [516,  78, 671, 115, 893, 811, 221],
  tortoise:   [626,  99, 721, 116, 881, 816, 568],
  spring:     [568, 102, 683,  86, 902, 802, 465],
  dew:        [729, 176, 515, 104, 892, 851, 474],
  postbox:    [413, 177, 462, 104, 312, 876, 668],
  letter:     [416, 147, 755, 135, 291, 785, 729],
  pollen:     [464, 109, 655,  97, 889, 788, 381],
  path:       [615, 141, 569, 101, 898, 784, 420],
  dandelion:  [621,  82, 692, 131, 879, 789, 411],
  garden:     [736, 125, 633,  98, 912, 825, 487],
  snow:       [697, 142, 635, 158, 881, 943, 209],
  moon:       [576,  92, 684, 122, 889, 765, 212],
  quill:      [658,  85, 670, 100, 901, 784, 213],
  ferry:      [429, 135, 680, 102, 302, 770, 666],
  cicada:     [504,  97, 545, 115, 297, 790, 992],
  ladybird:   [637,  96, 632, 110, 884, 778, 455],
  whale:      [692, 117, 664, 136, 896, 816, 215]
};

function englishPlacement(art) {
  return englishPositions[art] || [600, 76, 600, 76, 890, 780, 225];
}

function englishLayout(ctx, wide, art, text) {
  const [start, enter, end, rise, center, width, stamp] = englishPlacement(art);
  const middle = wide && center === 600;
  const x = wide ? (middle ? 625 : center) : start;
  const measure = middle ? 321 : Math.min(518, 2 * (Math.min(x, 1200 - x) - 70));
  const paragraphs = text.replace(/\. ([A-Z])/g, ".\n$1").split("\n\n");
  const portraitHeight = 540;
  ctx.save();
  // Balance all the lines of a stanza together. A short last line can often
  // borrow a word from the previous one, keeping phrases together.
  function wrap(line, limit) {
    const words = line.split(" ");
    const best = [];
    best[words.length] = { cost: 0, lines: [] };
    for (let i = words.length - 1; i >= 0; i--) {
      for (let j = i + 1; j <= words.length; j++) {
        const part = words.slice(i, j).join(" ");
        const width = ctx.measureText(part).width;
        if (width > limit && j > i + 1) break;
        let cost = best[j].cost + (1 - width / limit) ** 2;
        if (j < words.length && /\b(a|an|the|of|to|in|and|first|most)$/i.test(part)) cost += .12;
        if (j === i + 1) cost += .1;
        if (!best[i] || cost < best[i].cost) {
          best[i] = { cost, lines: [part, ...best[j].lines] };
        }
      }
    }
    return best[0].lines;
  }

  // Anchor each verse to the ink. On portrait cards the landscape fills the
  // pause before the reply. A single stanza rests above the sky.
  let layout;
  for (let size = middle ? 48 : wide ? 60 : 96; size >= 24; size -= 2) {
    const leading = size * (wide ? 1.14 : 1.2);
    const rows = [];
    let cursor = 0;
    let opening;
    let widest = 0;
    let fits = true;
    ctx.letterSpacing = -size * .032 + "px";
    paragraphs.forEach((paragraph, i) => {
      const family = wide ? (i ? "PrintItalic" : "PrintRoman") : "Newsreader, Georgia, serif";
      const font = (i ? "italic 385 " : "405 ") + size + "px " + family;
      ctx.font = font;
      if (i) cursor += wide || i > 1 ? .43 * size : portraitHeight - enter - rise;
      const axis = wide ? x : i ? end : start;
      const limit = wide ? measure : Math.min(812, 2 * (Math.min(axis, 1200 - axis) - 112));
      for (const line of paragraph.split("\n").flatMap(line => wrap(line, limit))) {
        rows.push({ line, font, reply: i > 0, x: axis, y: cursor + .8 * size });
        const length = ctx.measureText(line).width;
        if (length > limit) fits = false;
        widest = Math.max(widest, length);
        cursor += leading;
      }
      if (!i) opening = cursor;
    });

    if (wide) {
      const y = ((middle ? 580 : 630) - cursor + 94) / 2;
      const left = middle ? (1200 - width) / 2 : center < 600 ? 1154 - width : 46;
      const top = Math.min(548 - width / 2, 324 - width / 4);
      layout = { rows, size, x, y, widest, left, middle, top, width, stamp };
      if (cursor <= (middle ? 385 : 408) && fits) break;
    } else {
      const height = paragraphs.length > 1 ? cursor : cursor + portraitHeight - enter;
      const y = (1800 - height + 180) / 2;
      layout = { rows, size, x, y, left: 60, top: y + opening - enter,
        width: 2 * portraitHeight, stamp: x > 660 ? 374 : 990 };
      if (height <= 1070 && fits) break;
    }
  }
  ctx.restore();
  return layout;
}

function drawEnglishFolio(ctx, wide, { x, y, middle }, label) {
  const baseline = y - (wide ? 47 : 85);
  const axis = baseline - (wide ? 8 : 11);
  const numbered = /^Koan (\d+) \/ (\d+)$/.exec(label);
  ctx.save();
  const family = wide ? "PrintRoman" : "ui-monospace, Menlo, monospace";
  ctx.font = "500 " + (wide ? 21 : 30) + "px " + family;
  ctx.letterSpacing = wide ? "3px" : "4px";
  let halfWidth;
  if (numbered) {
    const [, current, total] = numbered;
    // Match the reader's seal proportions. Center the full label because
    // the preview's serif face gives KOAN and the total different widths.
    const unit = wide ? 24 : 36;
    const w = unit * 2.7;
    const h = unit * 1.83;
    const left = ctx.measureText("KOAN").width;
    const right = ctx.measureText("/ " + total).width;
    const center = x + (left - right) / 2;
    halfWidth = (left + w + right) / 2 + unit * .8;
    ctx.fillStyle = "#706e65";
    ctx.fillText("KOAN", x - halfWidth + left / 2, baseline);
    ctx.fillText("/ " + total, x + halfWidth - right / 2, baseline);

    ctx.fillStyle = "#c63a1d";
    ctx.beginPath();
    ctx.roundRect(center - w / 2, axis - h / 2, w, h, unit / 6);
    ctx.fill();
    ctx.fillStyle = "#faf8f2";
    ctx.font = (wide ? "600 " : "500 ") + unit + "px " + family;
    const ink = ctx.measureText(current);
    ctx.fillText(current, center + (ink.actualBoundingBoxLeft - ink.actualBoundingBoxRight) / 2,
      axis + (ink.actualBoundingBoxAscent - ink.actualBoundingBoxDescent) / 2);
  } else {
    const folio = label.toUpperCase();
    halfWidth = ctx.measureText(folio).width / 2;
    ctx.fillStyle = "#bc4126";
    ctx.fillText(folio, x, baseline);
  }
  if (!middle) {
    ctx.fillStyle = "#cfc6b4";
    for (const dir of [-1, 1]) {
      ctx.fillRect(x + dir * (halfWidth + (wide ? 24 : 40)), axis - 1, dir * (wide ? 60 : 94), 2);
    }
  }
  ctx.restore();
}

function drawEnglishVerse(ctx, wide, print, label) {
  const { x, y, rows, size, left, top, width } = print;
  ctx.save();
  // A wash the color of the paper eases the ink into the lettering.
  function wash(x1, y1, x2, y2) {
    const veil = ctx.createLinearGradient(x1, y1, x2, y2);
    veil.addColorStop(0, "rgba(250,248,242,0)");
    veil.addColorStop(1, "#faf8f2");
    ctx.fillStyle = veil;
    ctx.fillRect(left, top, width, width / 2);
  }
  if (wide && !print.middle) {
    const dir = Math.sign(x - 600);
    const edge = x - dir * print.widest / 2;
    wash(edge - dir * 84, 0, edge + dir * 102, 0);
  } else if (!wide) {
    wash(0, top + 141, 0, top - 60);
    wash(0, top + width / 2 - 134, 0, top + width / 2 + 54);
  }

  drawEnglishFolio(ctx, wide, print, label);

  ctx.letterSpacing = -size * .032 + "px";
  ctx.shadowColor = "#faf8f2";
  ctx.shadowBlur = size * .12;
  ctx.lineJoin = "round";
  ctx.lineWidth = size * .084;
  ctx.strokeStyle = "rgba(250,248,242,.95)";
  for (const row of rows) {
    ctx.fillStyle = row.reply ? "#3e3b34" : "#26251f";
    ctx.font = row.font;
    ctx.strokeText(row.line, row.x, y + row.y);
    ctx.fillText(row.line, row.x, y + row.y);
  }
  ctx.restore();
}

// Like text-orientation: upright, reserve one cell per character, including
// Latin letters. CardVertical supplies the vertical kana and punctuation.
function verticalColumn(text, tracking) {
  const cells = [...text];
  return { cells, step: 1 + tracking, length: cells.length + (cells.length - 1) * tracking };
}

function paintColumn(ctx, column, size, x, top, halo = false) {
  ctx.font = "400 " + size + "px CardVertical, Mincho";
  // Shippori Mincho's vertical origin is 880 units above the baseline
  // in a 1000-unit em. Keep punctuation in its designed corner.
  column.cells.forEach((glyph, i) => {
    const y = top + (i * column.step + .88) * size;
    if (halo) ctx.strokeText(glyph, x, y);
    ctx.fillText(glyph, x, y);
  });
}

function drawJapaneseVerse(ctx, ja, wide, print, label, text) {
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
  const bottom = !wide && print.top + print.width * print.depth;
  const width = wide ? 480 : 968;
  // A verse between two subjects shares its column with the signature.
  const centered = wide && print.side === 0;
  const height = centered ? 454 : wide ? 506 : bottom - 292;
  const gap = wide && print.side < 0 ? .75 : 1.15;
  const span = columns.at(-1).offset + 1 + gap;
  const size = Math.min(wide ? 48 : 82, height / extent, (width - sealWidth) / span);
  const half = (span * size + sealWidth) / 2;
  const room = width / 2 - half;
  const right = wide ? Math.max(88 + 2 * half, Math.min(1112, print.center + half))
    : 600 + half + Math.max(-room, Math.min(room, print.shift * print.width));
  const blockHeight = Math.max(extent * size, sealHeight);
  const top = wide ? (centered ? 290 : 315) - blockHeight / 2 : bottom - blockHeight;
  const first = right - sealWidth - (gap + .5) * size;
  ctx.save();
  if (wide) {
    // Let the outer edge of the drawing fade into the paper under the verse.
    if (!centered) {
      const dir = print.side;
      const edge = dir < 0 ? first : right - 2 * half + size / 2;
      const wash = ctx.createLinearGradient(edge - dir * 2.3 * size, 0, edge + dir * 2.9 * size, 0);
      wash.addColorStop(0, "rgba(250,248,242,0)");
      wash.addColorStop(1, "#faf8f2");
      ctx.fillStyle = wash;
      ctx.fillRect(print.left, print.top, print.width, print.width / 2);
    }
    ctx.lineJoin = "round";
    ctx.lineWidth = size * .14;
    ctx.strokeStyle = "rgba(250,248,242,.94)";
  }
  ctx.shadowColor = "#faf8f2";
  ctx.shadowBlur = size * .18;
  for (const { column, offset, indent } of columns) {
    ctx.fillStyle = indent ? "#48473f" : "#26251f";
    paintColumn(ctx, column, size, first - offset * size, top + indent * size, wide);
  }
  ctx.restore();

  ctx.beginPath();
  ctx.roundRect(right - sealWidth, top, sealWidth, sealHeight, sealSize * .22);
  if (/^第.+則$/.test(label)) {
    ctx.fillStyle = "#c63a1d";
    ctx.fill();
    ctx.fillStyle = "#faf8f2";
  } else {
    // Keep the fine outline on unnumbered paths and hidden verses.
    if (wide) {
      ctx.fillStyle = "#faf8f2";
      ctx.fill();
    }
    ctx.strokeStyle = "#bc4126";
    ctx.lineWidth = wide ? 1.6 : 2.4;
    ctx.stroke();
    ctx.fillStyle = "#bc4126";
  }
  paintColumn(ctx, seal, sealSize, right - sealWidth / 2, top + sealSize * .68);
  ctx.restore();
}

if (typeof module !== "undefined") {
  module.exports = drawPostcard;
  module.exports.englishPlacement = englishPlacement;
}
