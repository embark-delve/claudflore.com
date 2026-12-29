// A single leaf lifts from the outer edge. Turning back retraces the same
// bend with the previous page on top. Measurements are in page widths.
function createPageTurn(canvas) {
  const ctx = canvas.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const height = 1.5, margin = height * .06;
  let frame = 0, moving, position;

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    moving = null;
    canvas.hidden = true;
  }

  function gradient(from, to, stops) {
    const wash = ctx.createLinearGradient(from, 0, to, 0);
    for (const [at, color] of stops) wash.addColorStop(at, color);
    ctx.fillStyle = wash;
    ctx.fillRect(Math.min(from, to), -2, Math.abs(to - from), 4);
  }

  function edge(angle, bend) {
    return Math.cos(angle) * (bend ? Math.sin(bend) / bend : 1);
  }

  // The projected edge of a curling sheet travels slowly near the covers
  // and quickly over the spine. Invert that projection so it tracks a finger.
  function angleAt(progress, flex) {
    if (progress <= 0 || progress >= 1) return progress * Math.PI;
    const target = 1 - 2 * progress;
    let lo = 0, hi = Math.PI;
    for (let i = 0; i < 13; i++) {
      const angle = (lo + hi) / 2;
      if (edge(angle, flex * Math.sin(angle)) > target) lo = angle;
      else hi = angle;
    }
    return (lo + hi) / 2;
  }

  function paintSpread(sheet, progress) {
    // Always model the same physical leaf. Going back retraces its path.
    const forward = sheet.dir > 0;
    const [left, front] = forward ? sheet.before : sheet.after;
    const [back, right] = forward ? sheet.after : sheet.before;
    const flex = left && right ? 1.06 : .08;
    const angle = angleAt(forward ? progress : 1 - progress, flex);
    const lift = Math.sin(angle), reach = Math.cos(angle);
    const bend = lift * flex;
    const width = canvas.width / 2, yScale = canvas.height / (height + 2 * margin);
    const sign = sheet.rtl ? -1 : 1;
    ctx.setTransform(width * sign, 0, 0, yScale, width, margin * yScale);
    ctx.clearRect(-1, -margin, 2, height + 2 * margin);
    // Follow the spine as the closed book moves to or from the center.
    const spine = !left ? -(1 + reach) / 4 : !right ? (1 - reach) / 4 : 0;
    ctx.translate(spine, 0);
    function stationary(image, x) {
      if (!image) return;
      ctx.save();
      ctx.translate(x + (sheet.rtl ? 1 : 0), 0);
      ctx.scale(sign, 1);
      ctx.drawImage(image, 0, 0, 1, height);
      ctx.restore();
    }
    stationary(left, -1);
    stationary(right, 0);
    ctx.save();
    ctx.beginPath();
    ctx.rect(left ? -1 : 0, 0, left && right ? 2 : 1, height);
    ctx.clip();
    gradient(-.105, .105, [
      [0, "#69442200"], [.35, "#69442216"], [.5, "#422a125e"], [.65, "#69442216"], [1, "#69442200"]
    ]);
    ctx.globalAlpha = Math.min(1, lift * 4);
    const shadow = .07 + .26 * lift;
    const tip = edge(angle, bend);
    gradient(tip - shadow, tip + shadow, [
      [0, "#4c351400"], [.44, "#442b0d2c"], [.64, "#4c35141b"], [1, "#4c351400"]
    ]);
    ctx.restore();

    // Project an arc of constant length onto the open book. Each strip
    // shows the front or the reverse according to which way it faces.
    const base = angle - bend;
    const slices = left && right ? 64 : 32;
    let x = 0, z = 0;
    for (let i = 0; i < slices; i++) {
      const a = base + 2 * bend * (i + .5) / slices;
      const dx = Math.cos(a) / slices, dz = Math.sin(a) / slices;
      const rise = Math.max(0, z + dz / 2);
      const skew = sheet.tilt * .145 * rise ** 1.4;
      const texture = dx > 0 ? front : back;
      const strip = (dx < 0) !== sheet.rtl ? slices - 1 - i : i;
      const sw = texture.naturalWidth / slices;
      // Overlap subpixel edges, sampling the extra paper on both sides.
      const bleed = 1.3 / width + .1 * Math.abs(dz);
      const extra = sw * Math.min(.5, bleed / (2 * Math.abs(dx)));
      ctx.save();
      ctx.transform(Math.abs(dx) + bleed, 0, -skew, height + .15 * rise,
        x + Math.min(dx, 0) + (skew - bleed) / 2, -.075 * rise);
      // The binding reverses the order of the strips, never their artwork.
      if (sheet.rtl) ctx.transform(-1, 0, 0, 1, 1, 0);
      ctx.drawImage(texture, strip * sw - extra, 0, sw + 2 * extra, texture.naturalHeight, 0, 0, 1, 1);
      ctx.fillStyle = "#5b3d1c";
      ctx.globalAlpha = .24 * (1 - Math.abs(Math.cos(a))) + .09 * (1 - i / slices) ** 20;
      ctx.fillRect(0, 0, 1, 1);
      ctx.restore();
      x += dx;
      z += dz;
    }
  }

  function paint(sheet, progress) {
    if (!ctx || reduced.matches) return;
    if (canvas.hidden) {
      const book = canvas.parentElement;
      // Only the moving spread needs to repaint two pages on every frame.
      // Limit that canvas to 1440px across. The resting images stay full size.
      const width = sheet.pair
        ? Math.min(720, Math.round(book.clientHeight * devicePixelRatio / height))
        : Math.min(960, book.clientWidth * 2);
      const total = sheet.pair ? width * 2 : width;
      const rows = Math.round(width * (height + 2 * margin));
      if (canvas.width !== total || canvas.height !== rows) {
        canvas.width = total;
        canvas.height = rows;
      }
      canvas.classList?.toggle("cover", !!sheet.pair && (sheet.before.includes(null) || sheet.after.includes(null)));
      canvas.hidden = false;
    }
    if (sheet.pair) return paintSpread(sheet, progress);
    const forward = sheet.dir > 0;
    const leaf = forward ? sheet.from : sheet.to;
    const under = forward ? sheet.to : sheet.from;
    const t = forward ? progress : 1 - progress;

    // The free corner leads. The fold straightens as it reaches the binding.
    const tilt = sheet.tilt * .23 * (1 - t) ** 1.55;
    const angle = Math.atan(tilt);
    const rim = (1 - t) * (1 + Math.abs(tilt) * height / 2);
    const radius = Math.min(.19, .7 * rim, .7 * t);
    const pixel = 1 / canvas.width;
    const yScale = canvas.height / (height + 2 * margin);
    ctx.setTransform(canvas.width, 0, 0, yScale, 0, yScale * margin);
    ctx.clearRect(0, -margin, 1, height + 2 * margin + pixel);
    ctx.drawImage(under, 0, 0, 1, height);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 1, height);
    ctx.clip();
    ctx.translate(rim, height / 2);
    ctx.rotate(angle);
    const intensity = Math.min(1, 10 * t, 6 * (1 - t));
    ctx.globalAlpha = intensity;
    gradient(-pixel, radius * 1.05 + .025, [
      [0, "#44291052"], [.15, "#53371832"], [.55, "#67421b0f"], [1, "#67421b00"]
    ]);
    ctx.restore();

    // In fold coordinates x = 0 is the crest. A flat section meets a
    // cylindrical arc, whose foreshortening is strongest at the crest.
    ctx.translate(rim, height / 2);
    ctx.rotate(angle);
    function section(source, target, scale, width, back = false) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(target - pixel, -2, width + pixel, 4);
      ctx.clip();
      const offset = target - source * scale;
      ctx.transform(scale, 0, 0, 1, offset, 0);
      ctx.rotate(-angle);
      ctx.translate(-rim, -height / 2);
      if (back) {
        // The free edge casts its own soft shadow on the facing paper.
        ctx.shadowColor = "#44331945";
        ctx.shadowBlur = canvas.width * .022;
        ctx.shadowOffsetX = -canvas.width * .008;
        ctx.fillStyle = "#f6f1e6";
        ctx.fillRect(0, 0, 1, height);
        ctx.shadowColor = "transparent";
        ctx.globalAlpha = .072;
      }
      ctx.drawImage(leaf, 0, 0, 1, height);
      if (back) {
        ctx.globalAlpha = 1;
        ctx.strokeStyle = "#806b4f49";
        ctx.lineWidth = pixel * 1.5;
        ctx.strokeRect(0, 0, 1, height);
        // Clip the reflected highlight to the raised paper, even where
        // its corner reaches beyond the edges of the book.
        ctx.beginPath();
        ctx.rect(0, 0, 1, height);
        ctx.clip();
        ctx.translate(rim, height / 2);
        ctx.rotate(angle);
        ctx.transform(1 / scale, 0, 0, 1, -offset / scale, 0);
        ctx.globalAlpha = intensity;
        gradient(0, -(radius + .024), [
          [0, "#64432170"], [.07, "#876c4c32"], [.23, "#fffffd61"],
          [.45, "#fffff927"], [.82, "#79542509"], [1, "#79542500"]
        ]);
      }
      ctx.restore();
    }

    section(-2, -2, 1, 2 - radius);
    if (radius > pixel) {
      const step = Math.PI / 24;
      for (let i = 0; i < 12; i++) {
        const start = i * step;
        const width = radius * (Math.sin(start + step) - Math.sin(start));
        section(radius * (start - 1), radius * (Math.sin(start) - 1), width / (radius * step), width);
      }
    }
    const tangent = radius * (Math.PI / 2 - 1);
    const slope = .38 + .34 * t;
    section(tangent + 2 / slope, -2, -slope, 2, true);
  }

  function settle(sheet, start = 0, end = 1, velocity = 0) {
    // When a reader immediately goes back, reverse the bend in place.
    if (moving && moving.from === sheet.to && moving.to === sheet.from) {
      start = 1 - position;
      sheet.tilt = moving.tilt;
    }
    const distance = end - start;
    if (!ctx || reduced.matches || document.hidden || Math.abs(distance) < .005) return stop();
    // Keep a held page on screen while its momentum takes over.
    if (moving) stop();
    moving = sheet;
    const duration = end ? (sheet.pair ? 610 : 515) * distance ** .72 : 260;
    // A cubic with the measured release speed and a stationary landing.
    // Limit its starting slope so even a fast flick cannot overshoot.
    const slope = Math.max(0, Math.min(2.5, velocity * duration / distance));
    const begin = performance.now();
    function tick(now) {
      const t = Math.max(0, (now - begin) / duration);
      if (t >= 1) return stop();
      const ease = t * t * (3 - 2 * t) + slope * t * (1 - t) ** 2;
      position = start + distance * ease;
      paint(sheet, position);
      frame = requestAnimationFrame(tick);
    }
    tick(begin);
  }

  reduced.addEventListener("change", stop);
  document.addEventListener("visibilitychange", stop);
  return { paint, settle, stop };
}
