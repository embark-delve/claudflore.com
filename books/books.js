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
  let down, lastSwipe = 0;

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
    volume.hidden = true;
    id("fallback").hidden = false;
    id("failure").hidden = false;
  }

  async function show(edition, n) {
    if (!editions) return;
    const book = editions[edition];
    const ticket = ++request;
    const oldNum = num, oldEdition = current;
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

    const pageSource = p => "pages/" + edition + "/" + p + ".webp";
    const image = new Image();
    links.replaceChildren();
    volume.setAttribute("aria-busy", "true");
    image.src = pageSource(num);
    try {
      await image.decode();
    } catch {
      if (ticket === request) error();
      return;
    }
    // Swiping quickly can finish requests in a different order.
    if (ticket !== request) return;
    id("fallback").hidden = true;
    page.src = image.src;
    describePage(book, name);
    indexLinks(book);
    volume.setAttribute("aria-busy", "false");
    volume.hidden = false;
    if (num !== oldNum && edition === oldEdition && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      page.getAnimations().forEach(animation => animation.cancel());
      page.animate([{ opacity: .2, transform: "translateX(" + (num > oldNum ? 6 : -6) + "px)" }, { opacity: 1, transform: "none" }],
        { duration: 230, easing: "ease-out" });
    }
    if (num < book.pages) new Image().src = pageSource(num + 1);
  }

  function step(d) {
    if (!editions || num + d < 1 || num + d > editions[current].pages) return;
    show(current, num + d);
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

  volume.onpointermove = event => {
    if (event.pointerType === "mouse") volume.style.cursor = direction(event.clientX) > 0 ? "e-resize" : "w-resize";
  };
  volume.onpointerdown = event => { down = event.isPrimary ? [event.clientX, event.clientY] : null; };
  volume.onpointercancel = () => { down = null; };
  volume.onpointerup = event => {
    if (!down) return;
    const dx = event.clientX - down[0], dy = event.clientY - down[1];
    down = null;
    if (Math.abs(dx) < 38 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    lastSwipe = performance.now();
    step(dx < 0 ? 1 : -1);
  };
  volume.addEventListener("click", event => {
    if (lastSwipe && performance.now() - lastSwipe < 330 && event.detail) {
      event.stopPropagation();
      event.preventDefault();
      return;
    }
    if (!event.target.closest("button")) step(direction(event.clientX));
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
