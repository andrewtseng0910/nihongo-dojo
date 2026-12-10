window.LearnJP = window.LearnJP || {};

LearnJP.CourseData = {
  levels: {
    beginner: {
      id: "beginner",
      name: "初級 (N5 入門)",
      shortName: "初級 N5",
      icon: "🌱",
      dailyXpGoal: 50,
      description: "從五十音、基本問候、點餐購物到核心助詞與ます形，打穩日語溝通基礎。"
    },
    intermediate: {
      id: "intermediate",
      name: "中級 (N4–N3 進階)",
      shortName: "中級 N4-N3",
      icon: "🌿",
      dailyXpGoal: 80,
      description: "掌握て形活用、經驗與計畫表達、授受動詞與自然日常會話。"
    },
    advanced: {
      id: "advanced",
      name: "高級 (N2–N1 精修)",
      shortName: "高級 N2-N1",
      icon: "🍁",
      dailyXpGoal: 100,
      description: "精通商務敬語實戰、高階書面句型與語感細微辨析，邁向流利母語級表達。"
    }
  },

  units: [
    // ==================== 初級 (Beginner) ====================
    {
      id: "b-u1",
      level: "beginner",
      order: 1,
      icon: "👋",
      title: "日常問候與自我介紹",
      subtitle: "〜は〜です / 〜じゃありません / 初次見面寒暄",
      xpReward: 40,
      grammarNotes: [
        {
          pattern: "A は B です",
          explain: "「A 是 B」。助詞「は」標示主題（此時讀作 wa），句尾加上「です」表示禮貌肯定。",
          example: "{私|わたし}は{学生|がくせい}です。（我是學生。）"
        },
        {
          pattern: "A は B じゃありません",
          explain: "「A 不是 B」。為「です」的禮貌否定形（較正式書面可用「ではありません」）。",
          example: "{田中|たなか}さんは{先生|せんせい}じゃありません。（田中先生不是老師。）"
        },
        {
          pattern: "〜ですか",
          explain: "在句尾加上疑問助詞「か」，即可將肯定句轉為疑問句，語調微揚。",
          example: "お{名前|なまえ}は{何|なん}ですか。（請問您叫什麼名字？）"
        }
      ],
      vocabPreview: [
        { jp: "{私|わたし}", romaji: "watashi", meaning: "我" },
        { jp: "{学生|がくせい}", romaji: "gakusei", meaning: "學生" },
        { jp: "{会社員|かいしゃいん}", romaji: "kaishain", meaning: "上班族" },
        { jp: "よろしくお{願|ねが}いします", romaji: "yoroshiku onegaishimasu", meaning: "請多多指教" }
      ],
      questions: [
        {
          id: "b-u1-q1",
          type: "choice",
          prompt: "選出最適合的日語回應：「初次見面，請多多指教。」",
          jpSentence: "はじめまして、＿＿＿。",
          audioText: "はじめまして、よろしくおねがいします。",
          options: [
            "よろしくお{願|ねが}いします",
            "おやすみなさい",
            "ごちそうさまでした",
            "いってきます"
          ],
          answer: 0,
          explanation: "「はじめまして」（初次見面）常搭配「よろしくお願（ねが）いします」（請多指教）作為自我介紹的固定寒暄。"
        },
        {
          id: "b-u1-q2",
          type: "typing",
          prompt: "【填空打字】填入正確的主題助詞：「我是台灣人。」",
          jpSentence: "{私|わたし} ＿＿ {台湾人|たいわんじん}です。",
          audioText: "わたしはたいわんじんです。",
          placeholder: "請輸入 1 個平假名助詞（如：は）",
          hint: "提示：讀作 wa，寫作平假名「は」的主題助詞",
          acceptedAnswers: ["は", "ha"],
          displayAnswer: "は",
          explanation: "「は」作為主題助詞使用時讀作「wa」，用來指出句子談論的主角（私）。"
        },
        {
          id: "b-u1-q3",
          type: "builder",
          prompt: "重組句子：「佐藤先生不是老師。」",
          tiles: ["{佐藤|さとう}さんは", "{先生|せんせい}", "じゃありません。", "です。", "を"],
          answerTiles: ["{佐藤|さとう}さんは", "{先生|せんせい}", "じゃありません。"],
          audioText: "さとうさんはせんせいじゃありません。",
          explanation: "名詞句的禮貌否定為「名詞 + じゃありません」，因此接在「先生」後面。"
        },
        {
          id: "b-u1-q4",
          type: "listening",
          prompt: "聆聽日語發音，選出正確的中文意思：",
          audioText: "おはようございます。きょうもげんきですね。",
          phoneticHint: "Ohayō gozaimasu. Kyō mo genki desu ne.",
          options: [
            "早安。今天也很有精神呢。",
            "晚安。明天見喔。",
            "午安。請問要去哪裡呢？",
            "謝謝。我吃飽了。"
          ],
          answer: 0,
          explanation: "「おはようございます」是禮貌的「早安」；「元気（げんき）ですね」意指「很有精神呢」。"
        },
        {
          id: "b-u1-q5",
          type: "choice",
          prompt: "當別人向你說「ありがとうございます」時，最自然的禮貌回應是？",
          jpSentence: "A：ありがとうございます。 / B：＿＿＿。",
          audioText: "いいえ、どういたしまして。",
          options: [
            "いいえ、どういたしまして",
            "すみません、わかりません",
            "はい、そうですか",
            "いただきます"
          ],
          answer: 0,
          explanation: "「どういたしまして」是「不客氣」的意思，前面加上「いいえ」顯得更謙虛自然。"
        }
      ]
    },
    {
      id: "b-u2",
      level: "beginner",
      order: 2,
      icon: "🍜",
      title: "餐廳點餐與購物",
      subtitle: "〜をください / 數量詞 / これ・それ・あれ / 多少錢",
      xpReward: 40,
      grammarNotes: [
        {
          pattern: "名詞 + を + ください",
          explain: "「請給我⋯⋯」。在餐廳點餐或商店購物時最實用的萬用句型。",
          example: "コーヒーを{二|ふた}つください。（請給我兩杯咖啡。）"
        },
        {
          pattern: "これ・それ・あれ",
          explain: "指示物品的代名詞：「これ」指離自己近的「這個」；「それ」指離對方近的「那個」；「あれ」指離雙方都遠的「那個」。",
          example: "すみません、これはいくらですか。（不好意思，這個多少錢？）"
        },
        {
          pattern: "通用數量詞：一つ・二つ・三つ",
          explain: "忘記專用單位詞（如杯、本、枚）時，1～10 可先用萬用數量詞「ひとつ、ふたつ、みっつ、よっつ、いつつ⋯⋯」。",
          example: "ラーメンを{一|ひと}つお{願|ねが}いします。（麻煩來一碗拉麵。）"
        }
      ],
      vocabPreview: [
        { jp: "お{水|みず}", romaji: "omizu", meaning: "水" },
        { jp: "お{会計|かいけい}", romaji: "okaikei", meaning: "結帳" },
        { jp: "いくら", romaji: "ikura", meaning: "多少錢" },
        { jp: "{美味|おい}しい", romaji: "oishii", meaning: "好吃" }
      ],
      questions: [
        {
          id: "b-u2-q1",
          type: "choice",
          prompt: "在咖啡廳想點「一杯冰咖啡」，該怎麼說最自然？",
          jpSentence: "アイスコーヒーを＿＿＿。",
          audioText: "アイスコーヒーをひとつください。",
          options: [
            "{一|ひと}つください",
            "{一|ひと}つあります",
            "{一|いち}ですか",
            "{一|ひと}つです"
          ],
          answer: 0,
          explanation: "點餐時用「物品 + を + 數量 + ください」（請給我⋯⋯）。"
        },
        {
          id: "b-u2-q2",
          type: "builder",
          prompt: "重組句子：「不好意思，請問這件多少錢？」",
          tiles: ["すみません、", "これは", "いくら", "ですか。", "だれ"],
          answerTiles: ["すみません、", "これは", "いくら", "ですか。"],
          audioText: "すみません、これはいくらですか。",
          explanation: "「いくら」用來詢問價格多少錢；詢問離自己近的物品使用「これ」。"
        },
        {
          id: "b-u2-q3",
          type: "listening",
          prompt: "聽聽看店員或客人說了什麼：",
          audioText: "すみません、おかいけいをおねがいします。",
          phoneticHint: "Sumimasen, okaikei o onegaishimasu.",
          options: [
            "不好意思，麻煩幫我結帳。",
            "不好意思，請給我菜單。",
            "請問洗手間在哪裡？",
            "這道料理非常好吃。"
          ],
          answer: 0,
          explanation: "「お会計（おかいけい）」是結帳的意思，在餐廳吃完飯時可直接說「お会計をお願いします」。"
        },
        {
          id: "b-u2-q4",
          type: "typing",
          prompt: "【填空打字】店員手中拿著一件外套，你想指對方手上的那件說「請讓我看一下那個」，請打出指示代名詞：",
          jpSentence: "すみません、＿＿を{見|み}せてください。",
          audioText: "すみません、それをみせてください。",
          placeholder: "請輸入 2 個平假名（これ／それ／あれ）",
          hint: "提示：離聽話者（店員）較近的物品用 そ 系代名詞",
          acceptedAnswers: ["それ", "sore"],
          displayAnswer: "それ",
          explanation: "離聽話者（店員）較近、離說話者較遠的物品，指示代名詞要用「それ」。"
        },
        {
          id: "b-u2-q5",
          type: "choice",
          prompt: "「三個飯糰」的通用日語數量詞說法是？",
          jpSentence: "おにぎりを＿＿＿ください。",
          audioText: "おにぎりをみっつください。",
          options: [
            "{三|みっ}つ",
            "{二|ふた}つ",
            "{四|よっ}つ",
            "{五|いつ}つ"
          ],
          answer: 0,
          explanation: "萬用數量詞 1～5 分別為：ひとつ(1)、ふたつ(2)、みっつ(3)、よっつ(4)、いつつ(5)。"
        }
      ]
    },
    {
      id: "b-u3",
      level: "beginner",
      order: 3,
      icon: "🚃",
      title: "時間、移動與核心助詞",
      subtitle: "時間 に / 工具・場所 で / 方向 へ / ます・ました",
      xpReward: 40,
      grammarNotes: [
        {
          pattern: "時間點 + に",
          explain: "具體時間點（如幾點、星期幾、幾月幾日）後接助詞「に」；但「今日、明日、毎日」等相對時間詞不加「に」。",
          example: "{七時|しちじ}に{起|お}きます。（七點起床。）"
        },
        {
          pattern: "交通工具 + で + 行きます",
          explain: "助詞「で」標示使用的交通手段、工具或語言；動作發生的場所也使用「で」。",
          example: "{電車|でんしゃ}で{会社|かいしゃ}へ{行|い}きます。（搭電車去公司。）"
        },
        {
          pattern: "ます形時態變化",
          explain: "現在/未來肯定「〜ます」、現在/未來否定「〜ません」、過去肯定「〜ました」、過去否定「〜ませんでした」。",
          example: "{昨日|きのう}、{日本映画|にほんえいが}を{見|み}ました。（昨天看了日本電影。）"
        }
      ],
      vocabPreview: [
        { jp: "{電車|でんしゃ}", romaji: "densha", meaning: "電車" },
        { jp: "{毎日|まいにち}", romaji: "mainichi", meaning: "每天" },
        { jp: "{昨日|きのう}", romaji: "kinō", meaning: "昨天" },
        { jp: "{図書館|としょかん}", romaji: "toshokan", meaning: "圖書館" }
      ],
      questions: [
        {
          id: "b-u3-q1",
          type: "typing",
          prompt: "【填空打字】填入正確的交通工具助詞：「我搭巴士去學校。」",
          jpSentence: "{私|わたし}はバス＿＿{学校|がっこう}へ{行|い}きます。",
          audioText: "わたしはバスでがっこうへいきます。",
          placeholder: "請輸入 1 個平假名助詞（如：で）",
          hint: "提示：表示交通工具與手段的助詞",
          acceptedAnswers: ["で", "de"],
          displayAnswer: "で",
          explanation: "表示搭乘的交通工具時，使用助詞「で」（手段、方法）。"
        },
        {
          id: "b-u3-q2",
          type: "builder",
          prompt: "重組句子：「昨天晚上在餐廳吃了壽司。」",
          tiles: ["{昨日|きのう}の{夜|よる}、", "レストランで", "{寿司|すし}を", "{食|た}べました。", "{食|た}べます。"],
          answerTiles: ["{昨日|きのう}の{夜|よる}、", "レストランで", "{寿司|すし}を", "{食|た}べました。"],
          audioText: "きのうのよる、レストランですしをたべました。",
          explanation: "因為主詞時間是「昨天晚上」，動詞必須使用過去式「食べました」，動作發生的場所餐廳後接「で」。"
        },
        {
          id: "b-u3-q3",
          type: "listening",
          prompt: "聆聽句子，選出正確的中文翻譯：",
          audioText: "まいにち、ろくじにおきて、こうえんをさんぽします。",
          phoneticHint: "Mainichi, rokuji ni okite, kōen o sanpo shimasu.",
          options: [
            "每天六點起床，然後在公園散步。",
            "每天八點睡覺，然後去圖書館讀書。",
            "昨天六點搭電車去公園。",
            "明天早上七點要和朋友吃早餐。"
          ],
          answer: 0,
          explanation: "「六時に起き（お）きて」（六點起床），「公園（こうえん）を散歩（さんぽ）します」（在公園散步）。"
        },
        {
          id: "b-u3-q4",
          type: "choice",
          prompt: "下列哪一個句子「不需要」加時間助詞「に」？",
          jpSentence: "正確的語法判斷：",
          audioText: "あした、ともだちにあいます。",
          options: [
            "{明日|あした}、{友達|ともだち}に{会|あ}います。",
            "{明日|あした}に、{友達|ともだち}に{会|あ}います。",
            "{七時|しちじ}、{友達|ともだち}に{会|あ}います。",
            "{日曜日|にちようび}、{六時|ろくじ}{起|お}きます。"
          ],
          answer: 0,
          explanation: "「明日（明天）」「今日（今天）」「毎日（每天）」等相對時間詞後面不加「に」；具體時刻如「七時に」則需要加「に」。"
        },
        {
          id: "b-u3-q5",
          type: "choice",
          prompt: "「昨天沒有看電視。」的正確動詞變化是？",
          jpSentence: "{昨日|きのう}、テレビを＿＿＿。",
          audioText: "きのう、テレビをみませんでした。",
          options: [
            "{見|み}ませんでした",
            "{見|み}ません",
            "{見|み}ました",
            "{見|み}ます"
          ],
          answer: 0,
          explanation: "「過去否定」的禮貌形是「〜ませんでした」（昨天沒有做某事）。"
        }
      ]
    },

    // ==================== 中級 (Intermediate) ====================
    {
      id: "i-u1",
      level: "intermediate",
      order: 1,
      icon: "🙏",
      title: "動詞て形與請求・許可",
      subtitle: "〜てください / 〜てもいいですか / 〜てはいけません",
      xpReward: 45,
      grammarNotes: [
        {
          pattern: "動詞て形 + ください",
          explain: "禮貌地請求對方做某事（「請⋯⋯」）。第一類動詞需注意音便規則（う・つ・る→って，む・ぶ・ぬ→んで，く→いて，ぐ→いで）。",
          example: "ここに{名前|なまえ}を{書|か}いてください。（請在這裡寫上名字。）"
        },
        {
          pattern: "動詞て形 + もいいですか",
          explain: "詢問對方的許可（「可以⋯⋯嗎？」）。回答許可常用「はい、いいですよ」。",
          example: "ここで{写真|しゃしん}を{撮|と}ってもいいですか。（可以在這裡拍照嗎？）"
        },
        {
          pattern: "動詞て形 + はいけません",
          explain: "表示禁止或規定不允許（「不可以⋯⋯」）。",
          example: "{美術館|びじゅつかん}の{中|なか}で{走|はし}ってはいけません。（不可以在美術館裡面奔跑。）"
        }
      ],
      vocabPreview: [
        { jp: "{写真|しゃしん}を{撮|と}る", romaji: "shashin o toru", meaning: "拍照" },
        { jp: "{説明|せつめい}する", romaji: "setsumei suru", meaning: "說明" },
        { jp: "{禁煙|きんえん}", romaji: "kin'en", meaning: "禁菸" },
        { jp: "ゆっくり", romaji: "yukkuri", meaning: "慢慢地" }
      ],
      questions: [
        {
          id: "i-u1-q1",
          type: "typing",
          prompt: "【動詞變化打字】將「待つ（等待）」改為「て形＋ください」：「不好意思，請稍等一下。」",
          jpSentence: "すみません、ちょっと＿＿＿。",
          audioText: "すみません、ちょっとまってください。",
          placeholder: "請輸入日文（平假名或漢字皆可，如：まってください）",
          hint: "提示：五段動詞字尾「つ」變促音便「って」＋ください",
          acceptedAnswers: ["待ってください", "まってください", "mattekudasai"],
          displayAnswer: "{待|ま}ってください（まってください）",
          explanation: "五段動詞字尾「つ」在變成て形時發生促音便「って」，故為「待ってください」。"
        },
        {
          id: "i-u1-q2",
          type: "builder",
          prompt: "重組句子：「請問可以使用這支筆嗎？」",
          tiles: ["このペンを", "{使|つか}っても", "いい", "ですか。", "いけません"],
          answerTiles: ["このペンを", "{使|つか}っても", "いい", "ですか。"],
          audioText: "このペンをつかってもいいですか。",
          explanation: "徵詢許可句型為「動詞て形 + もいいですか」。「使う」的て形為「使って」。"
        },
        {
          id: "i-u1-q3",
          type: "listening",
          prompt: "聽聽看對方提出什麼請求：",
          audioText: "すみません、もう少しゆっくりはなしていただけませんか。",
          phoneticHint: "Sumimasen, mō sukoshi yukkuri hanashite itadakemasen ka.",
          options: [
            "不好意思，可以請您說慢一點嗎？",
            "不好意思，請問這裡可以拍照嗎？",
            "不好意思，請再寫一次名字。",
            "請問車站要怎麼走呢？"
          ],
          answer: 0,
          explanation: "「もう少しゆっくり」是「再慢一點」，「話していただけませんか」是比「話してください」更委婉客氣的請求。"
        },
        {
          id: "i-u1-q4",
          type: "choice",
          prompt: "看到標示「在此處禁止飲食」，下列哪句日語最符合？",
          jpSentence: "ここで{食|た}べたり{飲|の}んだり＿＿＿。",
          audioText: "ここでたべたりのんだりしてはいけません。",
          options: [
            "してはいけません",
            "してもいいです",
            "してください",
            "したことがあります"
          ],
          answer: 0,
          explanation: "「〜てはいけません」用來表示禁止事項，「不可以做某事」。"
        },
        {
          id: "i-u1-q5",
          type: "choice",
          prompt: "動詞「{泳|およ}ぐ（游泳）」的正確て形是？",
          jpSentence: "ここで＿＿も大丈夫ですか。",
          audioText: "ここでおよいでもだいじょうぶですか。",
          options: [
            "{泳|およ}いで",
            "{泳|およ}いて",
            "{泳|およ}って",
            "{泳|およ}んで"
          ],
          answer: 0,
          explanation: "字尾為「ぐ」的動詞變成て形時為濁音的「いで」（泳ぐ → 泳いで）。"
        }
      ]
    },
    {
      id: "i-u2",
      level: "intermediate",
      order: 2,
      icon: "🏔️",
      title: "經驗、計畫與能力變化",
      subtitle: "〜たことがある / 〜つもりだ / 〜ようになる / 〜ながら",
      xpReward: 45,
      grammarNotes: [
        {
          pattern: "動詞た形 + ことがある",
          explain: "表示過去曾經有過的經驗（「曾經⋯⋯過」）。否定為「〜たことがない」。",
          example: "{富士山|ふじさん}に{登|のぼ}ったことがあります。（我曾經爬過富士山。）"
        },
        {
          pattern: "動詞辭書形 / ない形 + つもりだ",
          explain: "表達說話人內心的打算與計畫（「打算要⋯⋯ / 打算不⋯⋯」）。",
          example: "{来年|らいねん}、{日本|にほん}へ{留学|りゅうがく}するつもりです。（明年打算去日本留學。）"
        },
        {
          pattern: "動詞可能形 + ようになる",
          explain: "表示原本做不到的事，經過練習或時間推移後「變得能夠⋯⋯了」。",
          example: "{日本語|にほんご}が{読|よ}めるようになりました。（變得能讀懂日文了。）"
        }
      ],
      vocabPreview: [
        { jp: "{富士山|ふじさん}", romaji: "Fujisan", meaning: "富士山" },
        { jp: "{留学|りゅうがく}する", romaji: "ryūgaku suru", meaning: "留學" },
        { jp: "{習慣|しゅうかん}", romaji: "shūkan", meaning: "習慣" },
        { jp: "だんだん", romaji: "dandan", meaning: "漸漸地" }
      ],
      questions: [
        {
          id: "i-u2-q1",
          type: "choice",
          prompt: "表達「我從來沒有吃過納豆」，空格應填入？",
          jpSentence: "{納豆|なっとう}を＿＿＿ことがありません。",
          audioText: "なっとうをたべたことがありません。",
          options: [
            "{食|た}べた",
            "{食|た}べる",
            "{食|た}べて",
            "{食|た}べない"
          ],
          answer: 0,
          explanation: "「曾經有過／沒有過某經驗」前面固定接動詞的「た形」（過去簡體形）＋ことがある／ない。"
        },
        {
          id: "i-u2-q2",
          type: "builder",
          prompt: "重組句子：「我一邊聽音樂，一邊唸書。」",
          tiles: ["{音楽|おんがく}を", "{聞|き}きながら、", "{勉強|べんきょう}して", "います。", "{聞|き}いて"],
          answerTiles: ["{音楽|おんがく}を", "{聞|き}きながら、", "{勉強|べんきょう}して", "います。"],
          audioText: "おんがくをききながら、べんきょうしています。",
          explanation: "「動詞ます形去ます + ながら」表示同時進行兩個動作（一邊⋯⋯一邊⋯⋯）。"
        },
        {
          id: "i-u2-q3",
          type: "listening",
          prompt: "聽聽看說話者今年的目標是什麼：",
          audioText: "ことしはまいにちさんじゅっぷん、にほんごをべんきょうするつもりです。",
          phoneticHint: "Kotoshi wa mainichi sanjuppun, nihongo o benkyō suru tsumori desu.",
          options: [
            "今年我打算每天學習日語三十分鐘。",
            "去年我曾經每天學習日語三小時。",
            "今年我打算放棄學習日語了。",
            "每天早上我都聽三十分鐘日語廣播。"
          ],
          answer: 0,
          explanation: "句尾使用「〜するつもりです」，表達今年打算執行的個人計畫。"
        },
        {
          id: "i-u2-q4",
          type: "choice",
          prompt: "表達「經過半年練習後，終於變得會說日文了」，最適合的句尾是？",
          jpSentence: "{半年|はんとし}{練習|れんしゅう}して、{日本語|にほんご}が{話|はな}せる＿＿＿。",
          audioText: "はんとしれんしゅうして、にほんごがはなせるようになりました。",
          options: [
            "ようになりました",
            "つもりでした",
            "ことがあります",
            "てしまいました"
          ],
          answer: 0,
          explanation: "「可能形 + ようになりました」表示能力從無到有的變化（「變得會⋯⋯了」）。"
        },
        {
          id: "i-u2-q5",
          type: "choice",
          prompt: "「明天不打算出門，想在家休息。」正確接續為？",
          jpSentence: "{明日|あした}は{出|で}かけ＿＿つもりです。",
          audioText: "あしたはでかけないつもりです。",
          options: ["ない", "なく", "なくて", "ません"],
          answer: 0,
          explanation: "「つもり」前面若表否定計畫（打算不做），需接動詞「ない形」（出かけないつもりです）。"
        }
      ]
    },
    {
      id: "i-u3",
      level: "intermediate",
      order: 3,
      icon: "🎁",
      title: "授受表現與情感語氣",
      subtitle: "〜てあげる / 〜てもらう / 〜てくれる / 〜てしまう",
      xpReward: 45,
      grammarNotes: [
        {
          pattern: "〜てあげる・〜てくれる・〜てもらう",
          explain: "「てあげる」是我幫別人做；「てくれる」是別人（主動）幫我做（主詞為對方）；「てもらう」是我請/得到別人幫我做（主詞為我）。",
          example: "{先輩|せんぱい}が{日本語|にほんご}を{教|おし}えてくれました。（學長教了我日文。）"
        },
        {
          pattern: "動詞て形 + しまう",
          explain: "兩種語氣：① 表示動作徹底完成；② 表示「不小心、遺憾地」發生了某事。口語常縮略為「〜ちゃう / 〜じゃう」。",
          example: "うっかり{傘|かさ}を{忘|わす}れてしまいました。（不小心忘記帶傘了。）"
        }
      ],
      vocabPreview: [
        { jp: "{先輩|せんぱい}", romaji: "senpai", meaning: "學長姐 / 前輩" },
        { jp: "{手伝|てつだ}う", romaji: "tetsudau", meaning: "幫忙" },
        { jp: "うっかり", romaji: "ukkari", meaning: "一不小心" },
        { jp: "{大切|たいせつ}にする", romaji: "taisetsu ni suru", meaning: "珍惜、重視" }
      ],
      questions: [
        {
          id: "i-u3-q1",
          type: "choice",
          prompt: "「朋友（主動）幫我搬了很重的行李」，主詞是「友達が」，句尾應該用？",
          jpSentence: "{友達|ともだち}が{重|おも}い{荷物|にもつ}を{持|も}って＿＿＿。",
          audioText: "ともだちがおもいにもつをもってくれました。",
          options: [
            "くれました",
            "あげました",
            "もらいました",
            "しまいました"
          ],
          answer: 0,
          explanation: "主詞是「朋友（が）」，動作受惠者是「我」，因此只能使用「〜てくれる（くれました）」。"
        },
        {
          id: "i-u3-q2",
          type: "builder",
          prompt: "重組句子：「我請老師幫我修改了作文。」",
          tiles: ["{先生|せんせい}に", "{作文|さくぶん}を", "{直|なお}して", "もらいました。", "くれました。"],
          answerTiles: ["{先生|せんせい}に", "{作文|さくぶん}を", "{直|なお}して", "もらいました。"],
          audioText: "せんせいにさくぶんをなおしてもらいました。",
          explanation: "句首省略的主詞為「私」，動作提供者（老師）後接助詞「に」，故搭配「〜てもらいました」。"
        },
        {
          id: "i-u3-q3",
          type: "listening",
          prompt: "聽這句話表達了什麼樣的心情？",
          audioText: "あ、でんしゃのなかにスマホをわすれてしまいました。",
          phoneticHint: "A, densha no naka ni sumaho o wasurete shimaimashita.",
          options: [
            "糟糕，我不小心把手機忘在電車上了！",
            "我終於在電車上買到新手機了！",
            "朋友幫我在電車上撿到了手機。",
            "請幫我把手機拿到電車上。"
          ],
          answer: 0,
          explanation: "「〜てしまいました」在這裡帶有懊惱、遺憾、不小心發生意外的語氣。"
        },
        {
          id: "i-u3-q4",
          type: "choice",
          prompt: "若想「主動提出要幫對方拿行李」，對長輩或不太熟的人不宜直接用「持ってあげます」，較禮貌的說法是？",
          jpSentence: "{荷物|にもつ}を＿＿＿か。",
          audioText: "にもつをもちましょうか。",
          options: [
            "お{持|も}ちしましょうか",
            "{持|も}ってあげます",
            "{持|も}ってくれます",
            "{持|も}ってしまいます"
          ],
          answer: 0,
          explanation: "「てあげる」對長輩使用會有施惠感；對長輩或客戶應改用謙讓表現「お＋ます形＋しましょうか」（或「持ちましょうか」）。"
        },
        {
          id: "i-u3-q5",
          type: "choice",
          prompt: "「這本厚厚的小說，我花了一晚就全部讀完了。」應選哪個語氣表現動作徹底完成？",
          jpSentence: "この{小説|しょうせつ}、{一晩|ひとばん}で全部{読|よ}んで＿＿＿。",
          audioText: "このしょうせつ、ひとばんでぜんぶよんでしまいました。",
          options: [
            "しまいました",
            "あげました",
            "おきました",
            "みました"
          ],
          answer: 0,
          explanation: "「〜てしまう」除了懊惱外，也常表示動作「徹底、完全做完」（全部讀完了）。"
        }
      ]
    },

    // ==================== 高級 (Advanced) ====================
    {
      id: "a-u1",
      level: "advanced",
      order: 1,
      icon: "💼",
      title: "商務敬語實戰（尊敬與謙讓）",
      subtitle: "いらっしゃる・おっしゃる / 参る・申し上げる・拝見する",
      xpReward: 50,
      grammarNotes: [
        {
          pattern: "尊敬語（抬高對方的動作）",
          explain: "用於客戶、上司或長輩的動作。特殊動詞：行く・来る・いる→いらっしゃる／おいでになる；言う→おっしゃる；見る→ご覧になる。",
          example: "{社長|しゃちょう}はもうお{帰|かえ}りになりました。（社長已經回去了。）"
        },
        {
          pattern: "謙譲語（壓低自己的動作以敬對方）",
          explain: "用於自己向對方報告、拜訪或承接業務。特殊動詞：行く・来る→参る／伺う；言う→申す／申し上げる；見る→拝見する。",
          example: "いただいた{資料|しりょう}を{拝見|はいけん}いたしました。（我已經拜讀過您寄來的資料了。）"
        }
      ],
      vocabPreview: [
        { jp: "{拝見|はいけん}する", romaji: "haiken suru", meaning: "拜讀、拜見（謙讓）" },
        { jp: "{伺|うかが}う", romaji: "ukagau", meaning: "拜訪、請教（謙讓）" },
        { jp: "ご{覧|らん}になる", romaji: "goran ni naru", meaning: "觀看（尊敬）" },
        { jp: "おっしゃる", romaji: "ossharu", meaning: "說（尊敬）" }
      ],
      questions: [
        {
          id: "a-u1-q1",
          type: "typing",
          prompt: "【敬語產出打字】向客戶說「已經拜讀貴公司寄來的企劃書了」（看之謙讓語＋いたしました）：",
          jpSentence: "お{送|おく}りいただいた{企画書|きかくしょ}を＿＿＿。",
          audioText: "おおくりいただいたきかくしょをはいけんいたしました。",
          placeholder: "請輸入日文謙讓語（如：はいけんいたしました）",
          hint: "提示：「看」的謙讓語「拝見（はいけん）」＋「いたしました」",
          acceptedAnswers: ["拝見いたしました", "はいけんいたしました", "haikenitashimashita"],
          displayAnswer: "{拝見|はいけん}いたしました（はいけんいたしました）",
          explanation: "「看」客戶提供的資料，是自己的動作，必須使用謙讓語「拝見する」搭配丁重語「いたします」。"
        },
        {
          id: "a-u1-q2",
          type: "builder",
          prompt: "重組商務敬語：「請稍候，部長馬上就過來。」",
          tiles: ["{部長|ぶちょう}は", "まもなく", "まいりますので、", "少々お{待|ま}ち", "ください。", "いらっしゃいますので、"],
          answerTiles: ["{部長|ぶちょう}は", "まもなく", "まいりますので、", "少々お{待|ま}ち", "ください。"],
          audioText: "ぶちょうはまもなくまいりますので、しょうしょうおまちください。",
          explanation: "對「社外客戶」提及「自己公司的部長」時，部長屬於己方（内），應使用謙讓語「まいります」，不可對己方上司用尊敬語！"
        },
        {
          id: "a-u1-q3",
          type: "listening",
          prompt: "聆聽商務電話應對，判斷其正確情境：",
          audioText: "おそれいりますが、ただいませきをはずしております。",
          phoneticHint: "Osoreirimasu ga, tadaima seki o hazushite orimasu.",
          options: [
            "非常抱歉，對方目前剛好暫離座位。",
            "非常抱歉，對方今天請假休假中。",
            "請您稍等，我立刻為您轉接分機。",
            "十分感謝您今天特地前來拜訪。"
          ],
          answer: 0,
          explanation: "「恐れ入ります（おそれいります）が」為商務道歉緩衝語；「席（せき）を外（はず）しております」意指暫時離開座位。"
        },
        {
          id: "a-u1-q4",
          type: "choice",
          prompt: "「田中老師剛才說過的話，真是發人深省。」（使用尊敬語）",
          jpSentence: "{田中|たなか}{先生|せんせい}がさきほど＿＿＿お{言葉|ことば}は、{誠|まこと}に{深|ふか}いです。",
          audioText: "たなかせんせいがさきほどおっしゃったおことばは、まことにふかいです。",
          options: [
            "おっしゃった",
            "{申|もう}し{上|あ}げた",
            "なさった",
            "いただいた"
          ],
          answer: 0,
          explanation: "「言う」的尊敬語是「おっしゃる」，過去式為「おっしゃった」。"
        },
        {
          id: "a-u1-q5",
          type: "choice",
          prompt: "下列哪句敬語用法「有誤（誤用）」？",
          jpSentence: "找出商務敬語常見的錯誤句：",
          audioText: "おきゃくさま、コーヒーをおのみになりますか。",
          options: [
            "{お客様|おきゃくさま}、こちらで{少々|しょうしょう}お{待|ま}ちしてください。",
            "{明日|あした}の{午後|ごご}、{御社|おんしゃ}へ{伺|うかが}います。",
            "{社長|しゃちょう}、こちらの{書類|しょるい}をご{覧|らん}いただけますか。",
            "{高橋|たかはし}と{申|もう}します。よろしくお願いいたします。"
          ],
          answer: 0,
          explanation: "「お＋ます形＋してください」是常見的敬語誤用！對客人請託等待時，應直接使用尊敬表現「お待ちください」或「お待ちいただけますか」，不能加上謙讓的「する」。"
        }
      ]
    },
    {
      id: "a-u2",
      level: "advanced",
      order: 2,
      icon: "📜",
      title: "高階書面句型與邏輯轉折",
      subtitle: "〜ざるを得ない / 〜に際して / 〜にもかかわらず / 〜かねない",
      xpReward: 50,
      grammarNotes: [
        {
          pattern: "動詞ない形（去ない） + ざるを得ない",
          explain: "「不得不⋯⋯」。雖然心裡不願意或情況艱難，但客觀情勢使然「別無選擇只好做」。注意：「する」接續為「せざるを得ない」。",
          example: "{予算不足|よさんぶそく}のため、{計画|けいかく}を{中止|ちゅうし}せざるを{得|え}ない。（因預算不足，不得不中止計畫。）"
        },
        {
          pattern: "名詞・動詞辭書形 + かねない",
          explain: "「有可能會（發生不好的事）」。帶有說話人擔憂負面後果的語氣。",
          example: "このまま{放置|ほうち}すれば、{大|おお}きな{事故|じこ}になりかねない。（再這樣放任不管的話，很可能會釀成大事故。）"
        },
        {
          pattern: "〜にもかかわらず",
          explain: "「儘管⋯⋯卻仍然⋯⋯」。表強烈的逆接轉折，常用於書面或正式演講。",
          example: "{悪天候|あくてんこう}にもかかわらず、{大勢|おおぜい}の{人|ひと}が{集|あつ}まった。（儘管天氣惡劣，仍有大批民眾聚集。）"
        }
      ],
      vocabPreview: [
        { jp: "{中止|ちゅうし}", romaji: "chūshi", meaning: "中止、取消" },
        { jp: "{放置|ほうち}する", romaji: "hōchi suru", meaning: "放任不管" },
        { jp: "{悪天候|あくてんこう}", romaji: "akutenkō", meaning: "惡劣天候" },
        { jp: "{深刻|しんこく}", romaji: "shinkoku", meaning: "嚴重、深切" }
      ],
      questions: [
        {
          id: "a-u2-q1",
          type: "choice",
          prompt: "「因為天候急遽惡化，登山活動不得不延期。」最適合填入：",
          jpSentence: "{天候|てんこう}の{急変|きゅうへん}により、{登山|とざん}を{延期|えんき}＿＿＿。",
          audioText: "てんこうのきゅうへんにより、とざんをえんきせざるをえない。",
          options: [
            "せざるを{得|え}ない",
            "しかねない",
            "するに{至|いた}らない",
            "しないものだ"
          ],
          answer: 0,
          explanation: "「〜ざるを得ない」表示「不得不⋯⋯」，且サ變動詞「する」需變為「せざるを得ない」。"
        },
        {
          id: "a-u2-q2",
          type: "builder",
          prompt: "重組書面語句子：「在展開新事業之際，我們進行了市場調查。」",
          tiles: ["{新規事業|しんきじぎょう}の", "{開始|かいし}に{際|さい}して、", "{徹底的|てっていてき}な", "{市場調査|しじょうちょうさ}を", "{行|おこな}った。", "にもかかわらず、"],
          answerTiles: ["{新規事業|しんきじぎょう}の", "{開始|かいし}に{際|さい}して、", "{徹底的|てっていてき}な", "{市場調査|しじょうちょうさ}を", "{行|おこな}った。"],
          audioText: "しんきじぎょうのかいしにさいして、てっていてきなしじょうちょうさをおこなった。",
          explanation: "「〜に際して」是正式書面語，意為「在⋯⋯之際（迎接重大轉折或活動時）」。"
        },
        {
          id: "a-u2-q3",
          type: "listening",
          prompt: "聆聽新聞評論句型，判斷其表達的警告重點：",
          audioText: "セキュリティたいさくをおこたれば、じゅうようなデータがりゅうしゅつしかねない。",
          phoneticHint: "Sekyuriti taisaku o okotareba, jūyō na dēta ga ryūshutsu shikanenai.",
          options: [
            "若疏於資安對策，重要資料很可能會外洩。",
            "只要加強資安對策，資料就絕對不會外洩。",
            "雖然做了資安對策，資料還是已經外洩了。",
            "資安對策實施之後，資料處理速度變快了。"
          ],
          answer: 0,
          explanation: "「おこたる（怠る）」是疏忽；「流出（りゅうしゅつ）しかねない」意為「很有可能會發生資料外洩（負面擔憂）」。"
        },
        {
          id: "a-u2-q4",
          type: "choice",
          prompt: "「儘管事前多次發出警告，類似的詐騙案件依然層出不窮。」應選：",
          jpSentence: "{事前|じぜん}に{何度|なんど}も{警告|けいこく}した＿＿＿、{詐欺|さぎ}の{被害|ひがい}が{後|あと}を{絶|た}たない。",
          audioText: "じぜんになんどもけいこくしたにもかかわらず、さぎのひがいがあとをたたない。",
          options: [
            "にもかかわらず",
            "を皮切（かわき）りに",
            "にあたって",
            "にとどまらず"
          ],
          answer: 0,
          explanation: "前後語氣相反（多次警告 vs 依然不斷發生），應選強烈逆接的「にもかかわらず」。"
        },
        {
          id: "a-u2-q5",
          type: "choice",
          prompt: "「以東京公演為開端，該樂團展開了全國巡迴演出。」最適合用哪個 N1/N2 句型？",
          jpSentence: "{東京公演|とうきょうこうえん}＿＿＿、{全国|ぜんこく}ツアーがスタートした。",
          audioText: "とうきょうこうえんをかわきりに、ぜんこくツアーがスタートした。",
          options: [
            "を{皮切|かわき}りに",
            "を{余儀|よぎ}なくされ",
            "をよそに",
            "の{極|きわ}みで"
          ],
          answer: 0,
          explanation: "「〜を皮切りに（して）」意為「以⋯⋯為開端，接二連三展開後續一連串活動」。"
        }
      ]
    },
    {
      id: "a-u3",
      level: "advanced",
      order: 3,
      icon: "🔍",
      title: "近義詞語感辨析與論說閱讀",
      subtitle: "きっかけ vs 原因 / さすが vs やはり / 擬態語 / 主旨判讀",
      xpReward: 50,
      grammarNotes: [
        {
          pattern: "きっかけ vs 原因（げんいん）",
          explain: "「きっかけ」指引發某個行動或變化的「契機」（常為正面或中性）；「原因」則偏重造成問題、事故或失敗的根本起因。",
          example: "{旅行|りょこう}がきっかけで{日本語|にほんご}を{始|はじ}めた。（以旅行為契機開始學日文。）"
        },
        {
          pattern: "さすが vs やはり（やっぱり）",
          explain: "「さすが」帶有高度佩服、讚嘆「不愧是⋯⋯」的情感；「やはり」則偏向客觀或主觀預期成真「果然不出所料」。",
          example: "さすがプロだけあって、{仕事|しごと}が{早|はや}い。（不愧是專業人士，工作真快。）"
        },
        {
          pattern: "高頻進階擬態語",
          explain: "ぎっしり（塞得滿滿的）、びっしょり（全身濕透）、うっかり（一時疏忽）、ぴったり（剛剛好/緊密貼合）。",
          example: "スケジュールがぎっしり{詰|つ}まっている。（行程排得滿滿的。）"
        }
      ],
      vocabPreview: [
        { jp: "きっかけ", romaji: "kikkake", meaning: "契機、起點" },
        { jp: "さすが", romaji: "sasuga", meaning: "不愧是" },
        { jp: "ぎっしり", romaji: "gisshiri", meaning: "滿滿地、緊密地" },
        { jp: "{本質|ほんしつ}", romaji: "honshitsu", meaning: "本質" }
      ],
      questions: [
        {
          id: "a-u3-q1",
          type: "choice",
          prompt: "形容「下個月行程表排得密密麻麻毫無空檔」，最適合哪個擬態語？",
          jpSentence: "{来月|らいげつ}のスケジュールが＿＿{詰|つ}まっていて、{休|やす}めそうにない。",
          audioText: "らいげつのスケジュールがぎっしりつまっていて、やすめそうにない。",
          options: ["ぎっしり", "びっしょり", "あっさり", "うっかり"],
          answer: 0,
          explanation: "「ぎっしり」形容空間或時間塞得毫無縫隙；「びっしょり」是濕透，「あっさり」是清淡/乾脆，「うっかり」是疏忽。"
        },
        {
          id: "a-u3-q2",
          type: "choice",
          prompt: "選出語感最自然的搭配：「一場突如其來的豪雨淋得我全身濕透。」",
          jpSentence: "{急|きゅう}な{大雨|おおあめ}に{降|ふ}られて、{服|ふく}が＿＿{濡|ぬ}れてしまった。",
          audioText: "きゅうなおおあめにふられて、ふくがびっしょりぬれてしまった。",
          options: ["びっしょり", "ぎっしり", "ぴったり", "ゆっくり"],
          answer: 0,
          explanation: "被汗水或雨水徹底浸濕固定搭配「びっしょり濡れる」。"
        },
        {
          id: "a-u3-q3",
          type: "builder",
          prompt: "重組句子：「那場意外成了一個契機，徹底改變了他的價值觀。」",
          tiles: ["その{出来事|できごと}を", "きっかけに、", "{彼|かれ}の{価値観|かちかん}は", "{大|おお}きく{変|か}わった。", "原因に、"],
          answerTiles: ["その{出来事|できごと}を", "きっかけに、", "{彼|かれ}の{価値観|かちかん}は", "{大|おお}きく{変|か}わった。"],
          audioText: "そのできごとをきっかけに、かれのかちかんはおおきくかわった。",
          explanation: "引發人際或心境轉折的起點使用「〜をきっかけに（して）」。"
        },
        {
          id: "a-u3-q4",
          type: "listening",
          prompt: "聆聽短文論點，選出最符合說話者主張的選項：",
          audioText: "べんりなツールがふえるいっぽうで、じぶんでかんがえるじかんをうばわれがちだ。だからこそ、たちどまってといかけるしゅうかんがひつようだ。",
          phoneticHint: "Benri na tsūru ga fueru ippō de, jibun de kangaeru jikan o ubawaregachi da. Dakara koso, tachidomatte toikakeru shūkan ga hitsuyō da.",
          options: [
            "工具愈發便利反而容易奪走獨立思考的時間，正因如此更需養成停下來提問的習慣。",
            "只要持續開發更多便利的工具，人類就能完全省去思考的時間。",
            "因為現代人工作太忙，所以應該完全停用所有數位工具。",
            "獨立思考的時間雖然減少，但並不影響日常判斷。"
          ],
          answer: 0,
          explanation: "「〜一方で（另一方面）⋯⋯奪われがちだ（容易被奪走）。だからこそ（正因如此），立ち止まって問いかける習慣が必要だ」。"
        },
        {
          id: "a-u3-q5",
          type: "choice",
          prompt: "下列哪句適合使用「さすが」表達「不愧是⋯⋯」的讚嘆？",
          jpSentence: "選出最符合「さすが」語意的句子：",
          audioText: "さすがいちりゅうシェフだけあって、あじつけがぜつみょうだ。",
          options: [
            "＿＿{一流|いちりゅう}シェフだけあって、{味付|あじつ}けが{絶妙|ぜつみょう}だ。",
            "＿＿{今日|きょう}は{雨|あめ}が{降|ふ}るかもしれないと{思|おも}う。",
            "＿＿このレストランは{先週|せんしゅう}{閉店|へいてん}したそうだ。",
            "＿＿{財布|さいふ}を{忘|わす}れたので、{駅|えき}まで{走|はし}った。"
          ],
          answer: 0,
          explanation: "「さすが〜だけあって（不愧是⋯⋯，果然名不虛傳）」用來稱讚符合高期待的傑出表現。"
        }
      ]
    }
  ],

  // ==================== 閃卡字庫 (Flashcards: 12 per level = 36 total) ====================
  flashcards: [
    // Beginner (12)
    { id: "fc-b01", level: "beginner", word: "{朝|あさ}ごはん", reading: "あさごはん", pitch: "③", pos: "名詞", meaning: "早餐", exampleJp: "{毎日|まいにち}{七時|しちじ}に{朝|あさ}ごはんを{食|た}べます。", exampleZh: "每天七點吃早餐。" },
    { id: "fc-b02", level: "beginner", word: "{電車|でんしゃ}", reading: "でんしゃ", pitch: "①/⓪", pos: "名詞", meaning: "電車、捷運", exampleJp: "{電車|でんしゃ}で{東京駅|とうきょうえき}へ{行|い}きます。", exampleZh: "搭電車去東京車站。" },
    { id: "fc-b03", level: "beginner", word: "{美味|おい}しい", reading: "おいしい", pitch: "③", pos: "い形容詞", meaning: "好吃的、美味的", exampleJp: "このラーメンはとても{美味|おい}しいです。", exampleZh: "這碗拉麵非常好吃。" },
    { id: "fc-b04", level: "beginner", word: "{図書館|としょかん}", reading: "としょかん", pitch: "②", pos: "名詞", meaning: "圖書館", exampleJp: "{日曜日|にちようび}は{図書館|としょかん}で{勉強|べんきょう}します。", exampleZh: "星期天在圖書館讀書。" },
    { id: "fc-b05", level: "beginner", word: "{買|か}い{物|もの}", reading: "かいもの", pitch: "⓪", pos: "名詞・する", meaning: "購物、買東西", exampleJp: "デパートで{買|か}い{物|もの}をしました。", exampleZh: "在百貨公司買了東西。" },
    { id: "fc-b06", level: "beginner", word: "{時間|じかん}", reading: "じかん", pitch: "⓪", pos: "名詞", meaning: "時間", exampleJp: "すみません、今{時間|じかん}がありますか。", exampleZh: "不好意思，現在有時間嗎？" },
    { id: "fc-b07", level: "beginner", word: "{友達|ともだち}", reading: "ともだち", pitch: "⓪", pos: "名詞", meaning: "朋友", exampleJp: "{週末|しゅうまつ}に{友達|ともだち}と{映画|えいが}を{見|み}ます。", exampleZh: "週末要和朋友看電影。" },
    { id: "fc-b08", level: "beginner", word: "{大切|たいせつ}", reading: "たいせつ", pitch: "⓪", pos: "な形容詞", meaning: "重要的、珍貴的", exampleJp: "{家族|かぞく}との{時間|じかん}は{大切|たいせつ}です。", exampleZh: "和家人相處的時間很重要。" },
    { id: "fc-b09", level: "beginner", word: "{教|おし}える", reading: "おしえる", pitch: "⓪", pos: "Ⅱ類動詞", meaning: "教導、告訴", exampleJp: "{日本語|にほんご}の{先生|せんせい}が{漢字|かんじ}を{教|おし}えます。", exampleZh: "日文老師教漢字。" },
    { id: "fc-b10", level: "beginner", word: "{分|わ}かる", reading: "わかる", pitch: "②", pos: "Ⅰ類動詞", meaning: "了解、懂", exampleJp: "はい、よく{分|わ}かりました。", exampleZh: "是的，我完全了解了。" },
    { id: "fc-b11", level: "beginner", word: "お{会計|かいけい}", reading: "おかいけい", pitch: "⓪", pos: "名詞", meaning: "結帳、買單", exampleJp: "すみません、お{会計|かいけい}をお{願|ねが}いします。", exampleZh: "不好意思，麻煩幫我結帳。" },
    { id: "fc-b12", level: "beginner", word: "{天気|てんき}", reading: "てんき", pitch: "①", pos: "名詞", meaning: "天氣", exampleJp: "{今日|きょう}はいい{天気|てんき}ですね。", exampleZh: "今天天氣真好呢。" },

    // Intermediate (12)
    { id: "fc-i01", level: "intermediate", word: "{経験|けいけん}", reading: "けいけん", pitch: "⓪", pos: "名詞・する", meaning: "經驗", exampleJp: "{海外|かいがい}で{働|はたら}いた{経験|けいけん}があります。", exampleZh: "我有在海外工作的經驗。" },
    { id: "fc-i02", level: "intermediate", word: "{約束|やくそく}", reading: "やくそく", pitch: "⓪", pos: "名詞・する", meaning: "約定、承諾", exampleJp: "{約束|やくそく}の{時間|じかん}に{遅|おく}れないようにします。", exampleZh: "會注意不在約定時間遲到。" },
    { id: "fc-i03", level: "intermediate", word: "{準備|じゅんび}", reading: "じゅんび", pitch: "①", pos: "名詞・する", meaning: "準備", exampleJp: "{会議|かいぎ}の{準備|じゅんび}はもう{終|お}わりましたか。", exampleZh: "會議的準備已經結束了嗎？" },
    { id: "fc-i04", level: "intermediate", word: "{丁寧|ていねい}", reading: "ていねい", pitch: "①", pos: "な形容詞", meaning: "有禮貌的、仔細的", exampleJp: "{店員|てんいん}さんがとても{丁寧|ていねい}に{説明|せつめい}してくれました。", exampleZh: "店員非常親切仔細地為我說明。" },
    { id: "fc-i05", level: "intermediate", word: "{選|えら}ぶ", reading: "えらぶ", pitch: "②", pos: "Ⅰ類動詞", meaning: "選擇、挑選", exampleJp: "お{土産|みやげ}を{選|えら}ぶのに{迷|まよ}っています。", exampleZh: "正在猶豫要挑什麼伴手禮。" },
    { id: "fc-i06", level: "intermediate", word: "{習慣|しゅうかん}", reading: "しゅうかん", pitch: "⓪", pos: "名詞", meaning: "習慣", exampleJp: "{早寝早起|はやねはやお}きの{習慣|しゅうかん}をつけたいです。", exampleZh: "想養成早睡早起的習慣。" },
    { id: "fc-i07", level: "intermediate", word: "{相談|そうだん}", reading: "そうだん", pitch: "⓪", pos: "名詞・する", meaning: "商量、諮詢", exampleJp: "{困|こま}ったときは、いつでも{相談|そうだん}してください。", exampleZh: "遇到困難時，請隨時找我商量。" },
    { id: "fc-i08", level: "intermediate", word: "うっかり", reading: "うっかり", pitch: "③", pos: "副詞", meaning: "一不小心、疏忽", exampleJp: "うっかり{傘|かさ}を{電車|でんしゃ}に{忘|わす}れてしまいました。", exampleZh: "一不小心把傘忘在電車上了。" },
    { id: "fc-i09", level: "intermediate", word: "{間|ま}に{合|あ}う", reading: "まにあう", pitch: "③", pos: "連語", meaning: "趕得上、來得及", exampleJp: "{急|いそ}げば{始発|しはつ}に{間|ま}に{合|あ}うかもしれません。", exampleZh: "趕快走的話或許來得及搭頭班車。" },
    { id: "fc-i10", level: "intermediate", word: "{安心|あんしん}", reading: "あんしん", pitch: "⓪", pos: "名詞・する", meaning: "放心、安心", exampleJp: "{無事|ぶじ}に{着|つ}いたと{聞|き}いて{安心|あんしん}しました。", exampleZh: "聽說平安抵達了就放心了。" },
    { id: "fc-i11", level: "intermediate", word: "{興味|きょうみ}", reading: "きょうみ", pitch: "①", pos: "名詞", meaning: "興趣", exampleJp: "{日本|にほん}の{歴史|れきし}に{興味|きょうみ}があります。", exampleZh: "我對日本歷史有興趣。" },
    { id: "fc-i12", level: "intermediate", word: "{確認|かくにん}", reading: "かくにん", pitch: "⓪", pos: "名詞・する", meaning: "確認、核對", exampleJp: "{送信|そうしん}する{前|まえ}にメールの{内容|ないよう}を{確認|かくにん}しましょう。", exampleZh: "寄出前先確認一下郵件內容吧。" },

    // Advanced (12)
    { id: "fc-a01", level: "advanced", word: "{拝見|はいけん}する", reading: "はいけんする", pitch: "⓪", pos: "謙讓語", meaning: "拜讀、拜見（看之謙讓語）", exampleJp: "お{送|おく}りいただいた{資料|しりょう}を{拝見|はいけん}いたしました。", exampleZh: "已經拜讀過您寄來的資料了。" },
    { id: "fc-a02", level: "advanced", word: "おっしゃる", reading: "おっしゃる", pitch: "③", pos: "尊敬語", meaning: "說（言之尊敬語）", exampleJp: "{先生|せんせい}がおっしゃった{通|とお}りだと{思|おも}います。", exampleZh: "我認為正如老師所說的那樣。" },
    { id: "fc-a03", level: "advanced", word: "{把握|はあく}", reading: "はあく", pitch: "⓪", pos: "名詞・する", meaning: "掌握、全盤了解", exampleJp: "{現場|げんば}の{状況|じょうきょう}を{正確|せいかく}に{把握|はあく}する{必要|ひつよう}がある。", exampleZh: "有必要精確掌握現場的狀況。" },
    { id: "fc-a04", level: "advanced", word: "{妥協|だきょう}", reading: "だきょう", pitch: "⓪", pos: "名詞・する", meaning: "妥協、讓步", exampleJp: "{品質|ひんしつ}に{関|かん}しては{一切|いっさい}{妥協|だきょう}しない。", exampleZh: "關於品質方面絕不妥協。" },
    { id: "fc-a05", level: "advanced", word: "{懸念|けねん}", reading: "けねん", pitch: "①", pos: "名詞・する", meaning: "隱憂、擔心、顧慮", exampleJp: "{環境|かんきょう}への{悪影響|あくえいきょう}が{懸念|けねん}されている。", exampleZh: "令人擔憂對環境造成不良影響。" },
    { id: "fc-a06", level: "advanced", word: "{革新的|かくしんてき}", reading: "かくしんてき", pitch: "⓪", pos: "な形容詞", meaning: "革新的、創新突破的", exampleJp: "その企業は{革新的|かくしんてき}な技術で世界をリードしている。", exampleZh: "那間企業以革新技術引領世界。" },
    { id: "fc-a07", level: "advanced", word: "きっかけ", reading: "きっかけ", pitch: "⓪", pos: "名詞", meaning: "契機、開端", exampleJp: "{留学|りゅうがく}をきっかけに、{国際関係|こくさいかんけい}を{学|まな}び始めた。", exampleZh: "以留學為契機，開始學習國際關係。" },
    { id: "fc-a08", level: "advanced", word: "ぎっしり", reading: "ぎっしり", pitch: "③", pos: "副詞", meaning: "密密麻麻地、緊密地", exampleJp: "{本棚|ほんだな}に{専門書|せんもんしょ}がぎっしり{並|なら}んでいる。", exampleZh: "書架上密密麻麻排滿了專業書籍。" },
    { id: "fc-a09", level: "advanced", word: "{顕著|けんちょ}", reading: "けんちょ", pitch: "①", pos: "な形容詞", meaning: "顯著的、明顯的", exampleJp: "{近年|きんねん}、オンライン{学習|がくしゅう}の{需要|じゅよう}が{顕著|けんちょ}に{伸|の}びている。", exampleZh: "近年線上學習的需求顯著成長。" },
    { id: "fc-a10", level: "advanced", word: "{網羅|もうら}", reading: "もうら", pitch: "①", pos: "名詞・する", meaning: "網羅、涵蓋無遺", exampleJp: "この一冊で基礎から応用まで幅広く{網羅|もうら}している。", exampleZh: "這一本書從基礎到應用廣泛涵蓋。" },
    { id: "fc-a11", level: "advanced", word: "{恐|おそ}れ{入|い}ります", reading: "おそれいります", pitch: "⑤", pos: "慣用敬語", meaning: "非常抱歉 / 十分感謝（萬用商務客套）", exampleJp: "{恐|おそ}れ{入|い}りますが、お{名前|なまえ}をお{伺|うかが}いできますか。", exampleZh: "不好意思冒昧請問，能請教您的大名嗎？" },
    { id: "fc-a12", level: "advanced", word: "{不可欠|ふかけつ}", reading: "ふかけつ", pitch: "②", pos: "な形容詞", meaning: "不可或缺的", exampleJp: "チームワークの{向上|こうじょう}には率直な対話が{不可欠|ふかけつ}だ。", exampleZh: "提升團隊合作不可或缺的是坦率對話。" }
  ],

  // ==================== 30 秒程度測驗 (Placement Quiz) ====================
  placementQuestions: [
    {
      id: "place-1",
      targetLevel: "beginner",
      prompt: "【基礎 N5】選出正確的助詞：「我明天早上七點搭電車去公司。」",
      jpSentence: "{明日|あした}の{朝|あさ}、{七時|しちじ}＿＿{電車|でんしゃ}で{会社|かいしゃ}へ{行|い}きます。",
      options: ["に", "を", "で", "は"],
      answer: 0
    },
    {
      id: "place-2",
      targetLevel: "intermediate",
      prompt: "【進階 N4–N3】選出正確的表達：「學長借了我一本非常有趣的書。」",
      jpSentence: "{先輩|せんぱい}が{面白|おもしろ}い{本|ほん}を{貸|か}して＿＿＿。",
      options: ["くれました", "あげました", "もらいました", "しまいました"],
      answer: 0
    },
    {
      id: "place-3",
      targetLevel: "advanced",
      prompt: "【高階 N2–N1】選出商務上最正確的敬語句子：",
      jpSentence: "向客戶表達「我已經拜讀過您寄來的資料了」：",
      options: [
        "お{送|おく}りいただいた{資料|しりょう}を{拝見|はいけん}いたしました。",
        "お{送|おく}りいただいた{資料|しりょう}をご{覧|らん}になりました。",
        "お{送|おく}りした{資料|しりょう}を{拝見|はいけん}になりました。",
        "いただいた{資料|しりょう}をお{見|み}せいたしました。"
      ],
      answer: 0
    }
  ]
};
