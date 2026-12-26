// Compose a 4 × 6 portrait locally. The preview, clipboard, download, and
// system share sheet all use the same PNG.
async function makePostcard(image, label, text) {
  const flower = document.querySelector("h1 img");
  await Promise.all([
    image.decode(), flower.decode(),
    document.fonts.load("405 88px Newsreader"),
    document.fonts.load("italic 385 88px Newsreader")
  ]);

  const paper = document.createElement("canvas");
  paper.width = 1200;
  paper.height = 1800;
  const ctx = paper.getContext("2d");
  ctx.fillStyle = "#faf8f2";
  ctx.fillRect(0, 0, 1200, 1800);
  ctx.strokeStyle = "#cfc6b4";
  ctx.lineWidth = 2;
  ctx.strokeRect(43, 43, 1114, 1714);

  // A flower postmark with three cancellation lines.
  ctx.save();
  ctx.translate(982, 208);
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
  ctx.drawImage(image, 85, 330, 1030, 515);
  ctx.restore();

  ctx.textAlign = "center";
  ctx.fillStyle = "#bc4126";
  ctx.font = "500 30px ui-monospace, Menlo, monospace";
  ctx.letterSpacing = "4px";
  const folio = label.toUpperCase();
  const halfWidth = ctx.measureText(folio).width / 2;
  ctx.fillText(folio, 600, 961);
  for (const dir of [-1, 1]) {
    ctx.fillStyle = "#cfc6b4";
    ctx.fillRect(600 + dir * (halfWidth + 40), 949, dir * 94, 2);
  }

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
  for (let size = 88; size >= 40; size -= 2) {
    ctx.letterSpacing = -size * .034 + "px";
    leading = size * 1.22;
    lines = [];
    text.split("\n\n").forEach((paragraph, i) => {
      const font = (i ? "italic 385 " : "405 ") + size + "px Newsreader, Georgia, serif";
      ctx.font = font;
      for (const line of paragraph.split("\n").flatMap(wrap)) {
        lines.push({ line, font });
      }
    });
    height = leading * lines.length;
    if (height <= 390 && (lines.length === originalLines || size <= 78)) break;
  }
  ctx.fillStyle = "#26251f";
  let y = 1210 - height / 2 + leading * .78;
  for (const { line, font } of lines) {
    ctx.font = font;
    ctx.fillText(line, 600, y, 980);
    y += leading;
  }
  ctx.letterSpacing = "-2px";
  ctx.font = "500 54px Newsreader, Georgia, serif";
  ctx.fillText("claudflore.com", 600, 1620);
  // Encode on demand instead of waiting for an idle period between animations.
  // This data URL is local to the page and never sent over the network.
  const png = paper.toDataURL("image/png");
  return (await fetch(png)).blob();
}
