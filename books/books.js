(() => {
  const id = value => document.getElementById(value);
  const japanese = new URLSearchParams(location.search).get("lang") === "ja";
  const t = (en, ja) => japanese ? ja : en;
  if (japanese) {
    document.documentElement.lang = "ja";
    for (const node of document.querySelectorAll("[data-ja]")) node.textContent = node.dataset.ja;
    for (const node of document.querySelectorAll("[data-ja-label]")) node.setAttribute("aria-label", node.dataset.jaLabel);
    for (const node of document.querySelectorAll("[data-ja-title]")) node.title = node.dataset.jaTitle;
  }
  const reader = document.querySelector(".wordmark");
  if (location.protocol === "file:") {
    reader.href = t("../index.html", "../index.html?lang=ja");
    return;
  }
  reader.href = t("/", "/ja/");
  // Return to the page that opened the book, including after switching editions.
  if (document.referrer) {
    const from = new URL(document.referrer);
    if (from.origin === location.origin && /^\/(ja\/)?koan\/[\w-]+\/$/.test(from.pathname)) {
      reader.href = from.pathname;
    }
  }

  const choices = document.querySelectorAll("[data-edition]");
  const volume = id("volume"), page = id("page"), links = id("links");
  const facing = id("facing"), endpaper = id("endpaper");
  const desktop = matchMedia("(min-width: 860px) and (min-height: 540px)");
  // Page navigation remains usable if the optional drawing script fails to load.
  const turn = window.createPageTurn?.(id("turn")) ?? { paint() {}, settle() {}, stop() {} };
  const contents = id("contents"), plates = id("plates"), save = id("download");
  const labels = { bilingual: t("Bilingual", "日英対訳"), en: t("English", "英語"), ja: t("Japanese", "日本語") };
  const covers = {
    bilingual: "Claudflore · Forty-two koans · 四十二の公案. " + t(illustrations.bloom, JA.illustrations.bloom),
    en: "Claudflore · Forty-two koans. " + illustrations.quill,
    ja: "Claudflore · 四十二の公案。" + JA.illustrations.reflection
  };
  const two = n => String(n).padStart(2, "0");
  const koanNumber = n => t("Koan " + two(n), JA.caseNumber(n));
  let editions, current = "bilingual", num = 1, request = 0;
  let down, reading, shown, suppressClick = false;
  const nearby = new Map();

  // Keep the PDF's exact page number for links and resizing. A blank endpaper
  // (0) pairs the two index pages and all 21 pairs of koans. Null is off-book.
  function layout(edition, n) {
    const { pages } = editions[edition];
    const wide = desktop.matches;
    let sides = [n];
    if (wide) {
      if (n === 1) sides = [null, 1];
      else if (n === 2) sides = [0, 2];
      else if (n === pages - 1) sides = [n, 0];
      else if (n === pages) sides = [n, null];
      else sides = n % 2 ? [n, n + 1] : [n - 1, n];
    }
    const numbers = sides.filter(Boolean);
    return { edition, wide, sides, first: numbers[0], last: numbers.at(-1),
      spread: wide && !sides.includes(null), rtl: wide && edition === "ja" };
  }

  function adjacent(view, dir) {
    const n = dir > 0 ? view.last + 1 : view.first - 1;
    if (n >= 1 && n <= editions[view.edition].pages) return layout(view.edition, n);
  }

  function load(view) {
    return view.sides.map(n => {
      if (n === null) return null;
      if (n === 0) return endpaper;
      return illustration(view.edition, n);
    });
  }

  function sheet(from, to, tilt) {
    return {
      from: illustration(from.edition, from.first), to: illustration(to.edition, to.first),
      before: from.images, after: to.images, pair: from.wide, rtl: from.rtl,
      dir: Math.sign(to.first - from.first), tilt
    };
  }

  function illustration(edition, n) {
    const src = "pages/" + edition + "/" + n + ".webp";
    if (!nearby.has(src)) {
      const image = new Image();
      image.src = src;
      nearby.set(src, image);
    }
    return nearby.get(src);
  }

  function caption(n, book) {
    if (n === 1) return t("Cover", "表紙");
    if (n === 2) return t("Dedication", "献辞");
    if (n < book.first) return t("Index", "目次");
    if (n === book.pages) return t("Back cover", "裏表紙");
    if (n === book.pages - 1) return t("Colophon", "奥付");
    return koanNumber(n - book.first + 1);
  }

  // One ribbon for all three editions. Turning a page never moves it.
  const bookmarkKey = "claudflore-bookmark";
  const bookmark = id("bookmark"), ribbon = id("ribbon");
  const card = id("bookmarkCard"), note = id("bookmarkNote");
  let mark, noteTimer;

  function readBookmark() {
    try {
      const saved = JSON.parse(localStorage.getItem(bookmarkKey));
      if (typeof saved?.edition === "string" && Object.hasOwn(labels, saved.edition) &&
          Number.isInteger(saved.page) && saved.page >= 1 && saved.page <= editions[saved.edition].pages) {
        return saved;
      }
    } catch { /* Storage can be unavailable, or the saved value corrupt. */ }
    return null;
  }

  function markedHere() {
    return mark && mark.edition === current && reading.sides.includes(mark.page);
  }

  function updateRibbon() {
    const here = markedHere();
    ribbon.classList.toggle("here", !!here);
    ribbon.classList.toggle("away", !!mark && !here);
    ribbon.removeAttribute("aria-expanded");
    ribbon.removeAttribute("aria-controls");
    let label = t("Save my place", "ここにしおりを挟む");
    if (here) label = t("Remove bookmark", "しおりを外す");
    else if (mark) {
      const name = caption(mark.page, editions[mark.edition]);
      label = t("Bookmark", "しおり") + " · " + name + " · " + labels[mark.edition];
      ribbon.setAttribute("aria-expanded", "false");
      ribbon.setAttribute("aria-controls", "bookmarkCard");
    }
    ribbon.setAttribute("aria-label", label);
    ribbon.title = label + " (B)";
  }

  function closeBookmark() {
    if (!card.hidden) {
      if (card.contains(document.activeElement)) ribbon.focus({ preventScroll: true });
      card.hidden = true;
      ribbon.setAttribute("aria-expanded", "false");
    }
    clearTimeout(noteTimer);
    note.textContent = "";
  }

  function setBookmark(next) {
    closeBookmark();
    let message = !next ? t("Bookmark removed", "しおりを外しました")
      : mark ? t("Bookmark moved", "しおりを移しました") : t("Place saved", "しおりを挟みました");
    try {
      if (next) localStorage.setItem(bookmarkKey, JSON.stringify(next));
      else localStorage.removeItem(bookmarkKey);
    } catch {
      message = next ? t("Saved for this visit", "今回のみ保存しました")
        : t("Removed for this visit", "今回のみ外しました");
    }
    mark = next;
    updateRibbon();
    note.textContent = message + (next ? " · " + caption(next.page, editions[next.edition]) : "");
    noteTimer = setTimeout(() => { note.textContent = ""; }, 2400);
  }

  function savePlace() {
    setBookmark({ edition: current, page: num });
  }

  bookmark.onpointerdown = event => event.stopPropagation();
  ribbon.onclick = () => {
    if (!mark) return savePlace();
    if (markedHere()) return setBookmark(null);
    if (!card.hidden) return closeBookmark();
    const book = editions[mark.edition];
    const art = KOANS[mark.page - book.first]?.art || "bloom";
    id("bookmarkPrint").src = "../assets/thumbs/" + art + ".webp";
    id("bookmarkName").textContent = caption(mark.page, book);
    id("bookmarkEdition").textContent = labels[mark.edition] + " · " + t("p. " + mark.page, mark.page + "頁");
    card.hidden = false;
    ribbon.setAttribute("aria-expanded", "true");
    id("bookmarkGo").focus({ preventScroll: true });
  };
  id("bookmarkGo").onclick = () => show(mark.edition, mark.page);
  id("bookmarkMove").onclick = savePlace;
  id("bookmarkRemove").onclick = () => setBookmark(null);
  for (const type of ["click", "focusin"]) {
    document.addEventListener(type, event => {
      if (!card.hidden && !bookmark.contains(event.target)) closeBookmark();
    });
  }
  window.addEventListener("storage", event => {
    if (!reading || (event.key !== bookmarkKey && event.key !== null)) return;
    closeBookmark();
    mark = readBookmark();
    updateRibbon();
    if (contents.open) markCurrentPages();
  });

  function title(i) {
    const koan = KOANS[i];
    const useJapanese = current === "ja" || (japanese && current === "bilingual");
    const verse = useJapanese ? JA.verses[koan.art] : koan.text;
    return koanNumber(i + 1) + " · " + verse.split("\n")[0];
  }

  function navigationButton(n, label) {
    const button = document.createElement("button");
    button.setAttribute("aria-label", label);
    button.onclick = () => {
      if (contents.open) contents.close();
      show(current, n);
    };
    return button;
  }

  function openIndex() {
    closeBookmark();
    turn.stop();
    down = null;
    const book = editions[current];
    id("jump").replaceChildren();
    for (const n of [1, 2, 3, book.pages - 1, book.pages]) {
      const label = caption(n, book);
      const button = navigationButton(n, label);
      button.textContent = label;
      if (reading.sides.includes(n) || (n === 3 && num === 4)) button.setAttribute("aria-current", "page");
      id("jump").append(button);
    }
    plates.replaceChildren();
    plates.dir = current === "ja" ? "rtl" : "ltr";
    KOANS.forEach((koan, i) => {
      const item = document.createElement("li");
      const button = navigationButton(book.first + i, title(i));
      const image = new Image(160, 80);
      image.src = "../assets/thumbs/" + koan.art + ".webp";
      image.alt = "";
      const number = document.createElement("span");
      number.textContent = two(i + 1);
      button.append(number, image);
      item.append(button);
      plates.append(item);
    });
    markCurrentPages();
    contents.showModal();
    const active = plates.children[num - book.first]?.firstElementChild;
    plates.scrollTop = active ? active.offsetTop - plates.offsetTop - (plates.clientHeight - active.offsetHeight) / 2 : 0;
  }

  function markCurrentPages() {
    for (const button of plates.querySelectorAll(".bookmarked")) {
      button.classList.remove("bookmarked");
      button.removeAttribute("aria-description");
    }
    if (mark?.edition === current) {
      const button = plates.children[mark.page - editions[current].first]?.firstElementChild;
      button?.classList.add("bookmarked");
      button?.setAttribute("aria-description", t("Bookmarked", "しおりのあるページ"));
    }
    for (const button of plates.querySelectorAll("[aria-current]")) button.removeAttribute("aria-current");
    for (const n of reading.sides) {
      const item = plates.children[n - editions[current].first];
      item?.firstElementChild.setAttribute("aria-current", "page");
    }
  }

  // Hit areas are measured from the same plates and seals as the PDF links.
  function indexLinks(book, view) {
    function hotspot(cell, target, label) {
      const link = navigationButton(target, label);
      link.title = label;
      const pct = n => n * 100 + "%";
      const count = view.spread ? 2 : 1;
      const rightPage = view.rtl ? view.first : view.last;
      const side = view.spread && cell.page === rightPage ? 1 : 0;
      Object.assign(link.style, { top: pct(cell.y), left: pct((side + cell.x) / count),
        width: pct(cell.w / count), height: pct(cell.h) });
      links.append(link);
    }
    for (const cell of book.index) {
      if (view.sides.includes(cell.page)) hotspot(cell, book.first + cell.n - 1, title(cell.n - 1));
    }
    for (const seal of book.seals) {
      if (!view.sides.includes(seal.page)) continue;
      const target = book.index.find(cell => cell.n === seal.n);
      const prefix = view.spread ? koanNumber(seal.n) + " · " : "";
      hotspot(seal, target.page, prefix + t("Back to the illustrated index", "絵入りの目次に戻る"));
    }
  }

  function displayPage(node, image, book, n) {
    node.src = image.src;
    const k = KOANS[n - book.first];
    node.lang = (k || n === 1) && current !== "bilingual" ? current : document.documentElement.lang;
    if (!k) {
      node.alt = n === 1 ? covers[current] : labels[current] + t(" edition · ", "版 · ") + caption(n, book);
      return;
    }
    const en = ["Koan " + two(n - book.first + 1) + ".", k.text, illustrations[k.art]];
    const ja = [JA.caseNumber(n - book.first + 1), JA.verses[k.art], JA.illustrations[k.art]];
    const useJapanese = current === "ja" || (japanese && current === "bilingual");
    const lines = useJapanese ? ja : en;
    if (current === "bilingual") lines.push(useJapanese ? k.text : JA.verses[k.art]);
    node.alt = lines.join(" ");
  }

  function error() {
    turn.stop();
    nearby.clear();
    volume.hidden = true;
    id("fallback").hidden = false;
    id("failure").hidden = false;
  }

  function updateNavigation(view, book) {
    const { first, last, rtl } = view;
    const range = first !== last;
    const start = first - book.first + 1, end = last - book.first + 1;
    const name = range && start > 0
      ? t("Koans " + two(start) + "–" + two(end), JA.caseNumber(start) + "・" + JA.caseNumber(end))
      : caption(first, book);
    const folio = range ? two(first) + "–" + two(last) : two(first);
    document.title = "Claudflore · " + labels[current] + " · " + name;
    const footer = document.querySelector("footer");
    footer.classList.toggle("wide", view.wide);
    footer.classList.toggle("rtl", rtl);
    const prev = id("prev"), next = id("next");
    prev.disabled = first === 1;
    next.disabled = last === book.pages;
    prev.setAttribute("aria-keyshortcuts", rtl ? "ArrowRight PageUp" : "ArrowLeft PageUp");
    next.setAttribute("aria-keyshortcuts", rtl ? "ArrowLeft PageDown" : "ArrowRight PageDown");
    prev.title = prev.getAttribute("aria-label") + (rtl ? " (→)" : " (←)");
    next.title = next.getAttribute("aria-label") + (rtl ? " (←)" : " (→)");
    id("caption").textContent = name;
    id("folio").textContent = folio + " / " + book.pages;
    id("index").setAttribute("aria-label", t(
      name + (range ? ", pages " : ", page ") + folio + " of " + book.pages + ". Open index",
      name + "、全" + book.pages + "ページ中" + folio + "ページ。目次を開く"
    ));
  }

  async function show(edition, n, gesture) {
    if (!editions) return;
    closeBookmark();
    ribbon.disabled = true;
    down = null;
    if (!gesture) turn.stop();
    const book = editions[edition];
    const ticket = ++request;
    current = edition;
    num = Math.max(1, Math.min(book.pages, n));
    const view = layout(edition, num);
    reading = view;
    if (contents.open) markCurrentPages();
    const hash = "#" + edition + "/" + num;
    if (location.hash !== hash) history.replaceState(null, "", hash);
    for (const button of choices) button.setAttribute("aria-pressed", String(button.dataset.edition === edition));
    updateNavigation(view, book);
    save.download = "claudflore-" + edition + ".pdf";
    save.href = "files/" + save.download;
    const size = (book.bytes / 1000000).toFixed(1) + " MB";
    id("size").textContent = size;
    save.title = t("Download " + labels[edition] + " PDF", labels[edition] + "版のPDFを保存") + " (" + size + ")";

    view.images = load(view);
    links.replaceChildren();
    volume.setAttribute("aria-busy", "true");
    try {
      await Promise.all(view.images.filter(Boolean).map(image => image.decode()));
    } catch {
      if (ticket === request) error();
      return;
    }
    // Swiping quickly can finish requests in a different order.
    if (ticket !== request) return;
    volume.classList.toggle("wide", view.wide);
    volume.classList.toggle("spread", view.spread);
    volume.classList.toggle("liner-first", view.sides[0] === 0);
    volume.classList.toggle("rtl", view.rtl);
    endpaper.hidden = !view.sides.includes(0);
    facing.hidden = view.first === view.last;
    displayPage(page, illustration(edition, view.first), book, view.first);
    if (!facing.hidden) displayPage(facing, view.images[1], book, view.last);
    if (gesture && shown?.edition === edition && shown.wide === view.wide && !contents.open && !volume.hidden &&
        (shown.last + 1 === view.first || shown.first - 1 === view.last)) {
      turn.settle(sheet(shown, view, gesture.tilt), gesture.progress || 0, 1, gesture.velocity);
    } else turn.stop();
    shown = view;
    id("fallback").hidden = true;
    indexLinks(book, view);
    volume.setAttribute("aria-busy", "false");
    volume.hidden = false;
    updateRibbon();
    ribbon.disabled = false;
    // Keep the two neighboring sheets ready for a drag in either direction.
    const keep = [...view.images];
    for (const dir of [-1, 1]) {
      const neighbor = adjacent(view, dir);
      if (neighbor) keep.push(...load(neighbor));
    }
    for (const [src, neighbor] of nearby) {
      if (!keep.includes(neighbor)) nearby.delete(src);
    }
  }

  function step(d, gesture = { tilt: 1 }) {
    if (!reading) return;
    const next = adjacent(reading, d);
    if (next) show(current, next.first, gesture);
  }

  function fromLocation() {
    if (!editions) return;
    if (!location.hash && mark) return show(mark.edition, mark.page);
    const [key, leaf] = location.hash.slice(1).split("/");
    const edition = Object.hasOwn(labels, key) ? key : "bilingual";
    const n = Number(key);
    const byKoan = Number.isInteger(n) && n >= 1 && n <= KOANS.length;
    const pageNo = byKoan ? editions[edition].first + n - 1 : /^\d+$/.test(leaf) ? Number(leaf) : 1;
    show(edition, pageNo);
  }

  async function start() {
    id("fallback").hidden = true;
    try {
      const response = await fetch("editions.json");
      if (!response.ok) throw Error("Unavailable");
      editions = await response.json();
      mark = readBookmark();
      document.body.classList.remove("fallback");
      fromLocation();
    } catch {
      error();
    }
  }

  id("retry").onclick = start;
  for (const choice of choices) choice.onclick = () => show(choice.dataset.edition, num);
  id("prev").onclick = () => step(-1);
  id("next").onclick = () => step(1);
  id("index").onclick = openIndex;
  id("close").onclick = () => contents.close();
  contents.onclick = event => {
    if (event.target !== contents) return;
    const r = contents.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) contents.close();
  };

  function binding() {
    return reading?.rtl ? -1 : 1;
  }

  function direction(x) {
    const box = volume.getBoundingClientRect();
    if (num === 1) return 1;
    if (num === editions[current].pages) return -1;
    return binding() * (x < box.left + (reading.spread ? .5 : .4) * box.width ? -1 : 1);
  }

  function corner(y, box) {
    return y < box.top + box.height * .4 ? -1 : 1;
  }

  const grip = 8;
  function startsDrag(dx, dy) {
    // Short moves should be mostly horizontal. Give a deliberate pull
    // from a corner more room to travel diagonally across the book.
    const x = Math.abs(dx), y = Math.abs(dy);
    return x >= grip && (x >= 1.4 * y || (x >= 32 && x >= .5 * y));
  }

  function release(event) {
    if (!down || event.pointerId !== down.id) return;
    // Touch capture can move from a child image to the volume mid-drag.
    if (event.type === "lostpointercapture" && event.target !== volume) return;
    const drag = down;
    down = null;
    // Lost capture and some mouse-up events report the original position
    // or no coordinates. Never rewind the page we just drew from that data.
    const up = event.type === "pointerup";
    const dx = up ? event.clientX - drag.x : 0;
    const dy = up ? event.clientY - drag.y : 0;
    if (!drag.dir) {
      if (!up || Math.max(Math.abs(dx), Math.abs(dy)) < grip) return;
      suppressClick = true;
      if (!startsDrag(dx, dy)) return;
      drag.dir = dx < 0 ? binding() : -binding();
    }
    suppressClick = true;
    const distance = Math.max(drag.distance, -binding() * drag.dir * dx);
    const elapsed = Math.max(0, event.timeStamp - drag.time);
    const speed = drag.after ? drag.speed * Math.exp(-elapsed / 60) : distance / Math.max(40, elapsed);
    // Let a flick coast for another 50 ms. Limit the contribution of speed
    // so a few pixels of movement during a tap cannot turn a page.
    const coast = Math.min(.25 * drag.threshold, Math.max(0, speed) * 50);
    drag.velocity = speed / drag.travel;
    if (drag.committed || distance + coast >= drag.threshold) {
      step(drag.dir, drag);
    } else if (drag.progress) {
      turn.settle(drag, drag.progress, 0, drag.velocity);
    } else if (drag.after) turn.stop();
  }

  volume.onpointermove = event => {
    if (event.pointerType === "mouse") {
      volume.style.cursor = binding() * direction(event.clientX) > 0 ? "e-resize" : "w-resize";
      if (down && !(event.buttons & 1)) return release(event);
    }
    if (!down || event.pointerId !== down.id || !shown || shown !== reading) return;
    const dx = event.clientX - down.x;
    const dir = dx < 0 ? binding() : -binding();
    if (!down.dir && !startsDrag(dx, event.clientY - down.y)) return;
    // A small initial wobble must not lock the rest of a swipe backwards.
    if (!down.dir || (dir !== down.dir && Math.abs(dx) >= grip)) {
      suppressClick = true;
      const target = adjacent(shown, dir);
      turn.stop();
      down.progress = down.distance = down.speed = 0;
      down.committed = false;
      if (!target) {
        down.dir = 0;
        return;
      }
      target.images = load(target);
      if (!down.dir) volume.setPointerCapture(event.pointerId);
      Object.assign(down, sheet(shown, target, down.tilt));
      // Covers move between the center and the opposite outer edge.
      if (shown.wide) down.travel = down.leaf * (shown.spread && target.spread ? 2 : 1.5);
    }
    const distance = Math.max(0, -binding() * down.dir * dx);
    const dt = event.timeStamp - down.time;
    if (dt > 0) {
      const speed = (distance - down.distance) / dt;
      down.speed += (speed - down.speed) * (1 - Math.exp(-dt / 40));
    }
    down.time = event.timeStamp;
    down.distance = distance;
    // After a committed pull, a small drift back should not cancel it.
    down.committed = distance >= down.threshold * (down.committed ? .5 : 1);
    if (down.after.every(img => !img || (img.complete && img.naturalWidth))) {
      down.progress = Math.min(1, distance / down.travel);
      turn.paint(down, down.progress);
    }
  };
  volume.onpointercancel = volume.onlostpointercapture = volume.onpointerup = release;
  volume.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick = false;
    const box = volume.getBoundingClientRect();
    const leaf = reading?.spread ? box.width / 2 : box.width;
    down = { id: event.pointerId, x: event.clientX, y: event.clientY, tilt: corner(event.clientY, box),
      time: event.timeStamp, speed: 0, distance: 0, leaf, travel: box.width, threshold: Math.min(34, .14 * leaf) };
  };
  volume.addEventListener("click", event => {
    if (event.target.closest("#bookmark")) return;
    const button = event.target.closest("button");
    // A swipe can generate a late click on the opposite page. Wait for
    // a fresh press, but keep keyboard activation of the index available.
    if (suppressClick && !(button && event.detail === 0)) {
      event.stopPropagation();
      event.preventDefault();
      return;
    }
    if (!button) {
      if (!card.hidden) return closeBookmark();
      step(direction(event.clientX), { tilt: corner(event.clientY, volume.getBoundingClientRect()) });
    }
  }, true);
  document.addEventListener("keydown", event => {
    if (!editions || contents.open || event.metaKey || event.altKey || event.ctrlKey) return;
    switch (event.key) {
      case "ArrowLeft": step(-binding()); break;
      case "ArrowRight": step(binding()); break;
      case "PageUp": step(-1); break;
      case "PageDown": step(1); break;
      case "Home": show(current, 1); break;
      case "End": show(current, editions[current].pages); break;
      case "i": openIndex(); break;
      case "b": if (!event.repeat) ribbon.click(); break;
      case "Escape":
        if (card.hidden && !note.textContent) return;
        closeBookmark();
        break;
      default: return;
    }
    event.preventDefault();
  });
  window.addEventListener("hashchange", fromLocation);
  desktop.addEventListener("change", () => show(current, num));
  start();
})();
