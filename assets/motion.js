// Each print has a transparent 1000 × 500 drawing surface. Only the extra ink
// moves. The original art stays sharp, including on paper and in stillness mode.
function createPrintMotion(canvas, guidePath = "") {
  if (!window.Path2D) return null;
  const { PI, sin, cos } = Math;
  const turn = 2 * PI;
  let ctx, frame, pending, ink, red, paper;

  // Local time runs from 0 to 1 for each mark. Stagger their entrances and
  // let them disappear completely before the next reading.
  function marks(count, draw, stagger = .44) {
    return time => {
      for (let i = 0; i < count; i++) {
        const t = (time - stagger * i / Math.max(count - 1, 1)) / (1 - stagger);
        if (t <= 0 || t >= 1) continue;
        ctx.save();
        ctx.globalAlpha = Math.min(1, t * 6, (1 - t) * 4);
        draw(t, i);
        ctx.restore();
      }
    };
  }

  const petal = new Path2D("M-12 0Q-1 -2 3 -7Q12 -9 11 -2Q16 6 5 6Q-4 5 -12 0Z");
  const maple = new Path2D("M0 9L-10 7L-6 4L-16 -3L-6 -2L-8 -10L-3 -6L0 -17L3 -6L8 -10L6 -2L16 -3L6 4L10 7L1 9L0 16Z");

  function drift(x, y, dx, dy, shape = petal) {
    return marks(5, (t, i) => {
      const phase = i * 2.4 + turn * t;
      ctx.translate(x + dx * t + 32 * sin(phase), y + dy * t + 22 * cos(phase * 1.5));
      ctx.rotate(phase * .65);
      const size = .78 + .22 * cos(i * 3);
      ctx.scale(size, size * (.36 + .64 * Math.abs(sin(phase))));
      ctx.fillStyle = red;
      ctx.fill(shape);
      ctx.strokeStyle = "#8b221966";
      ctx.beginPath();
      ctx.moveTo(-8, 0);
      ctx.lineTo(6, 0);
      ctx.stroke();
    });
  }

  function rings(x, y, radius, aspect = .16) {
    return marks(3, t => {
      const r = radius * (1 - (1 - t) ** 1.6);
      ctx.globalAlpha *= .8 * (1 - t);
      ctx.lineWidth = 2.8 - 1.8 * t;
      ctx.strokeStyle = ink;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * aspect, 0, 0, turn);
      ctx.stroke();
    });
  }

  // One spreading ellipse per page turn. Leave a breath between the
  // boat's reflection on the left and the whale's on the right.
  const wake = [];
  const lifetime = 2100;
  let onset = 0;
  for (const direction of guidePath) {
    if (wake.length) onset += direction === wake.at(-1).direction ? 540 : 1240;
    wake.push({ direction, onset });
  }
  const wakeDuration = onset + lifetime;
  function whale(time) {
    for (const beat of wake) {
      const t = (time * wakeDuration - beat.onset) / lifetime;
      if (t <= 0 || t >= 1) continue;
      const left = beat.direction === "L";
      // Stay clear of the italic reply in the center of the water.
      const x = left ? 188 : 820;
      const y = left ? 405 : 379;
      const r = 120 * (1 - (1 - t) ** 1.35);
      ctx.save();
      ctx.globalAlpha = Math.min(1, t * 12) * (1 - t * t);
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * .17, 0, 0, turn);
      // A fine paper edge keeps each ring visible against the hatched water.
      ctx.lineWidth = 5 - 3 * t;
      ctx.strokeStyle = paper;
      ctx.stroke();
      ctx.lineWidth = 2.8 - 1.8 * t;
      ctx.strokeStyle = ink;
      ctx.stroke();
      if (t < .26) {
        ctx.globalAlpha *= 1 - t / .26;
        ctx.strokeStyle = red;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function flock(x, y, dx) {
    return marks(4, (t, i) => {
      const wing = 4 + 10 * sin(4 * turn * t + i);
      ctx.translate(x + t * dx, y + 16 * sin(turn * t + i) - 50 * t + 7 * i);
      ctx.scale(.7 + .12 * i, .8);
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.moveTo(-18, -wing);
      ctx.quadraticCurveTo(-6, -wing * .56, 0, -1);
      ctx.quadraticCurveTo(6, -wing * .56, 18, -wing);
      ctx.quadraticCurveTo(4, -wing * .23, 0, 4);
      ctx.quadraticCurveTo(-4, -wing * .23, -18, -wing);
      ctx.fill();
    }, .36);
  }

  function bubbles(x, y, dx, dy) {
    return marks(6, (t, i) => {
      const r = (6 + 3 * (i % 3)) * (.65 + t * .6);
      ctx.translate(x + dx * t + sin(i * 2 + t * turn) * 15, y + dy * t);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = ink;
      ctx.globalAlpha *= .58;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, turn);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * .66, PI, PI * 1.5);
      ctx.stroke();
    }, .56);
  }

  function glow(x, y, radius) {
    return marks(2, t => {
      ctx.globalAlpha *= sin(PI * t) * .9;
      const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
      light.addColorStop(0, "#fffad6");
      light.addColorStop(.24, "#ffb357be");
      light.addColorStop(1, "#ff582000");
      ctx.fillStyle = light;
      ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
    }, .5);
  }

  const seeds = marks(5, (t, i) => {
    ctx.translate(240 + t * 490, 205 - 108 * t + 56 * sin(i * 2.3 + t * turn));
    ctx.rotate(.78 + .4 * sin(i + t * turn));
    ctx.strokeStyle = ctx.fillStyle = ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 33);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 33, 2.4, 8, 0, 0, turn);
    ctx.fill();
    ctx.lineWidth = .92;
    ctx.beginPath();
    for (let j = -7; j <= 7; j++) {
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(j * 2.8, -3, j * 3, -21 + j * j * .27);
    }
    ctx.stroke();
  });

  const steam = marks(3, (t, i) => {
    const y = 325 - 195 * t;
    const wisp = ctx.createLinearGradient(0, y, 0, y - 75);
    wisp.addColorStop(0, ink + "00");
    wisp.addColorStop(.5, ink);
    wisp.addColorStop(1, ink + "00");
    ctx.beginPath();
    for (let j = 0; j <= 75; j++) {
      const h = j + 195 * t;
      ctx.lineTo(628 + h * .22 + 24 * sin(h * .047 - 5 * t + i), 325 - h);
    }
    ctx.lineWidth = 5 - i;
    ctx.globalAlpha *= .33;
    ctx.strokeStyle = wisp;
    ctx.stroke();
  }, .5);

  const rain = marks(55, (t, i) => {
    const x = 98 + (i * 73) % 240 - 46 * t;
    const y = 162 + (i % 4) * 9 + 106 * t;
    ctx.globalAlpha *= .48;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 8, y + 18);
    ctx.stroke();
  }, .87);

  const snow = marks(48, (t, i) => {
    const x = 70 + (i * 149) % 832 + 15 * sin(i + turn * t) - 24 * t;
    const y = 18 + (i * 83) % 160 + (120 + i % 7 * 17) * t;
    ctx.globalAlpha *= .54;
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(x, y, 1.8 + i % 3, 0, turn);
    ctx.fill();
  }, .64);

  // Trace the loop in the paper airplane print.
  const trail = new Path2D("M173 361 C276 193 361 283 470 194 C548 130 391 180 435 217 C477 265 614 194 639 178");
  const letter = marks(1, t => {
    ctx.strokeStyle = red;
    ctx.lineWidth = 6;
    ctx.setLineDash([1, 12, 1, 12, 1, 12, 1, 12, 1, 1200]);
    ctx.lineDashOffset = -710 * t;
    ctx.stroke(trail);
  }, 0);

  const scenes = {
    thought: [flock(440, 210, -300)],
    maples: [drift(467, 155, 60, 255, maple)],
    bubble: [bubbles(578, 90, 224, -55)],
    petals: [drift(650, 189, 260, -118)],
    gate: [rings(494, 406, 157)],
    lighthouse: [glow(322, 108, 98)],
    teahouse: [glow(369, 269, 92), drift(759, 166, -108, 252, maple)],
    goldfish: [bubbles(430, 153, -76, -124)],
    bloom: [drift(600, 157, -203, 170), rings(256, 375, 109)],
    absence: [drift(567, 114, 285, 107, maple)],
    snail: [rain],
    peony: [rings(257, 411, 150)],
    edge: [flock(686, 174, 239)],
    oracle: [drift(350, 90, 150, 278)],
    delta: [flock(619, 127, 250)],
    tea: [steam],
    torii: [rings(300, 411, 188)],
    cache: [rings(434, 310, 171)],
    tortoise: [drift(597, 108, 93, 261, maple)],
    spring: [rings(409, 373, 125)],
    dew: [rings(670, 453, 153, .11)],
    postbox: [drift(540, 203, -225, 162)],
    letter: [letter],
    path: [flock(385, 134, 278)],
    dandelion: [seeds],
    garden: [drift(438, 201, 69, 167), glow(207, 277, 76)],
    snow: [snow],
    moon: [flock(337, 209, 211)],
    ferry: [rings(753, 338, 157, .11)],
    whale: [whale]
  };

  function stop() {
    clearTimeout(pending);
    if (!frame) return;
    cancelAnimationFrame(frame);
    frame = null;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  function play(art, delay = 0) {
    stop();
    const effects = scenes[art];
    if (!effects) return;
    if (delay) {
      pending = setTimeout(() => play(art), delay);
      return;
    }
    ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.lineCap = "round";
    const night = document.documentElement.dataset.theme === "dark";
    paper = night ? "#1c1c1a" : "#faf8f2";
    ink = night ? "#f4efe4" : "#302c29";
    red = night ? "#ff835c" : "#eb4322";
    const duration = art === "whale" ? wakeDuration : 4200;
    const start = performance.now();
    function tick(now) {
      const t = (now - start) / duration;
      if (t >= 1) return stop();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const draw of effects) draw(t);
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }

  return { play, stop, canPlay: art => Object.hasOwn(scenes, art) };
}
