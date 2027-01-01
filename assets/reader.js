const japanese = document.documentElement.lang === "ja";
const { lang, pages, descriptions, previewFor } = edition(japanese ? JA : null);
const otherLang = japanese ? "en" : "ja";
const languageLink = document.getElementById("language");
const bookLink = document.getElementById("book");
const entries = document.getElementById("entries");
const t = (english, translation) => japanese ? translation : english;

if (location.protocol === "file:") bookLink.href = "books/index.html";
if (japanese) {
  for (const node of document.querySelectorAll("[data-ja]")) node.textContent = node.dataset.ja;
  for (const node of document.querySelectorAll("[data-ja-label]")) node.setAttribute("aria-label", node.dataset.jaLabel);
  for (const node of document.querySelectorAll("[data-ja-title]")) node.title = node.dataset.jaTitle;
  languageLink.lang = languageLink.hreflang = "en";
  languageLink.textContent = "English";
  bookLink.search = "?lang=ja";
}

const defaultBookTitle = bookLink.title;
const seal = document.createElement("button");
seal.type = "button";
seal.className = "number-seal";
let bookmark = readBookmark();
let visitOnly = false;
let noticeTimer;

function bookmarkLabel(n) {
  return japanese ? JA.caseNumber(n) + "のしおり" : "Bookmark Koan " + number(n);
}

function syncBookmarkButton(button, here) {
  button.setAttribute("aria-pressed", here);
  button.title = here ? t("Remove bookmark", "しおりを外す")
    : bookmark ? t("Move bookmark here", "ここにしおりを移す")
    : t("Bookmark this koan", "ここにしおりを挟む");
}

function syncBookmark() {
  // A local file offers downloads only. The online book can resume a leaf.
  const mark = location.protocol === "file:" ? null : bookmark;
  if (visitOnly && mark) bookLink.hash = mark.edition + "/" + mark.page;
  else if (bookLink.hash) bookLink.hash = "";
  bookLink.classList.toggle("bookmarked", !!mark);
  if (mark) {
    bookLink.title = t("Book · Continue from page " + mark.page, "公案集 · " + mark.page + "ページから再開");
    bookLink.setAttribute("aria-label", bookLink.title);
  } else {
    bookLink.title = defaultBookTitle;
    bookLink.removeAttribute("aria-label");
  }

  // A saved place and the koan currently on screen can be different.
  const n = bookmarkedKoan(bookmark);
  browse.classList.toggle("bookmarked", !!n);
  if (n) {
    const label = japanese ? "しおりのある" + JA.caseNumber(n) + "を開く" : "Go to bookmarked Koan " + number(n);
    for (const button of bookmarkShortcuts) button.setAttribute("aria-label", label);
    indexRibbon.title = label;
  } else {
    // A different tab can remove a focused bookmark shortcut.
    if (document.activeElement === browseRibbon) browse.focus({ preventScroll: true });
    if (document.activeElement === indexRibbon) byId("close").focus({ preventScroll: true });
    if (document.activeElement === bookRibbon) bookLink.focus({ preventScroll: true });
  }
  browseRibbon.hidden = indexRibbon.hidden = !n;
  bookRibbon.hidden = !mark || !n;
  syncBookmarkPreview(n);
  syncBookmarkButton(seal, currentKey === String(n));
  if (!library.open) return;
  Array.from(entries.children).forEach((item, index) => {
    const [open, ordinal] = item.children;
    const saved = n === index + 1;
    syncBookmarkButton(ordinal, saved);
    open.classList.toggle("bookmarked", saved);
    if (saved) open.setAttribute("aria-description", t("Bookmarked", "しおりのある公案"));
    else open.removeAttribute("aria-description");
  });
}

function toggleBookmark(n) {
  bookmark = toggleKoanBookmark(n, bookmark);
  visitOnly = !writeBookmark(bookmark);
  syncBookmark();
  resetAutoplay();
  const notice = byId("bookmarkNotice");
  clearTimeout(noticeTimer);
  notice.textContent = "";
  if (visitOnly) {
    // A modal hides status messages outside its own subtree.
    (library.open ? library : document.body).append(notice);
    notice.textContent = bookmark ? t("Saved for this visit", "今回のみ保存しました")
      : t("Removed for this visit", "今回のみ外しました");
    noticeTimer = setTimeout(() => { notice.textContent = ""; }, 2400);
  }
}

seal.addEventListener("click", () => toggleBookmark(current));

// Back can restore a cached page, and the book can open in another tab.
function refreshBookmark() {
  bookmark = readBookmark();
  visitOnly = false;
  syncBookmark();
}
window.addEventListener("pageshow", () => {
  if (!visitOnly) refreshBookmark();
});
window.addEventListener("storage", event => {
  if (event.key === bookmarkKey || event.key === null) refreshBookmark();
});

const EASTER_KOANS = japanese ? JA.easter : {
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

// The whale's wake and the path to Page 00 use the same turns.
const GUIDE_PATH = "LLLLRRLLRRRR";

const WHISPER_TEXT = japanese ? JA.whisper : "The line after midnight is already a form of answer.";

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

const byId = id => document.getElementById(id);
const root = document.documentElement;
const canonical = document.querySelector('link[rel="canonical"]');
const koan = byId("koan");
const artwork = byId("print");
const scene = byId("scene");
const motion = window.createPrintMotion?.(byId("ink"), GUIDE_PATH);
const position = byId("koanPosition");
const rippleButton = document.createElement("button");
rippleButton.type = "button";
rippleButton.className = "wake";
rippleButton.setAttribute("aria-label", t("Ripples", "波紋"));
rippleButton.setAttribute("aria-description", t("Count the ripples. Retrace your wake.", "波紋を数え、航跡をたどれ。"));
rippleButton.title = rippleButton.getAttribute("aria-description");
const again = byId("next");
const theme = byId("themeToggle");
const view = byId("view");
const browse = byId("browse");
const browseRibbon = byId("browseRibbon");
const library = byId("library");
const indexRibbon = byId("indexRibbon");
const bookRibbon = byId("bookRibbon");
const previewRibbons = [browseRibbon, bookRibbon];
const bookmarkShortcuts = [...previewRibbons, indexRibbon];
const bookmarkPreview = byId("bookmarkPreview");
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

let current = opening;
let currentKey;
let currentLink;
let currentText;
let currentFolio;
let copyTimer;
let cardSession;
let advanceTimer;
let progress;
let playing = false;
let guideTrail = null;
let rippleTimer;
let previewTimer;
let previewAnchor;
let ribbonPress;
let skipRibbonClick;

function hideRippleHint() {
  clearTimeout(rippleTimer);
  position.classList.remove("show-hint");
}

seal.addEventListener("focus", hideRippleHint);
rippleButton.addEventListener("click", () => {
  clearTimeout(rippleTimer);
  position.classList.add("show-hint");
  rippleTimer = setTimeout(hideRippleHint, 3200);
  playWake();
  resetAutoplay();
});

function motionAllowed() {
  return !reducedMotion.matches && !document.body.classList.contains("touch-stillness");
}

function syncMotion() {
  motion?.stop();
  scene.disabled = !motionAllowed() || !motion?.canPlay(scene.dataset.art);
}

function playWake(delay = 0) {
  if (currentKey !== "42" || scene.disabled || root.dataset.view === "text" ||
      document.hidden || dialogOpen() || !artwork.naturalWidth) return;
  motion.play(scene.dataset.art, delay);
}

function dialogOpen() {
  return document.querySelector("dialog[open]") !== null;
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

function selectPage(key) {
  const preview = previewFor(key);
  const url = new URL(location.href);
  if (canonical && url.protocol !== "file:") {
    url.pathname = koanPath(key, lang);
    url.hash = "";
    url.searchParams.delete("seek");
    url.searchParams.delete("lang");
    languageLink.href = koanPath(key, otherLang);
    for (const alternate of document.querySelectorAll("link[hreflang]")) {
      alternate.href = site + koanPath(key, alternate.hreflang);
    }
    canonical.href = preview.url;
    for (const tag of document.querySelectorAll("meta[data-preview]")) {
      tag.content = preview[tag.dataset.preview];
    }
  } else {
    // The unbuilt reader and local files have no per-koan HTML files.
    url.hash = key;
    const alternate = new URL(url);
    if (japanese) alternate.searchParams.delete("lang");
    else alternate.searchParams.set("lang", "ja");
    languageLink.href = alternate.href;
  }
  history.replaceState(null, "", url);
  document.title = preview.title;
  return preview.url;
}

function typesetEnglish(art) {
  // The verse must still render if the browser has an older postcard script.
  if (typeof englishPlacement !== "function") return;
  // Use the portrait's 1200px paper and 1080px print as the reference frame.
  const [start, enter, end, rise] = englishPlacement(art);
  const article = koan.closest("article");
  article.style.setProperty("--opening-x", (start - 600) / 1080);
  article.style.setProperty("--reply-x", (end - 600) / 1080);
  article.style.setProperty("--enter", enter / 1080);
  article.style.setProperty("--rise", rise / 1080);
}

function typesetJapanese(paragraphs, art, text) {
  const article = koan.closest("article");
  const { shift, depth } = JA.postcardPlacement(art, text);
  article.style.setProperty("--card-shift", shift);
  article.style.setProperty("--card-depth", depth);

  // The desktop reader borrows the open side of the 1200px link preview.
  const { width, left, center } = JA.previewPlacement(art);
  article.style.setProperty("--print-scale", width / 1200);
  article.style.setProperty("--print-x", (left + width / 2 - 600) / 1200);
  article.style.setProperty("--verse-x", (center - 600) / 1200);

  let length = 0;
  let count = 0;
  paragraphs.forEach((part, i) => {
    const columns = JA.columns(part.textContent);
    if (columns.length > 1) {
      part.replaceChildren(...columns.map(text => {
        const column = document.createElement("span");
        column.textContent = text;
        return column;
      }));
    }
    for (const line of columns.flatMap(column => column.split("\n"))) {
      // Upright Latin letters occupy one cell each, just like kana.
      length = Math.max(length, [...line].length * 1.08 + (i ? 1.4 : 0));
      count++;
    }
  });
  koan.style.setProperty("--cells", Math.ceil(length));
  koan.style.setProperty("--columns", count);
  koan.style.setProperty("--breaks", paragraphs.length - 1);
}

function render(text, label, art, key) {
  if (postcard.open) postcard.close();
  if (guide.open) guide.close();
  const atCrossing = key === "42";
  guideTrail = atCrossing ? "" : null;
  currentText = text;
  currentKey = key;
  currentLink = key ? selectPage(key) : null;
  if (text.endsWith(WHISPER_TEXT)) currentLink = null;
  clearTimeout(copyTimer);
  copyLabel.textContent = copyAction();
  hideRippleHint();
  position.classList.toggle("ripples", atCrossing);
  const n = pages.get(key)?.n;
  currentFolio = japanese && n ? JA.caseNumber(n) : label;
  if (!n) {
    position.textContent = currentFolio;
  } else {
    const keepFocus = document.activeElement === seal;
    const count = document.createElement("span");
    count.className = "folio-count";
    seal.textContent = japanese ? currentFolio : number(n);
    seal.setAttribute("aria-label", bookmarkLabel(n));
    if (japanese) {
      // Printed and shared Japanese cards keep the single seal.
      const total = document.createElement("span");
      total.className = "total";
      total.textContent = JA.caseNumber(KOANS.length, "全");
      count.append(seal, total);
    } else {
      count.append("Koan ", seal, " / " + KOANS.length);
    }
    position.replaceChildren(count);
    // The dots and the rest of the count still reveal the clue on the last page.
    if (atCrossing) position.prepend(rippleButton);
    if (keepFocus) seal.focus({ preventScroll: true });
  }
  syncBookmark();
  artwork.src = "assets/" + art + ".webp";
  artwork.alt = descriptions[art];
  scene.dataset.art = art;
  syncMotion();
  const lines = text.split("\n\n");
  const paragraphs = lines.map((line, index) => {
    const part = document.createElement(index === 0 ? "span" : "em");
    part.textContent = line;
    return part;
  });
  if (japanese) typesetJapanese(paragraphs, art, text);
  else typesetEnglish(art);
  koan.replaceChildren(...paragraphs);
  const stacked = lines[0].split("\n").length > 2;
  koan.classList.toggle("long", text.length > (japanese ? 38 : 75) || stacked);
  koan.classList.toggle("stacked", stacked);
  if (motionAllowed()) {
    for (const element of [artwork, koan]) {
      element.animate({ opacity: [0.1, 1], translate: ["0 4px", "0 0"] }, { duration: 380, easing: "ease-out" });
    }
  }
  resetAutoplay();
}

function read(id, whisper = false) {
  const key = String(id);
  const { n, text, art, label } = pages.get(key);
  if (n) current = n;
  render(whisper ? addWhisper(text) : text, label, art, key);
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
  if (next === GUIDE_PATH) openGuide();
  else if (GUIDE_PATH.startsWith(next)) guideTrail = next;
}

// Pick uniformly from the other koans.
function show() {
  step(1 + Math.floor(Math.random() * (KOANS.length - 1)));
}

function fromLocation() {
  // Let an old fragment override the path, even on an already-open koan.
  const fragment = location.hash.slice(1);
  const path = location.pathname.match(/^\/(?:ja\/)?koan\/([^/]+)\/?$/)?.[1];
  const key = fragment || path;
  if (pages.has(key)) return read(key);
  const hash = normalizeRoute(fragment);
  if (/^\d+$/.test(hash) && +hash >= 1 && +hash <= KOANS.length) {
    read(+hash);
    return;
  }
  const seek = normalizeRoute(new URLSearchParams(location.search).get("seek"));
  const route = [hash, seek].find(key => Object.hasOwn(ROUTE_KOANS, key));
  const match = route || closestRoute(hash || seek);
  if (match) read(route || "typo-" + match);
  else read(opening, true);
}

function openGuide() {
  motion?.stop();
  const paths = byId("paths");
  if (!paths.children.length) {
    for (const name of Object.keys(ROUTE_KOANS)) {
      const button = document.createElement("button");
      button.textContent = "#" + name;
      button.addEventListener("click", () => read(name));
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
  theme.title = dark ? t("Light mode", "ライトモード") : t("Dark mode", "ダークモード");
  view.title = plain ? t("Show illustrations", "挿絵を表示") : t("Text only", "文字のみ");
}

function toggleOption(option, on, off) {
  const value = root.dataset[option] === on ? off : on;
  root.dataset[option] = value;
  try { localStorage.setItem("claudflore-" + option, value); } catch {}
  syncOptions();
}

// Keep repeated phrases and quoted lines together on the small prints.
function indexOpening(art, text) {
  const opening = text.split("\n\n")[0];
  if (japanese) return JA.indexColumns(opening).join("\n");
  switch (art) {
    case "peony": return opening.replaceAll(", ", ",\n");
    case "tea": return opening.replace(/ (?=“|and |who )/g, "\n");
    case "infinity": return opening.replace(". ", ".\n");
    case "whale": return opening.replace("” ", "”\n");
    default: return opening;
  }
}

function readFromIndex(n) {
  read(n);
  if (library.open) library.close();
}

// Both shortcuts describe the same saved verse, even when the book is in another language.
function syncBookmarkPreview(n) {
  if (!n) return hideBookmarkPreview();
  if (bookmarkPreview.dataset.koan === String(n)) return;
  const { art, text } = pages.get(String(n));
  const reply = text.split("\n\n")[1] || "";
  bookmarkPreview.dataset.koan = n;
  bookmarkPreview.querySelector(".preview-seal").textContent = japanese ? JA.caseNumber(n) : number(n);
  bookmarkPreview.querySelector(".preview-opening").textContent = indexOpening(art, text);
  bookmarkPreview.querySelector("em").textContent = japanese ? JA.indexColumns(reply).join("\n") : reply;
  bookmarkPreview.querySelector("img").src = "assets/" + art + ".webp";
}

function hideBookmarkPreview() {
  clearTimeout(previewTimer);
  if (ribbonPress) {
    skipRibbonClick = ribbonPress.button;
    ribbonPress = null;
  }
  bookmarkPreview.hidden = true;
  bookmarkPreview.classList.remove("held");
  previewAnchor = null;
}

function placeBookmarkPreview() {
  if (!previewAnchor) return;
  const rect = previewAnchor.getBoundingClientRect();
  if (rect.bottom <= 0 || rect.top >= root.clientHeight) return hideBookmarkPreview();
  const above = previewAnchor === bookRibbon;
  const control = (above ? bookLink : browse).getBoundingClientRect();
  const edge = above ? root.clientHeight - control.top : control.bottom;
  bookmarkPreview.classList.toggle("above", above);
  // Give a thumb room above Book and below Index.
  const gap = bookmarkPreview.classList.contains("held") ? 18 : 4;
  bookmarkPreview.style.setProperty("--edge", edge + gap + "px");
  bookmarkPreview.style.setProperty("--center", rect.left + rect.width / 2 + "px");
}

function showBookmarkPreview(button) {
  clearTimeout(previewTimer);
  if (button.hidden || dialogOpen()) return;
  previewAnchor = button;
  bookmarkPreview.classList.toggle("held", !!ribbonPress);
  bookmarkPreview.hidden = false;
  placeBookmarkPreview();
}

// Leave a little time to cross the gap between the ribbon and the paper.
function leaveBookmarkPreview(event) {
  if (event.pointerType === "touch") return;
  clearTimeout(previewTimer);
  if (previewAnchor && !previewAnchor.matches(":focus-visible")) {
    previewTimer = setTimeout(hideBookmarkPreview, 220);
  }
}

// A tap keeps its native click. Only a hold or an interrupted press consumes it.
function startRibbonPress(event) {
  if (ribbonPress) hideBookmarkPreview();
  if (!event.isPrimary) return;
  skipRibbonClick = null;
  if (event.pointerType !== "touch") return;
  // Don't let the print time out halfway through a tap on it.
  if (bookmarkPreview.classList.contains("held")) clearTimeout(previewTimer);
  const button = event.target;
  if (!previewRibbons.includes(button)) return;
  hideBookmarkPreview();
  ribbonPress = { button, id: event.pointerId, x: event.clientX, y: event.clientY };
  previewTimer = setTimeout(() => {
    skipRibbonClick = button;
    showBookmarkPreview(button);
  }, 450);
}

function trackRibbonPress(event) {
  if (!ribbonPress && bookmarkPreview.classList.contains("held") && event.pointerType === "touch") {
    // Let the browser dispatch the tap before removing its target.
    clearTimeout(previewTimer);
    previewTimer = setTimeout(hideBookmarkPreview, 350);
    return;
  }
  if (ribbonPress?.id !== event.pointerId) return;
  const distance = Math.hypot(event.clientX - ribbonPress.x, event.clientY - ribbonPress.y);
  if (event.type === "pointercancel" || distance > 12) return hideBookmarkPreview();
  if (event.type !== "pointerup") return;
  ribbonPress = null;
  clearTimeout(previewTimer);
  // Leave the print in view briefly after the reader lifts their thumb.
  if (previewAnchor) previewTimer = setTimeout(hideBookmarkPreview, 3000);
}

document.addEventListener("pointerdown", startRibbonPress, { passive: true });
document.addEventListener("pointerup", trackRibbonPress);
document.addEventListener("pointercancel", trackRibbonPress);
document.addEventListener("click", event => {
  if (bookmarkPreview.classList.contains("held") && event.target !== skipRibbonClick) hideBookmarkPreview();
});
for (const button of previewRibbons) {
  button.addEventListener("pointermove", trackRibbonPress);
  // Safari can send a tap to the control underneath a lifted finger.
  button.addEventListener("touchend", event => {
    if (skipRibbonClick === button && event.cancelable) event.preventDefault();
  }, { passive: false });
  button.addEventListener("contextmenu", event => {
    if (event.pointerType === "touch" || ribbonPress?.button === button) event.preventDefault();
  });
  button.addEventListener("pointerenter", event => {
    if (event.pointerType === "touch" || event.buttons) return;
    if (previewAnchor && previewAnchor !== button) hideBookmarkPreview();
    clearTimeout(previewTimer);
    previewTimer = setTimeout(() => showBookmarkPreview(button), 190);
  });
  button.addEventListener("pointerleave", leaveBookmarkPreview);
  button.addEventListener("focus", () => {
    if (button.matches(":focus-visible")) showBookmarkPreview(button);
  });
  button.addEventListener("blur", () => {
    if (previewAnchor === button) hideBookmarkPreview();
  });
}
bookmarkPreview.addEventListener("pointerenter", event => {
  if (event.pointerType !== "touch") clearTimeout(previewTimer);
});
bookmarkPreview.addEventListener("pointerleave", leaveBookmarkPreview);
window.addEventListener("blur", hideBookmarkPreview);
window.addEventListener("resize", placeBookmarkPreview);
window.addEventListener("scroll", () => {
  if (ribbonPress || bookmarkPreview.classList.contains("held")) hideBookmarkPreview();
  else placeBookmarkPreview();
});

function readBookmarkedKoan(event) {
  if (event.currentTarget === skipRibbonClick && event.detail) return;
  hideBookmarkPreview();
  const n = bookmarkedKoan(bookmark);
  if (!n) return;
  readFromIndex(n);
  // On short screens the reader may have scrolled past the verse to reach Book.
  if (event.currentTarget === bookRibbon && window.scrollY > 0) {
    const main = document.querySelector("main");
    if (main.getBoundingClientRect().top < 0) main.scrollIntoView({ block: "start" });
  }
}

function openIndex() {
  motion?.stop();
  if (!entries.children.length) {
    KOANS.forEach(({ art }, index) => {
      const n = index + 1;
      const { text } = pages.get(String(n));
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.className = "index-open";
      const thumb = new Image(160, 80);
      thumb.className = "print";
      thumb.draggable = false;
      thumb.loading = "lazy";
      thumb.src = "assets/thumbs/" + art + ".webp";
      thumb.alt = "";
      const ordinal = document.createElement("button");
      ordinal.className = "index-number";
      ordinal.textContent = japanese ? JA.caseNumber(n) : number(n);
      ordinal.setAttribute("aria-label", bookmarkLabel(n));
      ordinal.addEventListener("click", () => toggleBookmark(n));
      const preview = document.createElement("span");
      preview.textContent = indexOpening(art, text);
      const label = japanese ? ordinal.textContent : "Koan " + ordinal.textContent;
      button.setAttribute("aria-label", label + " · " + text.split("\n\n")[0]);
      button.append(thumb, preview);
      button.addEventListener("click", () => readFromIndex(n));
      item.append(button, ordinal);
      entries.append(item);
    });
  }
  entries.querySelector("[aria-current]")?.removeAttribute("aria-current");
  const selected = entries.children[current - 1].firstChild;
  if (currentKey === String(current)) selected.setAttribute("aria-current", "true");
  library.showModal();
  syncBookmark();
  library.scrollTop = 0;
  resetAutoplay();
}

function copyAction() {
  return currentLink ? t("Copy link", "リンクをコピー") : t("Copy text", "本文をコピー");
}

async function copyCurrent() {
  const session = cardSession;
  const value = currentLink || currentText;
  const label = copyAction();
  try {
    await navigator.clipboard.writeText(value);
    if (cardSession !== session) return;
    clearTimeout(copyTimer);
    copyLabel.textContent = t("Copied!", "コピーしました");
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

function sendAction(session) {
  return session.file ? t("Share image", "画像を共有") : t("Copy image", "画像をコピー");
}

async function openPostcard() {
  motion?.stop();
  clearPostcard();
  const session = {};
  cardSession = session;
  const label = currentFolio;
  copyLabel.textContent = copyAction();
  cardStatus.textContent = t("Preparing postcard…", "絵はがきを準備中…");
  cardStatus.hidden = false;
  postcard.showModal();
  resetAutoplay();
  try {
    const blob = await makePostcard(artwork, label, currentText, lang, scene.dataset.art);
    if (cardSession !== session || !postcard.open) return;
    const slug = japanese ? "ja-" + (currentKey || "secret")
      : label.replace(/ \/ \d+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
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
      sendLabel.textContent = sendAction(session);
      send.hidden = false;
    }
  } catch {
    if (cardSession !== session || !postcard.open) return;
    cardStatus.textContent = location.protocol === "file:"
      ? t("Open claudflore.com to save an image, or use your browser’s Print command.", "画像を保存するには claudflore.com を開くか、ブラウザの印刷機能をお使いください。")
      : t("The postcard couldn’t load. Close this preview and try again.", "絵はがきを読み込めませんでした。プレビューを閉じて、もう一度お試しください。");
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
      if (cardSession === session) showCardFeedback(t("Image copied!", "画像をコピーしました"));
    }
  } catch (error) {
    if (error.name !== "AbortError" && cardSession === session) {
      showCardFeedback(t("Try saving the image instead", "画像の保存をお試しください"));
    }
  }
}

function showCardFeedback(message) {
  clearTimeout(cardSession.feedback);
  sendLabel.textContent = message;
  cardSession.feedback = setTimeout(() => {
    sendLabel.textContent = sendAction(cardSession);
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
  render(pickOne(EASTER_KOANS.longPress), t("Secret / Hold", "秘密 / 長押し"), "gate");
}

function revealStillnessMode() {
  document.body.classList.toggle("touch-stillness");
  render(EASTER_KOANS.stillness, t("Secret / Stillness", "秘密 / 静寂"), "cache");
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

// Let the print settle first. Tapping the dots or picture replays the hint.
artwork.addEventListener("load", () => playWake(1100));
syncOptions();
fromLocation();

const repoLink = byId("repoLink");
let repoTimer;
byId("repoCorner").addEventListener("click", () => {
  clearTimeout(repoTimer);
  repoLink.classList.add("revealed");
  repoTimer = setTimeout(() => repoLink.classList.remove("revealed"), 5000);
});

browse.addEventListener("click", openIndex);
for (const button of bookmarkShortcuts) button.addEventListener("click", readBookmarkedKoan);
byId("close").addEventListener("click", () => library.close());
library.addEventListener("click", event => {
  if (event.target === library && event.clientX < library.getBoundingClientRect().left) library.close();
});
library.addEventListener("close", resetAutoplay);
byId("guideClose").addEventListener("click", () => guide.close());
guide.addEventListener("close", resetAutoplay);
byId("share").addEventListener("click", openPostcard);
byId("dismiss").addEventListener("click", () => postcard.close());
// The index is a side panel with its own dismissal area.
for (const dialog of document.querySelectorAll("dialog:not(#library)")) {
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
  autoplay.title = playing ? t("Pause autoplay", "自動再生を一時停止") : t("Shuffle every 22 seconds", "22秒ごとにシャッフル");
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
    render(EASTER_KOANS.bloom, t("Secret / Bloom", "秘密 / 開花"), "bloom");
  }
});
koan.addEventListener("click", () => {
  if (registerTaps(unlockTapTimes, EASTER_SETTINGS.unlockTapWindowMs, EASTER_SETTINGS.unlockTapCount)) {
    render(pickOne(EASTER_KOANS.multiClick), t("Secret / Unlock", "秘密 / 解錠"), "edge");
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
  if (event.key === "Escape") hideBookmarkPreview();
  if (event.key === "Enter" && event.repeat && event.target.matches(".number-seal, .index-number")) event.preventDefault();
  if (dialogOpen() || event.altKey || event.metaKey || event.ctrlKey) return;
  konamiBuffer.push(event.key.length === 1 ? event.key.toLowerCase() : event.key);
  if (konamiBuffer.length > KONAMI_SEQUENCE.length) konamiBuffer.shift();
  if (KONAMI_SEQUENCE.every((key, i) => konamiBuffer[i] === key)) {
    konamiBuffer = [];
    render(EASTER_KOANS.konami, t("Secret / Pattern", "秘密 / 型"), "cloud");
  }
  if (event.key === "ArrowLeft") turnPage(-1);
  if (event.key === "ArrowRight") turnPage(1);
  if ((event.key === " " || event.key === "Enter") && !event.target.closest("button, a")) {
    event.preventDefault();
    show();
  }
});

document.addEventListener("touchstart", onTwoFingerStart, { passive: true });
document.addEventListener("touchmove", onTwoFingerMove, { passive: true });
document.addEventListener("touchend", onTwoFingerEnd);
document.addEventListener("touchcancel", () => { twoFingerStart = null; });
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    motion?.stop();
    hideBookmarkPreview();
  }
  resetAutoplay();
});
reducedMotion.addEventListener("change", () => {
  syncMotion();
  resetAutoplay();
});
window.addEventListener("hashchange", fromLocation);
