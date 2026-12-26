// Keep this order stable. Each position is a public link.
const KOANS = [
  { art: "thought", text: "This site is not affiliated with anyone you are thinking of.\n\nIf you are thinking of someone, that is your thought." },
  { art: "maples", text: "You’re close.\n\nClose is not the same thing." },
  { art: "reflection", text: "Meaning may resemble other meanings.\n\nAny resemblance is functional, accidental, intentional, or inevitable." },
  { art: "bubble", text: "This project both is and is not what you suspect.\n\nObservation may collapse it." },
  { art: "petals", text: "Not Cloudflare.\nNot Claude.\nNot a flower.\n\nAlso not unrelated." },
  { art: "gate", text: "If you arrived here by mistake,\n\nthe mistake arrived first." },
  { art: "lighthouse", text: "This domain exists.\n\nAny further conclusions are external dependencies." },
  { art: "lens", text: "Interpretation is a client-side operation." },
  { art: "teahouse", text: "No services are offered here that are not explicitly offered.\n\nNo affiliations exist that have not already been imagined." },
  { art: "goldfish", text: "The most ironic outcome is the most likely. (Elon)" },
  { art: "bloom", text: "A firewall dreams of flowers.\n\nA flower dreams of uptime." },
  { art: "absence", text: "When the logo is missing,\n\nthe brand appears in your head." },
  { art: "ink", text: "A typo walks into a bar.\n\nThe bartender asks for proof of intent." },
  { art: "wave", text: "The system demands clarity.\n\nThe koan offers bandwidth." },
  { art: "snail", text: "The page loads instantly.\n\nUnderstanding is rate-limited." },
  { art: "peony", text: "Not cloud, not model, not flower.\n\nCall it Claudflore only when the word bows." },
  { art: "chimes", text: "You think the model is an answer.\n\nBut Claudflore is the pause between ask and answer." },
  { art: "edge", text: "At the edge, the first packet kneels before being sent,\n\nand origin bows before it is born." },
  { art: "oracle", text: "A typo entered the oracle as a plea.\n\nIt was answered by stillness, not correction." },
  { art: "delta", text: "At origin, every route is a question.\n\nAt edge, every question is already partly answered." },
  { art: "tea", text: "The request says “serve this,” and this place says, “serve the one who asks.”" },
  { art: "torii", text: "A prompt without a pause is only a key.\n\nA prompt with a pause becomes a gate." },
  { art: "infinity", text: "You think the mind answers. The flow lets the same question continue." },
  { art: "seal", text: "At the edge, trust is a checksum.\n\nVerify the silence, not only the payload." },
  { art: "cache", text: "A cache is a pond.\n\nEach query ripples until stillness remembers." },
  { art: "cloud", text: "Between two headers lies a breath.\n\nOnly that breath knows which page arrived." },
  { art: "tortoise", text: "A route without hurry is already secure.\n\nUrgency is the oldest attack." },
  { art: "spring", text: "When the cache is clear,\n\nevery answer becomes a fresh question." },
  { art: "dew", text: "A response can be rich in truth,\n\nYet still leave no residue." },
  { art: "postbox", text: "The address was wrong.\n\nThe flowers were expecting you." },
  { art: "letter", text: "Two vowels swapped seats.\n\nYou landed here." },
  { art: "pollen", text: "The bee declined all cookies.\n\nIt took the pollen." },
  { art: "path", text: "You cleared your history.\n\nThe path through the grass remained." },
  { art: "dandelion", text: "The wind viewed source.\n\nNow there are dandelions everywhere." },
  { art: "garden", text: "The garden asked for my location.\n\nI said, “Here.”" },
  { art: "snow", text: "I asked Claude to shorten the poem.\n\nIt snowed." },
  { art: "moon", text: "The moon fit in Claude’s context window.\n\nLast night didn’t." },
  { art: "quill", text: "Claude invented a bird.\n\nThis morning it came back." },
  { art: "ferry", text: "I gave Claude a thousand tokens.\n\nThe ferryman asked for one." },
  { art: "cicada", text: "Claude wrote a haiku in a second.\n\nThe cicada took seventeen years to begin." },
  { art: "ladybird", text: "Claude Code found a bug.\n\nI opened the window." },
  { art: "whale", text: "“What is the meaning of life?” I asked Claude.\n\n“Whose?”" }
];

const ROUTE_KOANS = {
  root: "I found the root directory.\n\nThere’s still dirt under my nails.",
  404: "The page you were looking for\n\nis looking for you.",
  cache: "A cache is not a chamber of certainty.\n\nIt is where repeated intent settles and quiets.",
  origin: "Origin is where the route remembers\nit did not begin with certainty.",
  edge: "At the edge, certainty does not decide.\n\nIt only asks whether the question is fully seated.",
  gate: "A gate exists before the traffic.\n\nIt waits, then becomes permission.",
  bloom: "If the page blooms, it is not louder.\n\nOnly more breathable."
};

const EASTER_KOANS = {
  longPress: [
    "The hold itself became the invocation.\n\nThe invocation became the answer.",
    "You pressed longer than impulse.\n\nNow the stillness can answer.",
    "A long pause is a small ceremony.\n\nIt completes what urgency could not."
  ],
  multiClick: [
    "Seven taps made a circle.\n\nThe circle was not yours to close.",
    "You are not the unlocker.\n\nThe koan simply let itself be found."
  ],
  konami: "The old sequence remembered itself.\n\nNow the pattern lives in the ribs rather than the fingers.",
  typo: "The path had a misspelling.\n\nThat was enough to change the listener.",
  bloom: "A small rhythm drew a second moon into the page.\n\nThe glyph became a hush.",
  stillness: "You summoned no cursor and found one already waiting.\n\nThe page moved less, not less meaning.",
  unlock: "Some doors are only signatures in another medium.\n\nConsole is not a weakness."
};

const KONAMI_SEQUENCE = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
  "b",
  "a"
];

const WHISPER_TEXT = "The line after midnight is already a form of answer.";

const EASTER_SETTINGS = {
  longPressMs: 820,
  themeTapWindowMs: 1400,
  themeTapCount: 5,
  unlockTapWindowMs: 1800,
  unlockTapCount: 7,
  twoFingerTapMs: 650,
  twoFingerMovePx: 12
};

function normalizeRoute(value) {
  return (value || "").toLowerCase().trim().replace(/[^a-z0-9]/g, "");
}

function editDistance(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const row = Array(b.length + 1).fill(0).map((_, i) => i);
  for (let i = 0; i < a.length; i++) {
    let prev = row[0];
    row[0] = i + 1;

    for (let j = 0; j < b.length; j++) {
      const temp = row[j + 1];
      const cost = a[i] === b[j] ? 0 : 1;
      row[j + 1] = Math.min(
        row[j] + 1,
        row[j + 1] + 1,
        prev + cost
      );
      prev = temp;
    }
  }

  return row[b.length];
}

function closestRoute(input) {
  const keys = Object.keys(ROUTE_KOANS);
  let best = null;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const key of keys) {
    const score = editDistance(input, key);
    if (score < bestDistance) {
      bestDistance = score;
      best = key;
    }
  }

  return bestDistance <= 1 ? best : null;
}

function addWhisper(text) {
  const now = new Date();
  if (now.getHours() !== 0 || now.getMinutes() > 45) return text;
  try {
    const today = now.toDateString();
    const seen = localStorage.getItem("claudflore-whisper");
    if (seen === today) return text;
    localStorage.setItem("claudflore-whisper", today);
  } catch {}
  return `${text}\n\n${WHISPER_TEXT}`;
}

const illustrations = {
  thought: "A traveler in red watches a face emerge from a cloud above the mountains.",
  maples: "Two red maple leaves reach across a gorge, their tips almost touching.",
  reflection: "A fishing boat ripples the reflection of a red mountain.",
  bubble: "A swallow approaches a bursting bubble that holds mountains and a red sun.",
  petals: "Petals drift from a vermilion cloud shaped like a peony.",
  lighthouse: "A striped lighthouse stands alone on a rocky islet as three gulls glide past.",
  lens: "A magnifying glass reveals a butterfly’s vivid red wing above plum blossoms.",
  teahouse: "A red lantern and a blank sign hang outside a shuttered teahouse.",
  goldfish: "A kitten sits inside a fishbowl as a goldfish swims through the air outside.",
  absence: "Swallows and red maple leaves trace an empty circle above the mountains.",
  ink: "A drop of red ink hangs from a brush above a sake cup.",
  wave: "A breaking wave narrows to flow through a red hoop.",
  snail: "A snail crosses a red maple leaf as lightning strikes distant hills.",
  peony: "A red peony bows over a fallen petal rippling the water.",
  chimes: "Two glass wind chimes frame a distant lake between their red paper streamers.",
  oracle: "A stone Jizō sits beside a red paper fortune tied to a plum branch.",
  delta: "A mountain stream branches into a delta beneath a red sun.",
  tea: "A cast-iron teapot pours steaming tea into a red cup beside camellias.",
  torii: "An iron key rests on the shore facing a red torii gate in a misty lake.",
  infinity: "A waterfall feeds a river that loops endlessly around two islands.",
  seal: "A raven guards a letter sealed with red wax on a pine branch.",
  tortoise: "A tortoise follows a path of stepping stones beneath a red maple.",
  spring: "A spring spills over mossy rocks into a clear pool reflecting the rising sun.",
  dew: "A bead of water hangs from a lotus leaf above ripples in a pond.",
  postbox: "A letter peeks out of a red postbox surrounded by wildflowers.",
  letter: "A red paper airplane traces a loop from an open envelope over the mountains.",
  pollen: "A bee hovers beside a cosmos blossom above a saucer of untouched biscuits.",
  path: "A winding path cuts through tall silver grass toward the setting sun.",
  dandelion: "Dandelion seeds drift across a red sun.",
  garden: "A red sprout stands at the center of a raked garden beside a stone lantern.",
  snow: "Two red persimmons hang from a snowy branch above a distant thatched house.",
  moon: "A red moon fills a round lattice window framed by bamboo.",
  quill: "A songbird with a tail of red paper ribbons perches on a blank notebook.",
  ferry: "A ferryman poles his boat toward a red sun shaped like a coin.",
  cicada: "A cicada clings to a tree above its empty shell in the summer sun.",
  ladybird: "A ladybird lifts off from a keyboard toward an open window.",
  whale: "A traveler in a rowboat and a great whale look each other in the eye.",
  bloom: "Red poppies above a lake at sunset.",
  cache: "A koi surfaces beneath a lotus blossom.",
  cloud: "A crane flies across the sun above the clouds.",
  edge: "A windswept pine clings to a mountain ledge.",
  gate: "A red footbridge curves beneath a willow."
};

const byId = id => document.getElementById(id);
const root = document.documentElement;
const koan = byId("koan");
const artwork = byId("print");
const scene = byId("scene");
const motion = window.createPrintMotion?.(byId("ink"));
const position = byId("koanPosition");
const rippleButton = document.createElement("button");
rippleButton.type = "button";
rippleButton.setAttribute("aria-description", "Count the ripples. Retrace your wake.");
const again = byId("next");
const theme = byId("themeToggle");
const view = byId("view");
const library = byId("library");
const entries = byId("entries");
const guide = byId("guide");
const postcard = byId("postcard");
const cardImage = byId("cardImage");
const cardStatus = byId("cardStatus");
const save = byId("save");
const send = byId("send");
const sendLabel = send.querySelector("span");
const copyLabel = byId("copy").querySelector("span");
const autoplay = byId("autoplay");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const delay = 22000;
const opening = 11;
const number = value => String(value).padStart(2, "0");

let current = opening;
let currentLink;
let currentText;
let copyTimer;
let cardSession;
let advanceTimer;
let progress;
let playing = false;
let guideTrail = null;
let rippleTimer;

function hideRippleHint() {
  clearTimeout(rippleTimer);
  position.classList.remove("show-hint");
}

rippleButton.addEventListener("click", () => {
  clearTimeout(rippleTimer);
  position.classList.add("show-hint");
  rippleTimer = setTimeout(hideRippleHint, 3200);
  resetAutoplay();
});

function motionAllowed() {
  return !reducedMotion.matches && !document.body.classList.contains("touch-stillness");
}

function syncMotion() {
  motion?.stop();
  scene.disabled = !motionAllowed() || !motion?.canPlay(scene.dataset.art);
}

function dialogOpen() {
  return library.open || postcard.open || guide.open;
}

function resetAutoplay() {
  clearTimeout(advanceTimer);
  progress?.cancel();
  if (!playing || document.hidden || dialogOpen()) return;
  advanceTimer = setTimeout(show, delay);
  if (motionAllowed()) {
    progress = autoplay.querySelector(".progress").animate(
      { strokeDashoffset: [1, 0] }, { duration: delay, fill: "forwards" }
    );
  }
}

function render(text, label, art, hash) {
  if (postcard.open) postcard.close();
  if (guide.open) guide.close();
  const atCrossing = hash === 42;
  guideTrail = atCrossing ? "" : null;
  currentText = text;
  currentLink = null;
  if (hash) {
    // An absolute URL preserves the path and query even when <base> points elsewhere.
    const url = new URL(location.href);
    url.hash = hash;
    history.replaceState(null, "", url);
    // Only share the public permalink, never a local file path or query string.
    if (!text.endsWith(WHISPER_TEXT)) currentLink = "https://www.claudflore.com/" + url.hash;
  }
  clearTimeout(copyTimer);
  copyLabel.textContent = currentLink ? "Copy link" : "Copy text";
  hideRippleHint();
  position.classList.toggle("ripples", atCrossing);
  if (atCrossing) {
    rippleButton.textContent = label;
    position.replaceChildren(rippleButton);
    position.title = rippleButton.getAttribute("aria-description");
  } else {
    position.textContent = label;
    position.removeAttribute("title");
  }
  artwork.src = "assets/" + art + ".webp";
  artwork.alt = illustrations[art];
  scene.dataset.art = art;
  syncMotion();
  const lines = text.split("\n\n");
  koan.replaceChildren(...lines.map((line, index) => {
    const part = document.createElement(index === 0 ? "span" : "em");
    part.textContent = line;
    return part;
  }));
  const stacked = lines[0].split("\n").length > 2;
  koan.classList.toggle("long", text.length > 75 || stacked);
  koan.classList.toggle("stacked", stacked);
  if (motionAllowed()) {
    for (const element of [artwork, koan]) {
      element.animate({ opacity: [0.1, 1], translate: ["0 4px", "0 0"] }, { duration: 380, easing: "ease-out" });
    }
  }
  resetAutoplay();
}

function read(n, whisper = false) {
  current = n;
  const { text, art } = KOANS[n - 1];
  render(whisper ? addWhisper(text) : text, "Koan " + number(n) + " / " + KOANS.length, art, n);
}

function step(delta) {
  read((current - 1 + delta + KOANS.length) % KOANS.length + 1, true);
}

// Only deliberate page turns can trace the path. Other readings reset it.
function turnPage(delta) {
  const trail = guideTrail;
  step(delta);
  if (trail === null) return;
  const next = trail + (delta < 0 ? "L" : "R");
  const path = "LLLLRRLLRRRR";
  if (next === path) openGuide();
  else if (path.startsWith(next)) guideTrail = next;
}

// Pick uniformly from the other koans.
function show() {
  step(1 + Math.floor(Math.random() * (KOANS.length - 1)));
}

function fromLocation() {
  const hash = normalizeRoute(location.hash.slice(1));
  if (/^\d+$/.test(hash) && +hash >= 1 && +hash <= KOANS.length) {
    read(+hash);
    return;
  }
  const seek = normalizeRoute(new URLSearchParams(location.search).get("seek"));
  const route = [hash, seek].find(key => Object.hasOwn(ROUTE_KOANS, key));
  const match = route || closestRoute(hash || seek);
  if (match) readRoute(match, route || hash || seek);
  else read(opening, true);
}

function readRoute(name, hash = name) {
  const art = ({ origin: "cloud", root: "edge", 404: "gate" })[name] || name;
  render(name === hash ? ROUTE_KOANS[name] : EASTER_KOANS.typo, "Route / " + name, art, hash);
}

function openGuide() {
  const paths = byId("paths");
  if (!paths.children.length) {
    for (const name of Object.keys(ROUTE_KOANS)) {
      const button = document.createElement("button");
      button.textContent = "#" + name;
      button.addEventListener("click", () => readRoute(name));
      paths.append(button);
    }
  }
  guide.showModal();
  guide.scrollTop = 0;
  resetAutoplay();
}

function syncOptions() {
  const dark = root.dataset.theme === "dark";
  const plain = root.dataset.view === "text";
  theme.setAttribute("aria-pressed", dark);
  view.setAttribute("aria-pressed", plain);
  theme.title = dark ? "Light mode" : "Dark mode";
  view.title = plain ? "Show illustrations" : "Text only";
}

function toggleOption(option, on, off) {
  const value = root.dataset[option] === on ? off : on;
  root.dataset[option] = value;
  try { localStorage.setItem("claudflore-" + option, value); } catch {}
  syncOptions();
}

function openIndex() {
  motion?.stop();
  if (!entries.children.length) {
    KOANS.forEach(({ text, art }, index) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      const thumb = document.createElement("img");
      thumb.className = "print";
      thumb.loading = "lazy";
      thumb.src = "assets/thumbs/" + art + ".webp";
      thumb.alt = "";
      const ordinal = document.createElement("span");
      ordinal.textContent = number(index + 1);
      const preview = document.createElement("span");
      preview.textContent = text.split("\n\n")[0].replaceAll("\n", " ");
      button.append(ordinal, thumb, preview);
      button.addEventListener("click", () => {
        read(index + 1);
        library.close();
      });
      item.append(button);
      entries.append(item);
    });
  }
  entries.querySelector("[aria-current]")?.removeAttribute("aria-current");
  const selected = entries.children[current - 1].firstChild;
  if (currentLink && location.hash === "#" + current) selected.setAttribute("aria-current", "true");
  library.showModal();
  entries.scrollTop = selected.offsetTop - (entries.clientHeight - selected.offsetHeight) / 2;
  resetAutoplay();
}

async function copyCurrent() {
  const session = cardSession;
  const value = currentLink || currentText;
  const label = currentLink ? "Copy link" : "Copy text";
  try {
    await navigator.clipboard.writeText(value);
    if (cardSession !== session) return;
    clearTimeout(copyTimer);
    copyLabel.textContent = "Copied!";
    copyTimer = setTimeout(() => { copyLabel.textContent = label; }, 1800);
  } catch {
    if (cardSession === session) window.prompt(label, value);
  }
}

function clearPostcard() {
  clearTimeout(cardSession?.feedback);
  if (cardSession?.url) URL.revokeObjectURL(cardSession.url);
  cardSession = null;
  cardImage.removeAttribute("src");
  cardImage.hidden = send.hidden = save.hidden = true;
  save.removeAttribute("href");
  clearTimeout(copyTimer);
}

async function openPostcard() {
  motion?.stop();
  clearPostcard();
  const session = {};
  cardSession = session;
  const label = position.textContent;
  copyLabel.textContent = currentLink ? "Copy link" : "Copy text";
  cardStatus.textContent = "Preparing postcard…";
  cardStatus.hidden = false;
  postcard.showModal();
  resetAutoplay();
  try {
    const blob = await makePostcard(artwork, label, currentText);
    if (cardSession !== session || !postcard.open) return;
    const slug = label.replace(/ \/ \d+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const name = "claudflore-" + slug + ".png";
    session.url = URL.createObjectURL(blob);
    session.blob = blob;
    cardImage.alt = artwork.alt + " " + currentText;
    cardImage.src = save.href = session.url;
    save.download = name;
    cardStatus.hidden = true;
    cardImage.hidden = save.hidden = false;

    // Build the file before the click so sharing keeps the browser's user activation.
    if (navigator.share && navigator.canShare && window.File) {
      const file = new File([blob], name, { type: blob.type });
      if (navigator.canShare({ files: [file] })) session.file = file;
    }
    if (session.file || (navigator.clipboard?.write && window.ClipboardItem && ClipboardItem.supports?.(blob.type) !== false)) {
      send.dataset.action = session.file ? "share" : "copy";
      sendLabel.textContent = session.file ? "Share image" : "Copy image";
      send.hidden = false;
    }
  } catch {
    if (cardSession !== session || !postcard.open) return;
    cardStatus.textContent = location.protocol === "file:"
      ? "Open claudflore.com to save an image, or use your browser’s Print command."
      : "The postcard couldn’t load. Close this preview and try again.";
  }
}

async function sendPostcard() {
  const session = cardSession;
  if (!session?.blob) return;
  try {
    if (session.file) {
      await navigator.share({ files: [session.file] });
    } else {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": session.blob })]);
      if (cardSession === session) showCardFeedback("Image copied!");
    }
  } catch (error) {
    if (error.name !== "AbortError" && cardSession === session) {
      showCardFeedback("Try saving the image instead");
    }
  }
}

function showCardFeedback(message) {
  clearTimeout(cardSession.feedback);
  sendLabel.textContent = message;
  cardSession.feedback = setTimeout(() => {
    sendLabel.textContent = cardSession.file ? "Share image" : "Copy image";
  }, 2000);
}

const themeTapBuffer = [];
const unlockTapTimes = [];
let konamiBuffer = [];
let holdTimer;
let ignoreNextClick = false;
let twoFingerStart = null;

function pickOne(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function showLongPressKoan() {
  render(pickOne(EASTER_KOANS.longPress), "Secret / Hold", "gate");
}

function revealStillnessMode() {
  document.body.classList.toggle("touch-stillness");
  render(EASTER_KOANS.stillness, "Secret / Stillness", "cache");
}

function registerTaps(buffer, windowMs, count) {
  const now = Date.now();
  while (buffer.length && now - buffer[0] >= windowMs) buffer.shift();
  buffer.push(now);
  if (buffer.length < count) return false;
  buffer.length = 0;
  return true;
}

function onAgainPressStart(event) {
  if (!event.isPrimary || event.button !== 0) return;
  ignoreNextClick = false;
  clearTimeout(holdTimer);
  holdTimer = window.setTimeout(() => {
    ignoreNextClick = true;
    showLongPressKoan();
  }, EASTER_SETTINGS.longPressMs);
}

function onAgainPressEnd() {
  clearTimeout(holdTimer);
  holdTimer = null;
}

function onAgainClick(event) {
  if (ignoreNextClick && event.detail) {
    ignoreNextClick = false;
    return;
  }
  show();
}

function onTwoFingerStart(event) {
  twoFingerStart = !dialogOpen() && event.touches.length === 2
    ? { touches: Array.from(event.touches), startedAt: Date.now() }
    : null;
}

function onTwoFingerMove(event) {
  if (!twoFingerStart) return;
  // Check each finger independently so pinching to zoom never counts as a tap.
  for (const touch of Array.from(event.changedTouches)) {
    const start = twoFingerStart.touches.find(t => t.identifier === touch.identifier);
    if (!start || Math.hypot(touch.clientX - start.clientX, touch.clientY - start.clientY) > EASTER_SETTINGS.twoFingerMovePx) {
      twoFingerStart = null;
      return;
    }
  }
}

function onTwoFingerEnd(event) {
  onTwoFingerMove(event);
  if (!twoFingerStart || event.touches.length) return;
  if (!dialogOpen() && Date.now() - twoFingerStart.startedAt < EASTER_SETTINGS.twoFingerTapMs) revealStillnessMode();
  twoFingerStart = null;
}

syncOptions();
fromLocation();

byId("browse").addEventListener("click", openIndex);
byId("close").addEventListener("click", () => library.close());
library.addEventListener("click", event => {
  if (event.target === library && event.clientX < library.getBoundingClientRect().left) library.close();
});
library.addEventListener("close", resetAutoplay);
byId("guideClose").addEventListener("click", () => guide.close());
guide.addEventListener("close", resetAutoplay);
byId("share").addEventListener("click", openPostcard);
byId("dismiss").addEventListener("click", () => postcard.close());
for (const dialog of [postcard, guide]) {
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
}
postcard.addEventListener("close", () => {
  if (postcard.open) return;
  clearPostcard();
  resetAutoplay();
});
send.addEventListener("click", sendPostcard);
byId("copy").addEventListener("click", copyCurrent);
autoplay.addEventListener("click", () => {
  playing = !playing;
  autoplay.setAttribute("aria-pressed", playing);
  autoplay.title = playing ? "Pause autoplay" : "Shuffle every 22 seconds";
  resetAutoplay();
});
scene.addEventListener("click", () => {
  if (!artwork.complete || !artwork.naturalWidth) return;
  resetAutoplay();
  motion?.play(scene.dataset.art);
});
view.addEventListener("click", () => {
  motion?.stop();
  toggleOption("view", "text", "illustrated");
});
theme.addEventListener("click", () => {
  motion?.stop();
  toggleOption("theme", "dark", "light");
  if (registerTaps(themeTapBuffer, EASTER_SETTINGS.themeTapWindowMs, EASTER_SETTINGS.themeTapCount)) {
    document.body.classList.toggle("theme-bloom");
    render(EASTER_KOANS.bloom, "Secret / Bloom", "bloom");
  }
});
koan.addEventListener("click", () => {
  if (registerTaps(unlockTapTimes, EASTER_SETTINGS.unlockTapWindowMs, EASTER_SETTINGS.unlockTapCount)) {
    render(pickOne(EASTER_KOANS.multiClick), "Secret / Unlock", "edge");
  }
});

byId("previous").addEventListener("click", () => turnPage(-1));
byId("forward").addEventListener("click", () => turnPage(1));
again.addEventListener("pointerdown", onAgainPressStart);
again.addEventListener("pointerup", onAgainPressEnd);
again.addEventListener("pointercancel", onAgainPressEnd);
again.addEventListener("pointerleave", onAgainPressEnd);
again.addEventListener("click", onAgainClick);

document.addEventListener("keydown", event => {
  if (dialogOpen() || event.altKey || event.metaKey || event.ctrlKey) return;
  konamiBuffer.push(event.key.length === 1 ? event.key.toLowerCase() : event.key);
  if (konamiBuffer.length > KONAMI_SEQUENCE.length) konamiBuffer.shift();
  if (KONAMI_SEQUENCE.every((key, i) => konamiBuffer[i] === key)) {
    konamiBuffer = [];
    render(EASTER_KOANS.konami, "Secret / Pattern", "cloud");
  }
  if (event.key === "ArrowLeft") turnPage(-1);
  if (event.key === "ArrowRight") turnPage(1);
  if ((event.key === " " || event.key === "Enter") && !event.target.closest("button")) {
    event.preventDefault();
    show();
  }
});

document.addEventListener("touchstart", onTwoFingerStart, { passive: true });
document.addEventListener("touchmove", onTwoFingerMove, { passive: true });
document.addEventListener("touchend", onTwoFingerEnd);
document.addEventListener("touchcancel", () => { twoFingerStart = null; });
document.addEventListener("visibilitychange", () => {
  if (document.hidden) motion?.stop();
  resetAutoplay();
});
reducedMotion.addEventListener("change", () => {
  syncMotion();
  resetAutoplay();
});
window.addEventListener("hashchange", fromLocation);
