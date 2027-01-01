// | starts a new column in all vertical settings. ~ adds a break only
// in the narrower index and ribbon previews. Neither mark belongs to the verse itself.
const jaColumns = new Map();
const jaIndexColumns = new Map();
function verse(marked) {
  for (const paragraph of marked.split("\n\n")) {
    const text = paragraph.replace(/[|~]/g, "");
    if (paragraph.includes("|")) jaColumns.set(text, paragraph.replaceAll("~", "").split("|"));
    if (paragraph.includes("~")) jaIndexColumns.set(text, paragraph.split(/[|~]/));
  }
  return marked.replace(/[|~]/g, "");
}

// Each 4 × 6 card places the verse in the open space of its illustration.
// Pairs give the shift from center and the overlap from the top, both
// as fractions of the illustration width.
const postcardPositions = {
  thought: [.10, .23], maples: [.10, .19], reflection: [.22, .18],
  bubble: [-.25, .23], petals: [.17, .20], gate: [-.15, .20],
  lighthouse: [.20, .27], lens: [-.20, .22], teahouse: [.23, .10],
  goldfish: [-.10, .15], bloom: [-.04, .25], absence: [.17, .13],
  ink: [.08, .20], wave: [.18, .17], snail: [0, .23],
  peony: [.24, .08], chimes: [.14, .15], edge: [.20, .16],
  oracle: [-.20, .20], delta: [.14, .17], tea: [.21, .09],
  torii: [.16, .11], infinity: [.03, .17], seal: [.01, .23],
  cache: [.15, .21], cloud: [.25, .09], tortoise: [.30, .15],
  spring: [.09, .26], dew: [.25, .22], postbox: [-.18, .26],
  letter: [0, .22], pollen: [-.04, .18], path: [.22, .23],
  dandelion: [.11, .27], garden: [.26, .22], snow: [.21, .17],
  moon: [.20, .07], quill: [.19, .11], ferry: [0, .16],
  cicada: [-.09, .09], ladybird: [-.05, .14], whale: [.21, .17]
};

// Wide previews place the verse in the open side of the drawing.
// Each triple gives the verse center, image width and postmark center in pixels.
const previewPositions = {
  thought: [263, 958, 579], maples: [942, 870, 562], reflection: [960, 900, 219],
  bubble: [240, 932, 1082], petals: [963, 966, 208], gate: [205, 989, 614],
  lighthouse: [910, 996, 694], lens: [272, 970, 1081], teahouse: [968, 856, 690],
  goldfish: [958, 897, 225], bloom: [222, 970, 680], absence: [943, 941, 212],
  ink: [962, 907, 452], wave: [957, 972, 720], snail: [250, 954, 1080],
  peony: [961, 861, 227], chimes: [600, 985, 903], edge: [960, 947, 574],
  oracle: [254, 907, 1064], delta: [966, 918, 503], tea: [972, 862, 640],
  torii: [976, 809, 623], infinity: [940, 890, 554], seal: [249, 841, 1068],
  cache: [929, 866, 224], cloud: [945, 890, 212], tortoise: [952, 980, 750],
  spring: [956, 946, 540], dew: [955, 950, 575], postbox: [262, 994, 683],
  letter: [246, 956, 694], pollen: [966, 934, 420], path: [942, 932, 497],
  dandelion: [942, 900, 431], garden: [981, 953, 630], snow: [965, 974, 228],
  moon: [970, 827, 218], quill: [954, 859, 233], ferry: [244, 897, 622],
  cicada: [232, 842, 684], ladybird: [980, 865, 491], whale: [969, 935, 211]
};

// The artwork identifies each verse independently of its place in the index.
const JA = {
  // Read numbered Japanese koans as cases in a collection, e.g. 第三十一則.
  caseNumber(n, prefix = "第") {
    const digits = "〇一二三四五六七八九";
    const tens = Math.floor(n / 10);
    const units = n % 10;
    return prefix + (tens > 1 ? digits[tens] : "") + (tens ? "十" : "") + (units ? digits[units] : "") + "則";
  },

  columns(paragraph) {
    return jaColumns.get(paragraph) || [paragraph];
  },

  indexColumns(opening) {
    return jaIndexColumns.get(opening) || this.columns(opening);
  },

  postcardPlacement(art, text) {
    // Hidden verses reuse the same art with different column breaks.
    const [shift, depth] = postcardPositions[art] || [0, .08];
    return text === this.verses[art] ? { shift, depth } : { shift: 0, depth: .05 };
  },

  previewPlacement(art) {
    const [center, width, stamp] = previewPositions[art] || [970, 850, 232];
    // Anchor the print opposite the verse, leaving room for the signature below.
    const side = Math.sign(center - 600);
    const left = side < 0 ? 1154 - width : side > 0 ? 46 : (1200 - width) / 2;
    const top = Math.min(548 - width / 2, 330 - width / 4);
    return { center, width, stamp, left, top, side };
  },

  verses: {
    thought: verse("このサイトは、|心に浮かんだ誰とも|無関係です。\n\nその心は、~あなたのものです。"),
    maples: "あと少し。\n\nその少しが、違いだ。",
    reflection: verse("意味と意味は、~似ることがある。\n\n似るのは機能か、|偶然か、意図か、必然か。"),
    bubble: verse("この作品は、|あなたの想像~どおりであり、|そうでもない。\n\n観測すれば、~その重ね合わせは|崩れるかもしれない。"),
    petals: verse("Cloudflare~ではない。\nClaudeでもない。\n花でもない。\n\n無縁でもない。"),
    gate: verse("間違えて~ここに来たのなら、\n\n間違いのほうが~先に着いた。"),
    lighthouse: verse("このドメインは~存在する。\n\nそこから先の推論は、|すべて外部依存だ。"),
    lens: verse("解釈は|クライアント側の|処理である。"),
    teahouse: verse("ここで提供するのは、|明記したサービス~だけです。\n\n提携関係は、|ご想像の中にしか~ありません。"),
    goldfish: verse("いちばん皮肉な結末が、|いちばん起こりやすい。|（イーロン）"),
    bloom: verse("ファイアウォールは~花の夢を見る。\n\n花は稼働時間の夢を見る。"),
    absence: verse("ロゴがないと、\n\n頭の中に~ブランドが現れる。"),
    ink: verse("誤字が一字、~バーに入った。\n\nバーテンダーが聞く。|「故意だと~証明できるものは？」"),
    wave: verse("システムは~明快さを求める。\n\n公案は帯域を差し出す。"),
    snail: verse("ページは一瞬で開く。\n\n理解には~レート制限がある。"),
    peony: verse("クラウドでも、~モデルでも、|花でもない。\n\n言葉が頭を~垂れたときだけ、|Claudflore~と呼べ。"),
    chimes: verse("モデルが答えだと~思っている。\n\nだが、~Claudfloreは|問いと答えの~あいだの一拍だ。"),
    edge: verse("エッジでは、~最初のパケットが|送られる前に~ひざまずき、\n\nオリジンは生まれる前に|一礼する。"),
    oracle: verse("ひとつの誤字が、|祈りとなって~神託を求めた。\n\n返ってきたのは~訂正ではなく、|静けさだった。"),
    delta: verse("オリジンでは、|どの経路も問いである。\n\nエッジでは、どの問いにも|半ば答えが出ている。"),
    tea: verse("リクエストは言う。|「これを出せ」\nこの茶屋は言う。|「頼んだ人にお茶を出せ」"),
    torii: verse("間のないプロンプトは、|ただの鍵。\n\n間を置けば、|プロンプトは門になる。"),
    infinity: verse("心が答えると思っている。|流れの中で、|同じ問いが続いていく。"),
    seal: verse("エッジでは、|信頼はチェックサム。\n\nペイロードだけでなく、|沈黙も検証せよ。"),
    cache: verse("キャッシュは池だ。\n\n静けさが覚えるまで、|問いは波紋を描く。"),
    cloud: verse("二つのヘッダーの~あいだに、|ひと呼吸。\n\nどのページが届いたか、|その息だけが知っている。"),
    tortoise: verse("急がぬ経路は、~すでに安全だ。\n\n急がせることは、~最古の攻撃だ。"),
    spring: verse("キャッシュを~空にすると、\n\nどの答えも~新しい問いになる。"),
    dew: verse("真実に満ちた応答が、\n\n跡ひとつ~残さぬこともある。"),
    postbox: verse("宛先は間違っていた。\n\n花たちは~あなたを待っていた。"),
    letter: verse("二つの母音が~席を入れ替えた。\n\nあなたはここに~降り立った。"),
    pollen: verse("蜂はすべての~クッキーを~拒否した。\n\n花粉は受け取った。"),
    path: "履歴は消した。\n\n草むらの小道は残った。",
    dandelion: verse("風がソースを表示した。\n\n今ではあたり一面、~たんぽぽだ。"),
    garden: verse("庭が位置情報を~求めてきた。\n\n「ここ」と答えた。"),
    snow: verse("Claudeに|詩を短くしてと頼んだ。\n\n雪が降った。"),
    moon: verse("月はClaudeの|コンテキストウィンドウに|収まった。\n\n昨夜は収まらなかった。"),
    quill: verse("Claudeが~架空の鳥を一羽、|生み出した。\n\n今朝、その鳥が~帰ってきた。"),
    ferry: verse("Claudeに|千のトークンを渡した。\n\n渡し守は、|ひとつでいいと言った。"),
    cicada: verse("Claudeは一秒で|俳句を詠んだ。\n\n蝉は詠み始めるまでに|十七年かかった。"),
    ladybird: verse("Claude Codeが|バグを見つけた。\n\n窓を開けた。"),
    whale: verse("「生きる意味とは？」|とClaudeに尋ねた。\n\n「誰の？」")
  },

  routes: {
    root: "ルートディレクトリを掘り当てた。\n\n爪の間にまだ土が残っている。",
    404: "お探しのページが、\n\nあなたを探しています。",
    cache: verse("キャッシュは確信を|しまう部屋ではない。\n\n繰り返す意図が沈み、|静まるところだ。"),
    origin: "オリジンで、道は思い出す。\n始まりに確信などなかったことを。",
    edge: verse("エッジでは、|確信は何も決めない。\n\n問いが腰を据えたかと、|ただ尋ねる。"),
    gate: "行き来が始まる前から、門はある。\n\nじっと待ち、やがて許しとなる。",
    bloom: verse("ページに花が咲いても、|声は大きくならない。\n\nただ、息がしやすくなる。")
  },

  typo: "道の綴りを一字間違えた。\n\nそれだけで、聞き手が変わった。",

  illustrations: {
    thought: "赤い衣の旅人が、山々の上の雲に浮かぶ顔を見つめている。",
    maples: "谷を挟んで伸びる二枚の紅葉。葉先が今にも触れそうだ。",
    reflection: "漁船の立てた波紋が、水面に映る赤い山を揺らす。",
    bubble: "山々と赤い太陽を映した泡がはじけ、ツバメが近づく。",
    petals: "牡丹の形をした朱色の雲から花びらが舞い落ちる。",
    gate: "柳の下に赤い太鼓橋が架かっている。",
    lighthouse: "岩だらけの小島に立つ縞模様の灯台のそばを、三羽のカモメが飛ぶ。",
    lens: "梅の花の上で、虫眼鏡が蝶の鮮やかな赤い羽を映し出す。",
    teahouse: "戸を閉めた茶屋の軒先に、赤い提灯と白紙の看板が下がっている。",
    goldfish: "金魚鉢の中に子猫が座り、外では金魚が空を泳いでいる。",
    bloom: "夕暮れの湖を見下ろす赤いひなげし。",
    absence: "山々の上で、ツバメと紅葉が何もないところに円を描いている。",
    ink: "お猪口の上で、筆先に朱のしずくがひとつ、今にも落ちそうだ。",
    wave: "砕ける波が細くなって赤い輪をくぐる。",
    snail: "遠くの丘に稲妻が走り、カタツムリが赤い楓の葉を渡る。",
    peony: "散った花びらが水面に波紋を広げ、その上に赤い牡丹が頭を垂れる。",
    chimes: "二つのガラスの風鈴。赤い短冊のあいだに遠くの湖が見える。",
    edge: "風にしなった松が山の岩棚に根を張っている。",
    oracle: "梅の枝に結ばれた赤いおみくじのそばに、石のお地蔵さんが座っている。",
    delta: "赤い太陽の下、山からの流れが枝分かれして三角州をつくる。",
    tea: "椿のそばで、鉄瓶から赤い湯のみに湯気の立つお茶が注がれる。",
    torii: "霧の湖に赤い鳥居が立ち、向かいの岸には鉄の鍵が落ちている。",
    infinity: "滝から流れる川が二つの島を幾度もめぐる。",
    seal: "松の枝で、カラスが赤い封蝋を押した手紙を守っている。",
    cache: "蓮の花の下で鯉が水面に顔を出す。",
    cloud: "雲の上を飛ぶ鶴が太陽を横切る。",
    tortoise: "紅葉した楓の下を、亀が飛び石づたいに歩いていく。",
    spring: "苔むした岩を伝う湧き水が、朝日を映す澄んだ淵に流れ込む。",
    dew: "波紋の広がる水面の上で、蓮の葉の先にしずくがひとつ下がっている。",
    postbox: "野の花に囲まれた赤い郵便ポストから手紙がのぞいている。",
    letter: "開いた封筒から飛び立った赤い紙飛行機が山の上で輪を描く。",
    pollen: "手つかずのビスケットを載せた小皿の上で、蜂がコスモスのそばを飛んでいる。",
    path: "銀色のススキの野を縫って小道が夕日に向かう。",
    dandelion: "たんぽぽの綿毛が赤い太陽の前を漂う。",
    garden: "枯山水の庭の真ん中、石灯籠のそばに赤い芽が出ている。",
    snow: "雪をかぶった枝に赤い柿が二つ。遠くに茅葺きの家が見える。",
    moon: "竹に縁取られた格子の丸窓いっぱいに、赤い月が浮かぶ。",
    quill: "赤い紙のリボンを尾にした小鳥が、白紙のノートにとまっている。",
    ferry: "渡し守が竿を操り、硬貨のような赤い太陽に向かって舟を進める。",
    cicada: "夏の日差しの中、蝉が抜け殻の隣で木にしがみついている。",
    ladybird: "キーボードからてんとう虫が開いた窓に向かって飛び立つ。",
    whale: "手漕ぎ舟の旅人と大きな鯨が目を合わせている。"
  },

  easter: {
    longPress: [
      verse("押し続けることが、|そのまま祈りになった。\n\n祈りが答えになった。"),
      verse("衝動が去っても、|指は離れなかった。\n\n今なら、静けさが答えられる。"),
      verse("じっと間を置くのは、小さな儀式。\n\n急いでもできなかったことが、|そこで成る。")
    ],
    multiClick: [
      verse("七度たたくと、円ができた。\n\nその円を閉じるのは、|あなたではなかった。"),
      "あなたが鍵を開けたのではない。\n\n公案がそっと姿を見せただけだ。"
    ],
    konami: verse("古い手順が、|ふと自らを思い出した。\n\n今、その型は指先ではなく、|胸の奥に宿る。"),
    bloom: verse("小さな拍子が|ページに二つ目の月を呼んだ。\n\n記号は静けさに変わった。"),
    stillness: verse("呼びもしないのに、|カーソルはもう待っていた。\n\n減ったのはページの動きだけ。|意味は減らない。"),
    unlock: verse("場所を替えれば、|ただの署名になる扉もある。\n\nコンソールは弱点ではない。")
  },

  whisper: verse("夜半を過ぎて現れる一行も、|すでにひとつの答えだ。")
};

if (typeof module !== "undefined") module.exports = JA;
