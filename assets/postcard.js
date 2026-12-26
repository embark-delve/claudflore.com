// Compose a 4 × 6 portrait locally. The preview, clipboard, download, and
// system share sheet all use the same PNG.
async function makePostcard(image, label, text, lang) {
  const flower = document.querySelector("h1 img");
  await Promise.all([
    image.decode(), flower.decode(),
    document.fonts.load("405 88px Newsreader"),
    document.fonts.load("italic 385 88px Newsreader"),
    lang === "ja" && document.fonts.load("400 60px Mincho", text)
  ]);

  const paper = document.createElement("canvas");
  paper.width = 1200;
  paper.height = 1800;
  drawPostcard(paper, image, flower, label, text, lang);
  // Encode on demand instead of waiting for an idle period between animations.
  // This data URL is local to the page and never sent over the network.
  const png = paper.toDataURL("image/png");
  return (await fetch(png)).blob();
}

// The build uses a wide canvas so social sites can show the entire print.
function drawPostcard(paper, image, flower, label, text, lang) {
  const ctx = paper.getContext("2d");
  const wide = paper.width > paper.height;
  const jp = lang === "ja";
  const inset = wide ? 18 : 43;
  ctx.fillStyle = "#faf8f2";
  ctx.fillRect(0, 0, paper.width, paper.height);
  ctx.strokeStyle = "#cfc6b4";
  ctx.lineWidth = 2;
  ctx.strokeRect(inset, inset, paper.width - 2 * inset, paper.height - 2 * inset);

  // A flower postmark with three cancellation lines.
  ctx.save();
  if (wide) {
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
  if (wide) ctx.drawImage(image, 326, 42, 548, 274);
  else ctx.drawImage(image, 85, 330, 1030, 515);
  ctx.restore();

  ctx.textAlign = "center";
  ctx.save();
  ctx.translate(600, wide ? 353 : 961);
  if (wide) ctx.scale(.7, .7);
  ctx.fillStyle = "#bc4126";
  ctx.font = jp ? "400 30px Mincho" : wide ? "500 30px PrintRoman" : "500 30px ui-monospace, Menlo, monospace";
  ctx.letterSpacing = "4px";
  const folio = jp ? label : label.toUpperCase();
  const halfWidth = ctx.measureText(folio).width / 2;
  ctx.fillText(folio, 0, 0);
  for (const dir of [-1, 1]) {
    ctx.fillStyle = "#cfc6b4";
    ctx.fillRect(dir * (halfWidth + 40), -12, dir * 94, 2);
  }
  ctx.restore();

  // Honor intentional breaks and balance each wrapped line by finding
  // the narrowest column that fits the same number of lines.
  const segmenter = jp && typeof Intl.Segmenter === "function" && new Intl.Segmenter("ja", { granularity: "word" });
  function wrap(line) {
    // Keep closing punctuation and particles on the previous word.
    const words = jp ? [] : line.split(" ");
    if (jp) {
      const parts = segmenter ? Array.from(segmenter.segment(line), part => part.segment) : Array.from(line);
      for (const part of parts) {
        if (words.length && (/^[。、！？）」はをにがとものへでや ]$/.test(part) || /[「（ ]$/.test(words.at(-1)))) {
          words[words.length - 1] += part;
        } else words.push(part);
      }
    }
    const widths = words.map(word => ctx.measureText(word).width);
    const space = jp ? 0 : ctx.measureText(" ").width;
    function fit(width) {
      const rows = [];
      let used = 0;
      words.forEach((word, i) => {
        if (!i || used + space + widths[i] > width) {
          rows.push(word);
          used = widths[i];
        } else {
          rows[rows.length - 1] += (jp ? "" : " ") + word;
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
  const maxSize = jp ? (wide ? 46 : 64) : (wide ? 58 : 88);
  const maxHeight = wide ? 172 : 390;
  for (let size = maxSize; size >= (wide ? 28 : 40); size -= 2) {
    ctx.letterSpacing = jp ? "0px" : -size * .034 + "px";
    leading = size * (jp ? 1.43 : 1.22);
    lines = [];
    text.split("\n\n").forEach((paragraph, i) => {
      const family = wide ? (i ? "PrintItalic" : "PrintRoman") : "Newsreader, Georgia, serif";
      const font = jp ? "400 " + size + "px Mincho" : (i ? "italic 385 " : "405 ") + size + "px " + family;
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
  ctx.letterSpacing = wide ? "-1px" : "-2px";
  ctx.font = wide ? "500 30px PrintRoman" : "500 54px Newsreader, Georgia, serif";
  ctx.fillText("claudflore.com", 600, wide ? 580 : 1620);
}

if (typeof module !== "undefined") module.exports = drawPostcard;
