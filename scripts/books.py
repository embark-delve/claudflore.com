"""Set the three pocket editions from the website's verses, type and artwork.

Run python scripts/books.py with Node, ReportLab, Pillow, fonttools, brotli
and Poppler's pdftoppm. Commit the exported books alongside the website.
"""
import io
import json
from pathlib import Path
import subprocess
import tempfile

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image
from reportlab import rl_config
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont as PDFont
from reportlab.pdfgen.canvas import Canvas

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
BOOKS = ROOT / "books"
OUTPUT = BOOKS / "files"
W, H = 288, 432  # 4 x 6 in
PAPER, INK, REPLY, RED, SOFT, RULE = (
    "#faf8f2", "#25241f", "#49473f", "#c43a1e", "#696354", "#cfc5b1"
)
ROMAN, ITALIC, TITLE = "Newsreader", "NewsreaderItalic", "NewsreaderDisplay"
JA, VERT = "Shippori", "ShipporiVertical"
EDITIONS = {"bilingual": "Forty-two koans  /  四十二の公案",
            "en": "Forty-two koans", "ja": "四十二の公案"}
rl_config.useA85 = 0


def load_koans():
    # Use the same line divisions, case numbers, and painting-specific
    # anchor points as the postcards. Do not maintain a second translation.
    script = r"""
    const {edition} = require('./assets/koans.js'), ja = require('./assets/ja.js');
    const en = edition(), jp = edition(ja);
    const {englishPlacement} = require('./assets/postcard.js');
    const data = [...en.pages].filter(([key, p]) => p.n).map(([key, {n,text,art}]) => {
        const poem = jp.pages.get(key).text;
        return {n, text, art, poem, seal:ja.caseNumber(n), anchors:englishPlacement(art).slice(0,4),
            columns:poem.split('\n\n').map(p => ja.columns(p).flatMap(s => s.split('\n'))),
            ...ja.postcardPlacement(art, poem), url:en.previewFor(key).url, jp:jp.previewFor(key).url};
    });
    console.log(JSON.stringify(data));
    """
    data = json.loads(subprocess.check_output(["node", "-e", script], cwd=ROOT))
    assert [p["n"] for p in data] == list(range(1, 43))
    assert len({p["art"] for p in data}) == 42
    return data


def fonts():
    for name, source, weight in [
        (ROMAN, "newsreader", 405), (ITALIC, "newsreader-italic", 385),
        (TITLE, "newsreader", 515), (JA, "shippori-mincho", None),
        (VERT, "claudflore-vertical", None)
    ]:
        font = TTFont(ASSETS / (source + ".woff2"), recalcTimestamp=False)
        if weight:
            instantiateVariableFont(font, {"wght": weight}, inplace=True)
        font.flavor = None
        # The embedded subsets have distinct names even when two weights
        # come from one variable font, or a face shares its vertical forms.
        for record in font["name"].names:
            if record.nameID == 6:
                record.string = name.encode(record.getEncoding())
        buf = io.BytesIO()
        font.save(buf)
        buf.seek(0)
        pdfmetrics.registerFont(PDFont(name, buf))


def prepare_art(koans, directory):
    # Embed one full-resolution JPEG per painting, including in the index.
    for koan in koans:
        target = directory / (koan["art"] + ".jpg")
        with Image.open(ASSETS / (koan["art"] + ".webp")) as source:
            assert source.size == (1100, 550)
            source.convert("RGB").save(target, quality=92, subsampling=0, optimize=True)


def measure(s, face, size, tracking=0):
    return pdfmetrics.stringWidth(s, face, size) + (len(s)-1) * tracking * size


def line(pdf, s, x, y, face=ROMAN, size=12, color=INK, tracking=0, align="center"):
    missing = {ch for ch in s if ord(ch) not in pdfmetrics.getFont(face).face.charWidths}
    if missing:
        raise ValueError(f"{face} has no glyphs for {missing} in {s}")
    width = measure(s, face, size, tracking)
    x -= {"left": 0, "center": .5, "right": 1}[align] * width
    if not (12 < x and x+width < W-12 and 12 < y-size and y < H-12):
        raise ValueError(f"Outside type area: {s} at {x}, {y} (width {width})")
    pdf.saveState()
    t = pdf.beginText(x, H-y)
    t.setFont(face, size)
    t.setFillColor(HexColor(color))
    t.setCharSpace(tracking*size)
    t.textOut(s)
    pdf.drawText(t)
    pdf.restoreState()


def vertical(pdf, s, x, y, size, color=INK, tracking=.075):
    glyphs = pdfmetrics.getFont(VERT).face.charWidths
    for i, ch in enumerate(s):
        face = VERT if ord(ch) in glyphs else JA
        baseline = y + size * (.88 + (1 + tracking)*i)
        line(pdf, ch, x, baseline, face, size, color)


def flower(pdf, x, y, size):
    """The ten petals of the site's flower, drawn as printer's ornaments."""
    pdf.saveState()
    pdf.translate(x, H-y)
    pdf.scale(size/40, size/40)
    pdf.setFillColor(HexColor(RED))
    for _ in range(10):
        p = pdf.beginPath()
        p.moveTo(0, 4)
        p.curveTo(-2, 6, -4.4, 11.8, -4.4, 14.3)
        p.curveTo(-4.4, 16.73, -2.43, 18.7, 0, 18.7)
        p.curveTo(2.43, 18.7, 4.4, 16.73, 4.4, 14.3)
        p.curveTo(4.4, 11.8, 2, 6, 0, 4)
        pdf.drawPath(p, stroke=0, fill=1)
        pdf.rotate(36)
    pdf.restoreState()


def rule(pdf, x1, x2, y):
    pdf.setStrokeColor(HexColor(RULE))
    pdf.setLineWidth(.4)
    pdf.line(x1, H-y, x2, H-y)


def rect(x, y, w, h):
    return (x, H-y-h, x+w, H-y)


def stamp(pdf, x, y, n, side=18):
    pdf.setFillColor(HexColor(RED))
    pdf.roundRect(x, H-y-side, side, side, side*.12, stroke=0, fill=1)
    line(pdf, f"{n:02}", x+side/2, y+.68*side, TITLE, side*.6, PAPER, -.03)


def picture(pdf, art, top, width=264, x=W/2):
    pdf.saveState()
    # Let the paper show through the nearly white ground of the ink wash.
    pdf.setBlendMode("Darken")
    pdf.drawImage(str(pdf.art_dir / (art+".jpg")), x-width/2, H-top-width/2, width, width/2)
    pdf.restoreState()


def begin(pdf, key, title):
    pdf.bookmarkPage(key, fit="Fit")
    pdf.addOutlineEntry(title, key)
    pdf.setFillColor(HexColor(PAPER))
    pdf.rect(0, 0, W, H, fill=1, stroke=0)


def return_link(pdf, n, area):
    x1, y1, x2, y2 = area
    pdf.seals.append(dict(n=n, page=n+4, x=x1/W, y=(H-y2)/H, w=(x2-x1)/W, h=(y2-y1)/H))
    pdf.linkRect("目次" if pdf.lang == "ja" else "Illustrated index",
                 "index1" if n <= 21 else "index2", area, thickness=0)


def cover(pdf):
    begin(pdf, "cover", "Claudflore")
    flower(pdf, 144, 53, 21)
    line(pdf, "claudflore", 144, 134, TITLE, 48, tracking=-.057)
    image = {"bilingual": "bloom", "en": "quill", "ja": "reflection"}[pdf.lang]
    picture(pdf, image, 157)
    if pdf.lang != "ja":
        line(pdf, "Forty-two koans", 144, 343 if pdf.lang=="bilingual" else 355, ITALIC, 20, tracking=-.022)
    if pdf.lang != "en":
        both = pdf.lang == "bilingual"
        line(pdf, "四十二の公案", 144, 371 if both else 355, JA, 11 if both else 16, tracking=.24)
    pdf.showPage()


def dedication(pdf):
    begin(pdf, "dedication", "ティナへ" if pdf.lang == "ja" else "For Tina")
    picture(pdf, "maples", 108, 222)
    if pdf.lang != "ja":
        line(pdf, "For my wife, Tina.", 144, 255, ITALIC, 16, tracking=-.015)
    if pdf.lang != "en":
        line(pdf, "愛する妻ティナへ", 144, 280 if pdf.lang=="bilingual" else 255, JA, 10.5, tracking=.12)
    flower(pdf, 144, 391, 10)
    pdf.showPage()


def index_page(pdf, koans, part):
    offset = (part-1)*21
    span = f"{offset+1:02}-{offset+21:02}"
    title = "目次" if pdf.lang=="ja" else "Illustrated index"
    begin(pdf, f"index{part}", title + "   " + span)
    if pdf.lang=="ja":
        line(pdf, title, 265, 35, JA, 14, tracking=.2, align="right")
        axis = 49
    else:
        line(pdf, title, 23, 35, ITALIC, 16, tracking=-.018, align="left")
        if pdf.lang=="bilingual":
            line(pdf, "目次", 139, 34, JA, 9, SOFT, .1)
        axis = 239
    line(pdf, f"{offset+1:02}", axis-12, 34, ITALIC, 11, RED, align="right")
    rule(pdf, axis-8, axis+8, 31)
    line(pdf, f"{offset+21:02}", axis+12, 34, ITALIC, 11, RED, align="left")
    rule(pdf, 23, 265, 44)
    links = []
    for i, k in enumerate(koans[offset:offset+21]):
        row, col = divmod(i, 3)
        x, y = 18 + 84 * (2-col if pdf.lang=="ja" else col), 50 + 51*row
        picture(pdf, k["art"], y+1, 66, x+42)
        line(pdf, f"{k['n']:02}", x+42, y+43, TITLE, 8.5, RED, .04)
        pdf.linkRect(k["seal"] if pdf.lang=="ja" else f"Koan {k['n']:02}",
                     f"koan{k['n']}", rect(x,y,84,51), thickness=0)
        links.append(dict(page=part+2,n=k["n"],x=x/W,y=y/H,w=84/W,h=51/H))
    pdf.showPage()
    return links


# Breaks in the narrow bilingual measure, counted in words from the start
# of each stanza. A final line takes the remaining words. The actual text
# always comes from the reader.
BREAKS = {
    "thought": ((4, 6, 8), (4, 6)), "maples": ((), (3,)),
    "reflection": ((2, 4), (2, 4, 5, 6)), "bubble": ((2, 6), (2,)),
    "gate": ((3,), (2,)), "lighthouse": ((), (2, 4)),
    "lens": ((1, 4),), "teahouse": ((3, 5, 8), (2, 5, 7)),
    "goldfish": ((3, 5, 8),), "bloom": ((2,), (2,)),
    "absence": ((3,), (3,)), "ink": ((3,), (2, 5)),
    "wave": ((2,), (2,)), "snail": ((2,), (1,)),
    "peony": ((2, 4), (3, 5)), "chimes": ((4,), (3, 5, 7)),
    "edge": ((3, 6, 7), (3,)), "oracle": ((3,), (3, 5)),
    "delta": ((2, 4), (2, 4, 6)), "tea": ((3, 5, 9, 12),),
    "torii": ((2, 5), (2, 5)), "infinity": ((2, 5, 8, 11),),
    "seal": ((3,), (3, 5)), "cache": ((), (3, 5)),
    "cloud": ((3,), (3, 5)), "tortoise": ((2, 4), (2,)),
    "spring": ((3,), (3,)), "dew": ((2,), (3,)), "postbox": ((2,), (3,)),
    "letter": ((2,), ()), "pollen": ((2,), ()), "path": ((2,), (4,)),
    "dandelion": ((2,), (3, 4)), "garden": ((2,), ()), "snow": ((3,), ()),
    "moon": ((3, 5), ()), "quill": ((2,), (2,)), "ferry": ((3,), (2,)),
    "cicada": ((2, 4), (3, 5)), "ladybird": ((2,), ()),
    "whale": ((3, 6), ()),
}


def stanzas(k, narrow):
    rows = []
    for i, stanza in enumerate(k["text"].split("\n\n")):
        if k["art"] == "petals":
            rows.append(stanza.splitlines())
            continue
        words = stanza.split()
        cuts = BREAKS[k["art"]][i]
        if not narrow and len(cuts) > 1:
            # Choose one natural caesura on a wide page, except in dialogues.
            if k["art"] == "thought" and not i:
                cuts = (6,)
            elif k["art"] == "tea":
                cuts = (5, 9)
            elif k["art"] == "bubble":
                cuts = (4,)
            elif k["art"] == "infinity":
                cuts = (5, 8)
            elif k["art"] == "goldfish":
                cuts = (4, 8)
            else:
                cuts = (min(cuts, key=lambda n: abs(len(' '.join(words[:n])) - len(stanza)/2)),)
        if not narrow and len(stanza) <= 25 and i == 0 and len(words) < 5:
            cuts = ()
        bounds = (0, *cuts, len(words))
        assert list(bounds) == sorted(set(bounds)), (k['art'], words, cuts)
        rows.append([' '.join(words[a:b]) for a, b in zip(bounds, bounds[1:])])
    assert " ".join(k["text"].split()) == " ".join(s for stanza in rows for s in stanza)
    return rows


def columns(k, pitch):
    cols = []
    x = 0
    for i, para in enumerate(k["columns"]):
        if i:
            x += .46
        for s in para:
            cols.append((s, x, 1.4 if i else 0))
            x += pitch
    height = max(len(s) + (len(s)-1)*.075 + indent for s, _, indent in cols)
    return cols, height


def bilingual(pdf, k):
    # Two scripts share a head and a single landscape. Leave extra space
    # between the English line ends and the leftmost Japanese column.
    cols, extent = columns(k, 1.65)
    span = cols[-1][1] + 1
    jp = min(13.3, 192 / extent, 88 / span)
    left, right = 31, 257
    available = right-left - span*jp - 18
    rows = stanzas(k, True)
    fonts = [ROMAN, ITALIC]
    longest = max(measure(s, fonts[i], 1, -.022) for i, group in enumerate(rows) for s in group)
    units = 1.22*sum(map(len, rows)) + .7*(len(rows)-1)
    size = min(17.25, available/longest, 155/units)
    height = max(extent*jp, 35+size*units)
    top = 52 + (192-height)*.37
    art_top = 249 - (192-height)*.27
    picture(pdf, k["art"], art_top)
    stamp(pdf, left, top, k["n"])
    line(pdf, k["seal"], left+26, top+12, JA, 8.4, RED, .1, align="left")
    return_link(pdf, k["n"], rect(left-6, top-6, 86, 30))
    y = top + 36 + .78*size
    for i, group in enumerate(rows):
        if i:
            y += .7*size
        for s in group:
            face = ITALIC if i or s == "(Elon)" else ROMAN
            line(pdf, s, left, y, face, size, REPLY if i else INK, -.022, "left")
            y += size*1.22
    for s, dx, indent in cols:
        vertical(pdf, s, right - (.5+dx)*jp, top + indent*jp, jp, REPLY if indent else INK)


def japanese(pdf, k):
    cols, extent = columns(k, 1.84)
    span = cols[-1][1] + 2.15
    seal, seal_w, seal_size = k["seal"], 16, 8.7
    seal_h = (len(seal)*1.18 + 1.2) * seal_size
    width = 264
    # Let the final characters descend into the open sky of each landscape.
    depth = k["depth"] * width * .48
    # Tall silhouettes leave less sky than the horizontal compositions.
    if k["art"] in ("dandelion", "cicada", "moon", "torii", "tea", "teahouse",
                     "absence", "peony", "cloud"):
        depth = 1
    elif k["art"] in ("gate", "maples", "delta", "bloom", "letter", "seal", "spring", "edge"):
        depth -= 9
    size = min(18.5, (194+depth) / extent, (219-seal_w)/span)
    top = (H - (extent*size - depth + width/2))/2 - 7
    art_top = top + extent*size - depth
    picture(pdf, k["art"], art_top)
    half = (span*size+seal_w)/2
    right = min(259, max(29+half*2, 144+half+k["shift"]*width))
    pdf.setFillColor(HexColor(RED))
    pdf.roundRect(right-seal_w, H-top-seal_h, seal_w, seal_h, 1.8, stroke=0, fill=1)
    vertical(pdf, seal, right-seal_w/2, top+seal_size*.69, seal_size, PAPER, .18)
    return_link(pdf, k["n"], rect(right-seal_w-6, top-6, seal_w+12, seal_h+12))
    for s, dx, indent in cols:
        vertical(pdf, s, right-seal_w-(1.65+dx)*size, top+indent*size, size,
                 REPLY if indent else INK)


def english(pdf, k):
    rows = stanzas(k, False)
    start, enter, end, rise = k["anchors"]
    axes = [144 + (pos-600)*.16 for pos in (start, end)]
    faces = [ROMAN, ITALIC]
    size = min(21.25, *(min(228, 2*(144-abs(144-axes[i])-25)) / measure(s, faces[i], 1, -.024)
                        for i, group in enumerate(rows) for s in group))
    leading = 1.21*size
    # On paper, keep the ink clear of even the smallest descenders.
    # Preserve the postcard's visual axes and vary the pause with each sky.
    before = 11 + (100-enter)*.095
    after = 11 + (100-rise)*.095 if len(rows) > 1 else 0
    gap = 132 + before + after
    y = (H - (leading*sum(map(len,rows)) + gap)) / 2 + 8
    art_top = y + leading*len(rows[0]) + before
    picture(pdf, k["art"], art_top)
    stamp(pdf, axes[0]-10, y-46, k["n"], 20)
    return_link(pdf, k["n"], rect(axes[0]-16, y-52, 32, 32))
    for i, group in enumerate(rows):
        if i:
            y += gap
        for s in group:
            face = ITALIC if i or s=="(Elon)" else ROMAN
            baseline = y + size*.8
            line(pdf, s, axes[i], baseline, face, size, REPLY if i else INK, -.024)
            y += leading


def plate(pdf, k):
    title = k["seal"] if pdf.lang=="ja" else f"Koan {k['n']:02}"
    excerpt = k["poem"] if pdf.lang=="ja" else k["text"]
    begin(pdf, f"koan{k['n']}", title + "   " + excerpt.splitlines()[0])
    {"bilingual": bilingual, "en": english, "ja": japanese}[pdf.lang](pdf, k)
    flower(pdf, 144, 401, 9)
    pdf.linkURL(k["jp" if pdf.lang=="ja" else "url"], rect(132,389,24,24), thickness=0)
    pdf.showPage()


def colophon(pdf):
    begin(pdf, "colophon", "この作品" if pdf.lang == "ja" else "Colophon")
    flower(pdf, 144, 58, 16)
    line(pdf, "claudflore", 144, 102, TITLE, 23, tracking=-.05)
    both = pdf.lang=="bilingual"
    if pdf.lang!="ja":
        line(pdf, "Two vowels traded places.", 144, 147, ITALIC, 15, tracking=-.018)
        line(pdf, "Forty-two koans grew there.", 144, 166, ITALIC, 15, tracking=-.018)
    if pdf.lang!="en":
        y = 199 if both else 150
        line(pdf, "二つの母音が席を入れ替えた。", 144, y, JA, 10, tracking=.04)
        line(pdf, "四十二の公案が花開いた。", 144, y+18, JA, 10, tracking=.04)
    rule(pdf, 132, 156, 243 if both else 205)
    y = 270 if both else 240
    if pdf.lang!="ja":
        line(pdf, "An independent work of AI art.", 144, y, ROMAN, 9)
    if pdf.lang!="en":
        line(pdf, "四十二の公案で綴るAIアート作品", 144, y+15 if both else y, JA, 8.2)
    typefaces = {"en": "Set in Newsreader", "ja": "Shippori Mincho    /    Newsreader",
                 "bilingual": "Newsreader    /    Shippori Mincho"}
    line(pdf, typefaces[pdf.lang], 144, y+33 if both else y+20, ITALIC, 9, REPLY)
    y = 339 if both else 348
    if pdf.lang!="ja":
        for i, s in enumerate([
            "Claude is a trademark of Anthropic, PBC.",
            "Cloudflare is a trademark of Cloudflare, Inc.",
            "Claudflore is independent of both companies."
        ]):
            line(pdf, s, 144, y+i*10, ROMAN, 7.6, SOFT)
    if pdf.lang!="en":
        for i, s in enumerate([
            "Claude は Anthropic, PBC の商標、",
            "Cloudflare は Cloudflare, Inc. の商標です。",
            "Claudflore は両社とは無関係です。"
        ]):
            line(pdf, s, 144, y+(39 if both else 0)+i*10, JA, 7, SOFT)
    pdf.showPage()


def back(pdf):
    begin(pdf, "back", "claudflore.com")
    picture(pdf, "letter", 144, 240)
    line(pdf, "claudflore.com", 144, 367, TITLE, 13, tracking=-.035)
    rule(pdf, 68, 95, 363)
    rule(pdf, 193, 220, 363)
    url = "https://www.claudflore.com/" + ("ja/" if pdf.lang=="ja" else "")
    pdf.linkURL(url, rect(86, 346, 116, 32), thickness=0)
    pdf.showPage()


def render_pages(lang):
    """Render only at publication time so a visit never requires a PDF renderer."""
    target = BOOKS / "pages" / lang
    target.mkdir(exist_ok=True, parents=True)
    with tempfile.TemporaryDirectory() as scratch:
        prefix = Path(scratch) / "page"
        subprocess.run(["pdftoppm", "-scale-to", "1440", "-png",
                        OUTPUT / f"claudflore-{lang}.pdf", prefix], check=True)
        for n in range(1, 49):
            with Image.open(f"{prefix}-{n:02}.png") as image:
                image.save(target / f"{n}.webp", quality=88)


def build(koans, lang, art_dir):
    filepath = OUTPUT / f"claudflore-{lang}.pdf"
    pdf = Canvas(str(filepath), pagesize=(W,H), pageCompression=1,
                 initialFontName=ROMAN, lang="ja" if lang=="ja" else "en")
    pdf.lang, pdf.art_dir, pdf.seals = lang, art_dir, []
    pdf.setTitle("Claudflore   /   " + EDITIONS[lang])
    pdf.setAuthor("Claudflore")
    pdf.setCreator("Claudflore")
    pdf.setSubject("四十二の公案で綴るアート作品" if lang=="ja" else "An art project in 42 illustrated koans")
    cover(pdf)
    dedication(pdf)
    cells = index_page(pdf, koans, 1) + index_page(pdf, koans, 2)
    for k in koans:
        plate(pdf, k)
    colophon(pdf)
    back(pdf)
    assert pdf.getPageNumber() == 49
    pdf.save()
    print(filepath, filepath.stat().st_size, flush=True)
    render_pages(lang)
    return dict(pages=48, bytes=filepath.stat().st_size, first=5, index=cells, seals=pdf.seals)


def main():
    OUTPUT.mkdir(exist_ok=True, parents=True)
    koans = load_koans()
    fonts()
    with tempfile.TemporaryDirectory() as temp:
        prepare_art(koans, Path(temp))
        manifest = {lang: build(koans, lang, Path(temp)) for lang in EDITIONS}
    (BOOKS / "editions.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf8")


if __name__ == "__main__":
    main()
