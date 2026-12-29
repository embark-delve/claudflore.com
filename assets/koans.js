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

const TYPO_KOAN = "The path had a misspelling.\n\nThat was enough to change the listener.";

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

// Both the reader and the static preview build use these exact pages.
const opening = 11;
const number = value => String(value).padStart(2, "0");
const site = "https://www.claudflore.com";
function koanPath(key, lang) {
  return (lang === "ja" ? "/ja" : "") + "/koan/" + key + "/";
}

// The main reader doesn't load the book's page map. All editions have
// four opening pages, one page per koan, then a colophon and back cover.
const bookFrontPages = 4;
const bookmarkKey = "claudflore-bookmark";
function readBookmark(editions) {
  try {
    const saved = JSON.parse(localStorage.getItem(bookmarkKey));
    if (!["bilingual", "en", "ja"].includes(saved?.edition)) return null;
    const total = editions ? editions[saved.edition].pages : bookFrontPages + KOANS.length + 2;
    if (Number.isInteger(saved.page) && saved.page >= 1 && saved.page <= total) return saved;
  } catch { /* Storage can be unavailable, or the saved value corrupt. */ }
  return null;
}

function bookmarkedKoan(mark) {
  if (!mark) return null;
  const n = mark.page - bookFrontPages;
  return n >= 1 && n <= KOANS.length ? n : null;
}

function toggleKoanBookmark(n, mark) {
  if (bookmarkedKoan(mark) === n) return null;
  return { edition: mark?.edition ?? "bilingual", page: bookFrontPages + n };
}

function writeBookmark(mark) {
  try {
    if (mark) localStorage.setItem(bookmarkKey, JSON.stringify(mark));
    else localStorage.removeItem(bookmarkKey);
    return true;
  } catch {
    return false;
  }
}

function edition(translation) {
  const lang = translation ? "ja" : "en";
  const descriptions = translation ? translation.illustrations : illustrations;
  const pages = new Map();
  KOANS.forEach(({ text, art }, index) => {
    const n = index + 1;
    const label = (translation ? "公案 " : "Koan ") + number(n) + " / " + KOANS.length;
    pages.set(String(n), { n, text: translation ? translation.verses[art] : text, art, label });
  });

  for (const [name, text] of Object.entries(ROUTE_KOANS)) {
    const art = ({ origin: "cloud", root: "edge", 404: "gate" })[name] || name;
    const label = (translation ? "小径 / " : "Route / ") + name;
    pages.set(name, { text: translation ? translation.routes[name] : text, art, label });
    // A near miss has its own verse, but always uses the matched illustration.
    pages.set("typo-" + name, { text: translation ? translation.typo : TYPO_KOAN, art, label });
  }

  function previewFor(key) {
    const { text, art, label } = pages.get(key);
    if (!text || !descriptions[art]) throw new Error("Incomplete " + lang + " koan " + key);
    const description = text.replace(/\s+/g, " ");
    return {
      title: label + " · claudflore",
      description,
      url: site + koanPath(key, lang),
      image: site + (translation ? "/ja" : "") + "/previews/" + key + ".jpg",
      alt: descriptions[art] + " " + description
    };
  }

  return { lang, pages, descriptions, previewFor };
}

if (typeof module !== "undefined") module.exports = { site, opening, edition, koanPath };
