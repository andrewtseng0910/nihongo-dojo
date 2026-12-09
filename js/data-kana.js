window.LearnJP = window.LearnJP || {};

LearnJP.escapeHtml = function (str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

LearnJP.formatRuby = function (str) {
  if (!str) return "";
  const escaped = LearnJP.escapeHtml(str);
  return escaped.replace(/\{([^|{}]+)\|([^|{}]+)\}/g, function (_, kanji, reading) {
    return "<ruby>" + kanji + "<rt>" + reading + "</rt></ruby>";
  });
};

LearnJP.stripRuby = function (str) {
  if (!str) return "";
  return String(str).replace(/\{([^|{}]+)\|([^|{}]+)\}/g, "$1");
};

LearnJP.KanaData = {
  seion: [
    // あ行
    { hira: "あ", kata: "ア", romaji: "a", originHira: "安", originKata: "阿", tip: "草書「安」字演變而來，像一個人張口「啊」地叫", example: "{朝|あさ} (早晨)" },
    { hira: "い", kata: "イ", romaji: "i", originHira: "以", originKata: "伊", tip: "「以」字左右兩筆簡化而成，像兩根直立的竹子", example: "{犬|いぬ} (狗)" },
    { hira: "う", kata: "ウ", romaji: "u", originHira: "宇", originKata: "宇", tip: "「宇」字寶蓋頭簡化，像彎腰發出「嗚」的聲音", example: "{海|うみ} (大海)" },
    { hira: "え", kata: "エ", romaji: "e", originHira: "衣", originKata: "江", tip: "片假名「エ」像工人的工，平假名像「衣」的草書", example: "{駅|えき} (車站)" },
    { hira: "お", kata: "オ", romaji: "o", originHira: "於", originKata: "於", tip: "由「於」演變，像打高爾夫揮桿喊「喔！」", example: "{お茶|おちゃ} (茶)" },
    // か行
    { hira: "か", kata: "カ", romaji: "ka", originHira: "加", originKata: "加", tip: "來自漢字「加」左半邊的「力」，片假名就是「カ」", example: "{傘|かさ} (雨傘)" },
    { hira: "き", kata: "キ", romaji: "ki", originHira: "幾", originKata: "幾", tip: "字形非常像一把鑰匙 (Key)，很好聯想發音 ki", example: "{木|き} (樹木)" },
    { hira: "く", kata: "ク", romaji: "ku", originHira: "久", originKata: "久", tip: "像鳥兒尖尖的嘴巴，或者哭泣時皺起的眉頭", example: "{靴|くつ} (鞋子)" },
    { hira: "け", kata: "ケ", romaji: "ke", originHira: "計", originKata: "介", tip: "來自「計」字左邊的言字旁加上右邊一豎", example: "{今朝|けさ} (今早)" },
    { hira: "こ", kata: "コ", romaji: "ko", originHira: "己", originKata: "己", tip: "上下兩條弧線，像「己」字的頭尾簡寫", example: "{子供|こども} (小孩)" },
    // さ行
    { hira: "さ", kata: "サ", romaji: "sa", originHira: "左", originKata: "散", tip: "草書「左」字，片假名「サ」像草字頭 (散)", example: "{桜|さくら} (櫻花)" },
    { hira: "し", kata: "シ", romaji: "shi", originHira: "之", originKata: "之", tip: "平假名像一根釣魚鉤 (fishing)，讀作 shi", example: "{塩|しお} (鹽)" },
    { hira: "す", kata: "ス", romaji: "su", originHira: "寸", originKata: "須", tip: "中間捲一個圈，發音介於「斯」與「蘇」之間", example: "{寿司|すし} (壽司)" },
    { hira: "せ", kata: "セ", romaji: "se", originHira: "世", originKata: "世", tip: "幾乎就是繁體字「世」的簡化筆畫", example: "{先生|せんせい} (老師)" },
    { hira: "そ", kata: "ソ", romaji: "so", originHira: "曾", originKata: "曾", tip: "來自「曾」字的草書連筆", example: "{空|そら} (天空)" },
    // た行
    { hira: "た", kata: "タ", romaji: "ta", originHira: "太", originKata: "多", tip: "平假名來自「太」，左邊一撇橫像英文字母 t + a", example: "{卵|たまご} (雞蛋)" },
    { hira: "ち", kata: "チ", romaji: "chi", originHira: "知", originKata: "千", tip: "平假名長得像數字 5，片假名來自「千」", example: "{地図|ちず} (地圖)" },
    { hira: "つ", kata: "ツ", romaji: "tsu", originHira: "川", originKata: "川", tip: "平假名像海嘯捲起的大浪 (tsunami)，發音嘴型收緊", example: "{月|つき} (月亮)" },
    { hira: "て", kata: "テ", romaji: "te", originHira: "天", originKata: "天", tip: "來自漢字「天」的草書，片假名也保留「天」的上半部", example: "{手紙|てがみ} (信)" },
    { hira: "と", kata: "ト", romaji: "to", originHira: "止", originKata: "止", tip: "像腳趾頭 (toe) 上插了一根刺", example: "{時計|とけい} (時鐘)" },
    // な行
    { hira: "な", kata: "ナ", romaji: "na", originHira: "奈", originKata: "奈", tip: "來自「奈」字左上與下方的「示」簡寫", example: "{夏|なつ} (夏天)" },
    { hira: "に", kata: "ニ", romaji: "ni", originHira: "仁", originKata: "二", tip: "片假名就是漢字「二」，日語的「二」剛好也讀作 ni", example: "{肉|にく} (肉)" },
    { hira: "ぬ", kata: "ヌ", romaji: "nu", originHira: "奴", originKata: "奴", tip: "與「め」很像，但「ぬ」右下角多了一個小圈結尾", example: "{布|ぬの} (布料)" },
    { hira: "ね", kata: "ネ", romaji: "ne", originHira: "祢", originKata: "祢", tip: "左邊一豎加上右邊像貓咪 (neko) 捲起的尾巴", example: "{猫|ねこ} (貓)" },
    { hira: "の", kata: "ノ", romaji: "no", originHira: "乃", originKata: "乃", tip: "一筆畫圓圈，常作為「的」助詞使用，來自「乃」", example: "{飲|の}む (喝)" },
    // は行
    { hira: "は", kata: "ハ", romaji: "ha", originHira: "波", originKata: "八", tip: "片假名是「八」，平假名左豎右「は」像大笑 ha", example: "{花|はな} (花)" },
    { hira: "ひ", kata: "ヒ", romaji: "hi", originHira: "比", originKata: "比", tip: "平假名像微笑的嘴巴「嘻嘻 (hi)」", example: "{人|ひと} (人)" },
    { hira: "ふ", kata: "フ", romaji: "fu", originHira: "不", originKata: "不", tip: "不咬下唇、雙唇輕吹氣的 fu，來自草書「不」", example: "{冬|ふゆ} (冬天)" },
    { hira: "へ", kata: "ヘ", romaji: "he", originHira: "部", originKata: "部", tip: "平假名與片假名長得幾乎一樣！像一座小山峰", example: "{部屋|へや} (房間)" },
    { hira: "ほ", kata: "ホ", romaji: "ho", originHira: "保", originKata: "保", tip: "比「は」多上面一橫，注意右邊豎畫不出頭", example: "{本|ほん} (書)" },
    // ま行
    { hira: "ま", kata: "マ", romaji: "ma", originHira: "末", originKata: "末", tip: "來自「末」字的草書，兩橫加上一豎捲圈", example: "{町|まち} (城鎮)" },
    { hira: "み", kata: "ミ", romaji: "mi", originHira: "美", originKata: "三", tip: "片假名是三條斜線「ミ」，平假名像連筆的「21」", example: "{水|みず} (水)" },
    { hira: "む", kata: "ム", romaji: "mu", originHira: "武", originKata: "牟", tip: "像牛角加一點，聯想牛叫「哞 (mu)」", example: "{虫|むし} (蟲)" },
    { hira: "め", kata: "メ", romaji: "me", originHira: "女", originKata: "女", tip: "與「ぬ」長得像，但結尾沒有小圓圈！來自「女」", example: "{目|め} (眼睛)" },
    { hira: "も", kata: "モ", romaji: "mo", originHira: "毛", originKata: "毛", tip: "非常像漢字「毛」把上面一撇去掉", example: "{森|もり} (森林)" },
    // や行 (3 chars + 2 spacers)
    { hira: "や", kata: "ヤ", romaji: "ya", originHira: "也", originKata: "也", tip: "來自草書「也」，平片假名形狀相近", example: "{山|やま} (山)" },
    null,
    { hira: "ゆ", kata: "ユ", romaji: "yu", originHira: "由", originKata: "由", tip: "平假名像熱水澡標誌，溫泉常用「ゆ」表示湯", example: "{雪|ゆき} (雪)" },
    null,
    { hira: "よ", kata: "ヨ", romaji: "yo", originHira: "与", originKata: "與", tip: "來自「与」字，片假名像反過來的英文字母 E", example: "{夜|よる} (夜晚)" },
    // ら行
    { hira: "ら", kata: "ラ", romaji: "ra", originHira: "良", originKata: "良", tip: "像數字 5 的帽子歪掉，發音偏向輕彈舌的 la", example: "{来週|らいしゅう} (下週)" },
    { hira: "り", kata: "リ", romaji: "ri", originHira: "利", originKata: "利", tip: "來自「利」字右邊的立刀旁「刂」", example: "{料理|りょうり} (料理)" },
    { hira: "る", kata: "ル", romaji: "ru", originHira: "留", originKata: "流", tip: "長得像數字 3 底下打個結，「ろ」則沒有打結", example: "{留守|るす} (不在家)" },
    { hira: "れ", kata: "レ", romaji: "re", originHira: "礼", originKata: "礼", tip: "左豎右勾，結尾往上揚；注意與「ね」「わ」區分", example: "{歴史|れきし} (歷史)" },
    { hira: "ろ", kata: "ロ", romaji: "ro", originHira: "呂", originKata: "呂", tip: "片假名就是方框「ロ」，平假名像沒有圈的「る」", example: "{六|ろく} (六)" },
    // わ行 (2 chars + 3 spacers)
    { hira: "わ", kata: "ワ", romaji: "wa", originHira: "和", originKata: "和", tip: "右邊大圓弧像「和」字的口部簡化", example: "{私|わたし} (我)" },
    null,
    null,
    null,
    { hira: "を", kata: "ヲ", romaji: "wo (o)", originHira: "遠", originKata: "乎", tip: "現代日語幾乎專用於受詞助詞「を」，讀音同「お」", example: "{本|ほん}を{読|よ}む (讀書)" },
    // ん (1 char + 4 spacers)
    { hira: "ん", kata: "ン", romaji: "n", originHira: "无", originKata: "尓", tip: "唯一不能放在詞首的鼻音，像英文字母 h 的連筆", example: "{日本|にほん} (日本)" },
    null,
    null,
    null,
    null
  ],

  dakuon: [
    { hira: "が", kata: "ガ", romaji: "ga", example: "{学校|がっこう} (學校)" },
    { hira: "ぎ", kata: "ギ", romaji: "gi", example: "{銀行|ぎんこう} (銀行)" },
    { hira: "ぐ", kata: "グ", romaji: "gu", example: "{具合|ぐあい} (身體狀況)" },
    { hira: "げ", kata: "ゲ", romaji: "ge", example: "{元気|げんき} (有精神)" },
    { hira: "ご", kata: "ゴ", romaji: "go", example: "{ご飯|ごはん} (白飯/餐點)" },

    { hira: "ざ", kata: "ザ", romaji: "za", example: "{雑誌|ざっし} (雜誌)" },
    { hira: "じ", kata: "ジ", romaji: "ji", example: "{時間|じかん} (時間)" },
    { hira: "ず", kata: "ズ", romaji: "zu", example: "{地図|ちず} (地圖)" },
    { hira: "ぜ", kata: "ゼ", romaji: "ze", example: "{全部|ぜんぶ} (全部)" },
    { hira: "ぞ", kata: "ゾ", romaji: "zo", example: "{家族|かぞく} (家人)" },

    { hira: "だ", kata: "ダ", romaji: "da", example: "{大学|だいがく} (大學)" },
    { hira: "ぢ", kata: "ヂ", romaji: "ji (di)", example: "{鼻血|はなぢ} (流鼻血)" },
    { hira: "づ", kata: "ヅ", romaji: "zu (du)", example: "{続|つづ}く (持續)" },
    { hira: "で", kata: "デ", romaji: "de", example: "{電車|でんしゃ} (電車)" },
    { hira: "ど", kata: "ド", romaji: "do", example: "{友達|ともだち} (朋友)" },

    { hira: "ば", kata: "バ", romaji: "ba", example: "{鞄|かばん} (包包)" },
    { hira: "び", kata: "ビ", romaji: "bi", example: "{病院|びょういん} (醫院)" },
    { hira: "ぶ", kata: "ブ", romaji: "bu", example: "{豚肉|ぶたにく} (豬肉)" },
    { hira: "べ", kata: "ベ", romaji: "be", example: "{勉強|べんきょう} (學習)" },
    { hira: "ぼ", kata: "ボ", romaji: "bo", example: "{帽子|ぼうし} (帽子)" },

    { hira: "ぱ", kata: "パ", romaji: "pa", example: "パン (麵包)" },
    { hira: "ぴ", kata: "ピ", romaji: "pi", example: "{鉛筆|えんぴつ} (鉛筆)" },
    { hira: "ぷ", kata: "プ", romaji: "pu", example: "{切符|きっぷ} (車票)" },
    { hira: "ぺ", kata: "ペ", romaji: "pe", example: "ペン (筆)" },
    { hira: "ぽ", kata: "ポ", romaji: "po", example: "{散歩|さんぽ} (散步)" }
  ],

  youon: [
    { hira: "きゃ", kata: "キャ", romaji: "kya", example: "{客|きゃく} (客人)" },
    { hira: "きゅ", kata: "キュ", romaji: "kyu", example: "{九|きゅう} (九)" },
    { hira: "きょ", kata: "キョ", romaji: "kyo", example: "{今日|きょう} (今天)" },

    { hira: "しゃ", kata: "シャ", romaji: "sha", example: "{写真|しゃしん} (照片)" },
    { hira: "しゅ", kata: "シュ", romaji: "shu", example: "{趣味|しゅみ} (興趣)" },
    { hira: "しょ", kata: "ショ", romaji: "sho", example: "{図書館|としょかん} (圖書館)" },

    { hira: "ちゃ", kata: "チャ", romaji: "cha", example: "{お茶|おちゃ} (茶)" },
    { hira: "ちゅ", kata: "チュ", romaji: "chu", example: "{中国|ちゅうごく} (中國)" },
    { hira: "ちょ", kata: "チョ", romaji: "cho", example: "ちょっと (稍微)" },

    { hira: "にゃ", kata: "ニャ", romaji: "nya", example: "にゃんこ (貓咪)" },
    { hira: "にゅ", kata: "ニュ", romaji: "nyu", example: "{牛乳|ぎゅうにゅう} (牛奶)" },
    { hira: "にょ", kata: "ニョ", romaji: "nyo", example: "{女房|にょうぼう} (妻子)" },

    { hira: "ひゃ", kata: "ヒャ", romaji: "hya", example: "{百|ひゃく} (百)" },
    { hira: "ひゅ", kata: "ヒュ", romaji: "hyu", example: "ヒュッテ (山屋)" },
    { hira: "ひょ", kata: "ヒョ", romaji: "hyo", example: "{表|ひょう} (表格)" },

    { hira: "みゃ", kata: "ミャ", romaji: "mya", example: "{脈|みゃく} (脈搏)" },
    { hira: "みゅ", kata: "ミュ", romaji: "myu", example: "ミュージック (音樂)" },
    { hira: "みょ", kata: "ミョ", romaji: "myo", example: "{名字|みょうじ} (姓氏)" },

    { hira: "りゃ", kata: "リャ", romaji: "rya", example: "{省略|しょうりゃく} (省略)" },
    { hira: "りゅ", kata: "リュ", romaji: "ryu", example: "{留学|りゅうがく} (留學)" },
    { hira: "りょ", kata: "リョ", romaji: "ryo", example: "{旅行|りょこう} (旅行)" },

    { hira: "ぎゃ", kata: "ギャ", romaji: "gya", example: "{逆|ぎゃく} (相反)" },
    { hira: "ぎゅ", kata: "ギュ", romaji: "gyu", example: "{牛肉|ぎゅうにく} (牛肉)" },
    { hira: "ぎょ", kata: "ギョ", romaji: "gyo", example: "{餃子|ぎょうざ} (餃子)" },

    { hira: "じゃ", kata: "ジャ", romaji: "ja", example: "じゃあね (待會見)" },
    { hira: "じゅ", kata: "ジュ", romaji: "ju", example: "{授業|じゅぎょう} (課程)" },
    { hira: "じょ", kata: "ジョ", romaji: "jo", example: "{上手|じょうず} (擅長)" },

    { hira: "びゃ", kata: "ビャ", romaji: "bya", example: "{三百|さんびゃく} (三百)" },
    { hira: "びゅ", kata: "ビュ", romaji: "byu", example: "ビュー (視野)" },
    { hira: "びょ", kata: "ビョ", romaji: "byo", example: "{病院|びょういん} (醫院)" },

    { hira: "ぴゃ", kata: "ピャ", romaji: "pya", example: "{六百|ろっぴゃく} (六百)" },
    { hira: "ぴゅ", kata: "ピュ", romaji: "pyu", example: "コンピュータ (電腦)" },
    { hira: "ぴょ", kata: "ピョ", romaji: "pyo", example: "{発表|はっぴょう} (發表)" }
  ]
};
