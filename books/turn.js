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

  function paint(sheet, progress) {
    if (!ctx || reduced.matches) return;
    if (canvas.hidden) {
      const width = Math.min(960, canvas.parentElement.clientWidth * 2);
      if (canvas.width !== width) {
        canvas.width = width;
        canvas.height = Math.round(width * (height + 2 * margin));
      }
      canvas.hidden = false;
    }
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

  function settle(sheet, start = 0, end = 1) {
    // When a reader immediately goes back, reverse the bend in place.
    if (moving && moving.from === sheet.to && moving.to === sheet.from) {
      start = 1 - position;
      sheet.tilt = moving.tilt;
    }
    stop();
    if (!ctx || reduced.matches || document.hidden || Math.abs(end - start) < .005) return;
    moving = sheet;
    const duration = end ? 515 * (1 - start) ** .72 : 180;
    const begin = performance.now();
    function tick(now) {
      const t = Math.max(0, (now - begin) / duration);
      if (t >= 1) return stop();
      const ease = start ? 1 - (1 - t) ** 2.4 : t * t * (3 - 2 * t);
      position = start + (end - start) * ease;
      paint(sheet, position);
      frame = requestAnimationFrame(tick);
    }
    tick(begin);
  }

  reduced.addEventListener("change", stop);
  document.addEventListener("visibilitychange", stop);
  return { paint, settle, stop };
}
