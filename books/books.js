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
  let down, shown, lastSwipe = 0;
  const nearby = new Map();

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

  function title(i) {
    const koan = KOANS[i];
    const useJapanese = current === "ja" || (japanese && current === "bilingual");
    const verse = useJapanese ? JA.verses[koan.art] : koan.text;
    return koanNumber(i + 1) + " · " + verse.split("\n")[0];
  }

  function navigationButton(n, label) {
    const button = document.createElement("button");
    button.setAttribute("aria-label", label);
    if (num === n) button.setAttribute("aria-current", "page");
    button.onclick = () => {
      if (contents.open) contents.close();
      show(current, n);
    };
    return button;
  }

  function openIndex() {
    turn.stop();
    down = null;
    const book = editions[current];
    id("jump").replaceChildren();
    for (const n of [1, 2, 3, book.pages - 1, book.pages]) {
      const label = caption(n, book);
      const button = navigationButton(n, label);
      button.textContent = label;
      if (n === 3 && num === 4) button.setAttribute("aria-current", "page");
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
    contents.showModal();
    const active = plates.querySelector("[aria-current]");
    plates.scrollTop = active ? active.offsetTop - plates.offsetTop - (plates.clientHeight - active.offsetHeight) / 2 : 0;
  }

  // Hit areas are measured from the same plates and seals as the PDF links.
  function indexLinks(book) {
    function hotspot(cell, target, label) {
      const link = navigationButton(target, label);
      link.title = label;
      const pct = n => n * 100 + "%";
      Object.assign(link.style, { top: pct(cell.y), left: pct(cell.x), width: pct(cell.w), height: pct(cell.h) });
      links.append(link);
    }
    for (const cell of book.index) {
      if (cell.page === num) hotspot(cell, book.first + cell.n - 1, title(cell.n - 1));
    }
    const seal = book.seals.find(cell => cell.page === num);
    if (seal) {
      const target = book.index.find(cell => cell.n === seal.n);
      hotspot(seal, target.page, t("Back to the illustrated index", "絵入りの目次に戻る"));
    }
  }

  function describePage(book, name) {
    const k = KOANS[num - book.first];
    page.lang = (k || num === 1) && current !== "bilingual" ? current : document.documentElement.lang;
    if (!k) {
      page.alt = num === 1 ? covers[current] : labels[current] + t(" edition · ", "版 · ") + name;
      return;
    }
    const en = ["Koan " + two(num - book.first + 1) + ".", k.text, illustrations[k.art]];
    const ja = [JA.caseNumber(num - book.first + 1), JA.verses[k.art], JA.illustrations[k.art]];
    const useJapanese = current === "ja" || (japanese && current === "bilingual");
    const lines = useJapanese ? ja : en;
    if (current === "bilingual") lines.push(useJapanese ? k.text : JA.verses[k.art]);
    page.alt = lines.join(" ");
  }

  function error() {
    turn.stop();
    nearby.clear();
    volume.hidden = true;
    id("fallback").hidden = false;
    id("failure").hidden = false;
  }

  async function show(edition, n, gesture) {
    if (!editions) return;
    down = null;
    if (!gesture) turn.stop();
    const book = editions[edition];
    const ticket = ++request;
    current = edition;
    num = Math.max(1, Math.min(book.pages, n));
    const name = caption(num, book);
    const hash = "#" + edition + "/" + num;
    if (location.hash !== hash) history.replaceState(null, "", hash);
    document.title = "Claudflore · " + labels[current] + " · " + name;
    for (const button of choices) button.setAttribute("aria-pressed", String(button.dataset.edition === edition));
    id("prev").disabled = num === 1;
    id("next").disabled = num === book.pages;
    id("caption").textContent = name;
    id("folio").textContent = two(num) + " / " + book.pages;
    id("index").setAttribute("aria-label", t(
      name + ", page " + num + " of " + book.pages + ". Open index",
      name + "、全" + book.pages + "ページ中" + num + "ページ。目次を開く"
    ));
    save.download = "claudflore-" + edition + ".pdf";
    save.href = "files/" + save.download;
    const size = (book.bytes / 1000000).toFixed(1) + " MB";
    id("size").textContent = size;
    save.title = t("Download " + labels[edition] + " PDF", labels[edition] + "版のPDFを保存") + " (" + size + ")";

    const image = illustration(edition, num);
    links.replaceChildren();
    volume.setAttribute("aria-busy", "true");
    try {
      await image.decode();
    } catch {
      if (ticket === request) error();
      return;
    }
    // Swiping quickly can finish requests in a different order.
    if (ticket !== request) return;
    if (gesture && shown?.edition === edition && Math.abs(num - shown.num) === 1 && !contents.open && !volume.hidden) {
      turn.settle({ from: shown.image, to: image, dir: num - shown.num, tilt: gesture.tilt },
        gesture.progress || 0);
    } else turn.stop();
    shown = { edition, num, image };
    id("fallback").hidden = true;
    page.src = image.src;
    describePage(book, name);
    indexLinks(book);
    volume.setAttribute("aria-busy", "false");
    volume.hidden = false;
    // Keep the two neighboring sheets ready for a drag in either direction.
    const keep = [image];
    if (num > 1) keep.push(illustration(edition, num - 1));
    if (num < book.pages) keep.push(illustration(edition, num + 1));
    for (const [src, neighbor] of nearby) {
      if (!keep.includes(neighbor)) nearby.delete(src);
    }
  }

  function step(d, gesture = { tilt: 1 }) {
    if (!editions || num + d < 1 || num + d > editions[current].pages) return;
    show(current, num + d, gesture);
  }

  function fromLocation() {
    if (!editions) return;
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

  function direction(x) {
    const box = volume.getBoundingClientRect();
    if (num === 1) return 1;
    if (num === editions[current].pages) return -1;
    return x < box.left + .4 * box.width ? -1 : 1;
  }

  function corner(y, box) {
    return y < box.top + box.height * .4 ? -1 : 1;
  }

  function cancelDrag() {
    if (down?.dir) turn.stop();
    down = null;
  }

  volume.onpointermove = event => {
    if (event.pointerType === "mouse") {
      volume.style.cursor = direction(event.clientX) > 0 ? "e-resize" : "w-resize";
      // The button may have been released outside the page before capture.
      if (down && !(event.buttons & 1)) return cancelDrag();
    }
    if (!down || event.pointerId !== down.id || !shown || shown.num !== num || shown.edition !== current) return;
    const dx = event.clientX - down.x;
    if (!down.dir) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < 1.4 * Math.abs(event.clientY - down.y)) return;
      const dir = dx < 0 ? 1 : -1;
      if (num + dir < 1 || num + dir > editions[current].pages) return;
      down.dir = dir;
      down.from = shown.image;
      down.to = illustration(current, num + dir);
      volume.setPointerCapture(event.pointerId);
      turn.stop();
    }
    if (down.to.complete && down.to.naturalWidth) {
      down.progress = Math.max(0, Math.min(.99, -down.dir * dx / down.width));
      turn.paint(down, down.progress);
    }
  };
  volume.onpointercancel = cancelDrag;
  volume.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return cancelDrag();
    lastSwipe = 0;
    const box = volume.getBoundingClientRect();
    down = { id: event.pointerId, x: event.clientX, y: event.clientY, width: box.width,
      tilt: corner(event.clientY, box) };
  };
  volume.onpointerup = event => {
    if (!down || down.id !== event.pointerId) return;
    const drag = down;
    down = null;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    const dir = dx < 0 ? 1 : -1;
    if (!drag.dir && Math.abs(dx) < 38) return;
    lastSwipe = performance.now();
    if (Math.abs(dx) >= 38 && Math.abs(dx) >= Math.abs(dy) * 1.4 && (!drag.dir || drag.dir === dir)) {
      step(dir, drag);
    } else if (drag.progress) {
      turn.settle(drag, drag.progress, 0);
    } else if (drag.dir) turn.stop();
  };
  volume.addEventListener("click", event => {
    if (lastSwipe && performance.now() - lastSwipe < 330 && event.detail) {
      event.stopPropagation();
      event.preventDefault();
      return;
    }
    if (!event.target.closest("button")) {
      step(direction(event.clientX), { tilt: corner(event.clientY, volume.getBoundingClientRect()) });
    }
  }, true);
  document.addEventListener("keydown", event => {
    if (!editions || contents.open || event.metaKey || event.altKey || event.ctrlKey) return;
    switch (event.key) {
      case "ArrowLeft": case "PageUp": step(-1); break;
      case "ArrowRight": case "PageDown": step(1); break;
      case "Home": show(current, 1); break;
      case "End": show(current, editions[current].pages); break;
      case "i": openIndex(); break;
      default: return;
    }
    event.preventDefault();
  });
  window.addEventListener("hashchange", fromLocation);
  start();
})();
