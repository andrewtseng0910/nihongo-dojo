window.LearnJP = window.LearnJP || {};

/**
 * 日語道場原創 N5 綜合模擬試題（非 JLPT 官方考古題）
 * - 包含四個部分：文字・語彙（8題）、文法（8題）、讀解（8題）、聽力（8題），共 32 題
 * - 聽力音檔與題目分離存放於 audioTracks，支援日後無縫替換真人錄音 audioUrl
 * - 每題均附帶 links（unitId / chapterId / flashcardId / kanjiId）供考後弱點報告一鍵跳轉複習與自動加入 SRS
 */
LearnJP.MockExamData = {
  // 獨立音檔資料表（題目僅透過 audioTrackId 參照，方便日後逐題替換 audioUrl 真人錄音）
  audioTracks: {
    "n5-m1-aud-01": {
      id: "n5-m1-aud-01",
      audioUrl: null,
      isSyntheticTts: true,
      ttsText: "すみません。このりんごはひとついくらですか。ひゃくごじゅうえんです。じゃあ、みっつください。",
      transcriptJp: "女：すみません。このりんごは{一|ひと}ついくらですか。\n男：{百五十円|ひゃくごじゅうえん}です。\n女：じゃあ、{三|みっ}つください。",
      scene: "水果店購物對話"
    },
    "n5-m1-aud-02": {
      id: "n5-m1-aud-02",
      audioUrl: null,
      isSyntheticTts: true,
      ttsText: "あしたの映画はなんじからですか。ごごにじからです。じゃあ、いちじはんに駅のまえで会いましょう。",
      transcriptJp: "男：あしたの{映画|えいが}は{何時|なんじ}からですか。\n女：{午後|ごご}{二時|にじ}からです。\n男：じゃあ、{一時半|いちじはん}に{駅|えき}の{前|まえ}で{会|あ}いましょう。",
      scene: "約看電影的碰面時間"
    },
    "n5-m1-aud-03": {
      id: "n5-m1-aud-03",
      audioUrl: null,
      isSyntheticTts: true,
      ttsText: "田中さんはまいあさ電車で会社へ行きますか。いいえ、わたしの家は駅からとおいですから、バスで行きます。",
      transcriptJp: "女：{田中|たなか}さんは{毎朝|まいあさ}{電車|でんしゃ}で{会社|かいしゃ}へ{行|い}きますか。\n男：いいえ、わたしの{家|いえ}は{駅|えき}から{遠|とお}いですから、バスで{行|い}きます。",
      scene: "詢問通勤交通方式"
    },
    "n5-m1-aud-04": {
      id: "n5-m1-aud-04",
      audioUrl: null,
      isSyntheticTts: true,
      ttsText: "すみません、郵便局はどこにありますか。あのしろい建物のとなりです。銀行のまえですね。はい、そうです。",
      transcriptJp: "男：すみません、{郵便局|ゆうびんきょく}はどこにありますか。\n女：あの{白|しろ}い{建物|たてもの}の{隣|となり}です。\n男：{銀行|ぎんこう}の{前|まえ}ですね。\n女：はい、そうです。",
      scene: "街頭問路與方位確認"
    },
    "n5-m1-aud-05": {
      id: "n5-m1-aud-05",
      audioUrl: null,
      isSyntheticTts: true,
      ttsText: "週末はどこかへ出かけましたか。いいえ、土曜日はあめでしたから、家で本を読んでいました。日曜日はともだちと買い物をしました。",
      transcriptJp: "男：{週末|しゅうまつ}はどこかへ{出|で}かけましたか。\n女：いいえ、{土曜日|どようび}は{雨|あめ}でしたから、{家|いえ}で{本|ほん}を{読|よ}んでいました。{日曜日|にちようび}は{友達|ともだち}と{買|か}い{物|もの}をしました。",
      scene: "談論週末兩天的活動"
    },
    "n5-m1-aud-06": {
      id: "n5-m1-aud-06",
      audioUrl: null,
      isSyntheticTts: true,
      ttsText: "みなさん、明日のテストは九時から始まります。机のうえには鉛筆と消しゴムだけ出してください。辞書は使わないでください。",
      transcriptJp: "先生：みなさん、{明日|あした}のテストは{九時|くじ}から{始|はじ}まります。{机|つくえ}の{上|うえ}には{鉛筆|えんぴつ}と{消|け}しゴムだけ{出|だ}してください。{辞書|じしょ}は{使|つか}わないでください。",
      scene: "老師宣布明日考試規定"
    },
    "n5-m1-aud-07": {
      id: "n5-m1-aud-07",
      audioUrl: null,
      isSyntheticTts: true,
      ttsText: "いらっしゃいませ。お飲み物はなににしますか。わたしはあついコーヒーをお願いします。わたしはつめたいお茶をください。",
      transcriptJp: "店員：いらっしゃいませ。お{飲|の}み{物|もの}は{何|なに}にしますか。\n男：わたしは{熱|あつ}いコーヒーをお{願|ねが}いします。\n女：わたしは{冷|つめ}たいお{茶|ちゃ}をください。",
      scene: "咖啡廳雙人點餐"
    },
    "n5-m1-aud-08": {
      id: "n5-m1-aud-08",
      audioUrl: null,
      isSyntheticTts: true,
      ttsText: "もうすぐ夏休みですね。リーさんは国へ帰りますか。いいえ、今年は帰りません。北海道へ旅行に行きたいです。",
      transcriptJp: "女：もうすぐ{夏休|なつやす}みですね。リーさんは{国|くに}へ{帰|かえ}りますか。\n男：いいえ、{今年|ことし}は{帰|かえ}りません。{北海道|ほっかいどう}へ{旅行|りょこう}に{行|い}きたいです。",
      scene: "暑假計畫對話"
    }
  },

  exams: [
    {
      id: "mock-n5-v1",
      jlpt: "N5",
      level: "beginner",
      title: "N5 完整計時模擬考（第 1 回）",
      subtitle: "日語道場原創模擬試題｜文字・語彙、文法、讀解、聽力四部分完整評量",
      disclaimer: "本測驗為日語道場依 N5 學習範圍編寫之原創模擬題，非 JLPT 官方考古題。聽力部分目前採用瀏覽器合成語音（TTS），非真人錄音。",
      durationMinutes: 30,
      maxListeningPlays: 2,
      xpReward: 120,
      // JLPT N5 180分制換算與通過門檻設定
      thresholds: {
        maxScaledTotal: 180,
        passScaledTotal: 80,
        langReadingMax: 120,
        langReadingMinPass: 38,
        listeningMax: 60,
        listeningMinPass: 19,
        sectionMasteryPct: 60
      },
      sections: [
        {
          id: "vocab",
          title: "第一部分：文字・語彙",
          shortTitle: "文字・語彙",
          icon: "🔤",
          scaledMax: 40,
          description: "評量 N5 常用漢字讀音、字形辨識與日常高頻單字運用。"
        },
        {
          id: "grammar",
          title: "第二部分：文法",
          shortTitle: "文法",
          icon: "🧩",
          scaledMax: 40,
          description: "評量核心助詞、形容詞與動詞時態變化、邀約請求句型與語序組合。"
        },
        {
          id: "reading",
          title: "第三部分：讀解",
          shortTitle: "讀解",
          icon: "📖",
          scaledMax: 40,
          description: "閱讀日記、圖書館告示與朋友短訊，理解文章細節與主旨。"
        },
        {
          id: "listening",
          title: "第四部分：聽力",
          shortTitle: "聽力",
          icon: "🎧",
          scaledMax: 60,
          description: "聆聽日常情境對話並選出正確答案（每題限播 2 次，目前為 TTS 合成語音）。"
        }
      ],
      questions: [
        // ==================== 第一部分：文字・語彙 (8 題) ====================
        {
          id: "mn5-v1-q01",
          section: "vocab",
          type: "choice",
          prompt: "請問句子中「来週」的正確平假名讀音是？",
          jpSentence: "「来週」、友だちと京都へ旅行に行きます。",
          options: ["せんしゅう", "らいしゅう", "こんしゅう", "まいしゅう"],
          answer: 1,
          explanation: "「来週（らいしゅう）」是「下週」；先週（せんしゅう）是上週，今週（こんしゅう）是這週，毎週（まいしゅう）是每週。",
          links: { unitId: "b-u3", chapterId: "tb-ch1", flashcardId: "fc-b06", kanjiId: "kj-n5-079" }
        },
        {
          id: "mn5-v1-q02",
          section: "vocab",
          type: "choice",
          prompt: "請問句子中「新しい」的正確平假名讀音是？",
          jpSentence: "きのう、デパートで「新しい」くつを買いました。",
          options: ["いそがしい", "むずかしい", "あたらしい", "めずらしい"],
          answer: 2,
          explanation: "「新しい」讀作「あたらしい」（新的）。忙しい（いそがしい）為忙碌的，難しい（むずかしい）為困難的。",
          links: { unitId: "b-u5", chapterId: "tb-ch6", flashcardId: "fc-b05", kanjiId: "kj-n5-097" }
        },
        {
          id: "mn5-v1-q03",
          section: "vocab",
          type: "choice",
          prompt: "請問句子中「ちず」對應的正確日文漢字寫法是？",
          jpSentence: "道が分かりませんから、「ちず」を見ます。",
          options: ["地下鉄", "時計", "写真", "地図"],
          answer: 3,
          explanation: "「ちず」寫作「地図」（地圖）。地下鉄（ちかてつ）、時計（とけい）、写真（しゃしん）。",
          links: { unitId: "b-u4", chapterId: "tb-ch3", flashcardId: "fc-b17", kanjiId: "kj-n5-074" }
        },
        {
          id: "mn5-v1-q04",
          section: "vocab",
          type: "choice",
          prompt: "請問句子中「のみもの」對應的正確日文漢字寫法是？",
          jpSentence: "コンビニで冷たい「のみもの」を買いました。",
          options: ["飲み物", "食べ物", "買い物", "読み物"],
          answer: 0,
          explanation: "「のみもの」寫作「飲み物」（飲料）；食べ物（たべもの）是食物，買い物（かいもの）是購物。",
          links: { unitId: "b-u2", chapterId: "tb-ch7", flashcardId: "fc-b05", kanjiId: "kj-n5-087" }
        },
        {
          id: "mn5-v1-q05",
          section: "vocab",
          type: "choice",
          prompt: "請選出最適合填入（　　）的詞彙：在圖書館裡請保持安靜。",
          jpSentence: "{図書館|としょかん}の{中|なか}では、（　　）にしてください。",
          options: ["{賑|にぎ}やか", "{静|しず}か", "{上手|じょうず}", "{元気|げんき}"],
          answer: 1,
          explanation: "「静か（しずか）にしてください」表示「請保持安靜」。賑やか（熱鬧）、上手（擅長）、元気（有精神）皆不符合圖書館語境。",
          links: { unitId: "b-u5", chapterId: "tb-ch6", flashcardId: "fc-b23", kanjiId: "kj-n5-084" }
        },
        {
          id: "mn5-v1-q06",
          section: "vocab",
          type: "choice",
          prompt: "請選出最適合填入（　　）的詞彙：在餐廳吃完飯要結帳時對店員說的話。",
          jpSentence: "すみません、（　　）をお{願|ねが}いします。",
          options: ["お{土産|みやげ}", "{宿題|しゅくだい}", "お{会計|かいけい}", "{天気|てんき}"],
          answer: 2,
          explanation: "在餐廳請店員買單結帳固定說「お会計（おかいけい）をお願いします」。お土産（伴手禮）、宿題（作業）、天気（天氣）。",
          links: { unitId: "b-u2", chapterId: "tb-ch2", flashcardId: "fc-b11", kanjiId: "kj-n5-075" }
        },
        {
          id: "mn5-v1-q07",
          section: "vocab",
          type: "choice",
          prompt: "請問「八日」（8號／8天）的正確特殊訓讀是哪一個？",
          jpSentence: "{来月|らいげつ}の「八日」にホテルを{予約|よやく}しました。",
          options: ["よっか", "むいか", "なのか", "ようか"],
          answer: 3,
          explanation: "日期「四日（よっか）」與「八日（ようか）」最容易混淆：4號是促音「よっか」，8號是長音「ようか」；6號是「むいか」、7號是「なのか」。",
          links: { unitId: "b-u4", chapterId: "tb-ch1", flashcardId: "fc-b13", kanjiId: "kj-n5-008" }
        },
        {
          id: "mn5-v1-q08",
          section: "vocab",
          type: "choice",
          prompt: "請選出與下列句子意思最接近的選項：「このへやはあついです。」",
          jpSentence: "この{部屋|へや}は{暑|あつ}いですから、エアコンをつけましょう。",
          options: [
            "この{部屋|へや}は{涼|すず}しくありません。",
            "この{部屋|へや}はとても{寒|さむ}いです。",
            "この{部屋|へや}はとても{静|しず}かです。",
            "この{部屋|へや}は{広|ひろ}くありません。"
          ],
          answer: 0,
          explanation: "「暑い（あつい，炎熱）」代表不涼爽，因此與「涼（すず）しくありません（不涼爽）」語意最貼近。",
          links: { unitId: "b-u5", chapterId: "tb-ch6", flashcardId: "fc-b18", kanjiId: "kj-n5-066" }
        },

        // ==================== 第二部分：文法 (8 題) ====================
        {
          id: "mn5-v1-q09",
          section: "grammar",
          type: "choice",
          prompt: "請選出正確的助詞填入（　　）：表示搭乘的交通工具。",
          jpSentence: "{毎朝|まいあさ}、{電車|でんしゃ}（　　）{会社|かいしゃ}へ{行|い}きます。",
          options: ["に", "で", "を", "が"],
          answer: 1,
          explanation: "交通工具或手段後接助詞「で」，「電車で行きます」即「搭電車去」。",
          links: { unitId: "b-u3", chapterId: "tb-ch4", flashcardId: "fc-b02", kanjiId: "kj-n5-072" }
        },
        {
          id: "mn5-v1-q10",
          section: "grammar",
          type: "choice",
          prompt: "請選出正確的助詞填入（　　）：表示有生命的人或動物「存在」於某處。",
          jpSentence: "{公園|こうえん}に{子供|こども}（　　）たくさんいます。",
          options: ["を", "で", "が", "へ"],
          answer: 2,
          explanation: "存在句型「場所 に 人／動物 が います」中，存在的主體用助詞「が」標示。",
          links: { unitId: "b-u4", chapterId: "tb-ch5", flashcardId: "fc-b16", kanjiId: "kj-n5-044" }
        },
        {
          id: "mn5-v1-q11",
          section: "grammar",
          type: "choice",
          prompt: "請選出正確的形容詞過去否定形填入（　　）：昨天的考試並不難。",
          jpSentence: "きのうのテストはあまり（　　）。",
          options: [
            "{難|むずか}しくないでした",
            "{難|むずか}しくありません",
            "{難|むずか}しかったじゃありません",
            "{難|むずか}しくなかったです"
          ],
          answer: 3,
          explanation: "い形容詞的過去否定形需將詞尾「い」改為「くなかったです」（或「くありませんでした」），不可說「ないでした」。",
          links: { unitId: "b-u5", chapterId: "tb-ch6", flashcardId: "fc-b27", kanjiId: "kj-n5-054" }
        },
        {
          id: "mn5-v1-q12",
          section: "grammar",
          type: "choice",
          prompt: "請選出正確的句尾表現：禮貌地邀請朋友「要不要一起去看電影呢？」。",
          jpSentence: "{土曜日|どようび}、{一緒|いっしょ}に{映画|えいが}を（　　）。",
          options: ["{見|み}ませんか", "{見|み}ますか", "{見|み}ましたか", "{見|み}ていますか"],
          answer: 0,
          explanation: "「動詞ます形去掉ます＋ませんか」用於委婉邀約對方一起做某事，「見ませんか」意為「要不要一起看呢？」。",
          links: { unitId: "b-u6", chapterId: "tb-ch7", flashcardId: "fc-b24", kanjiId: "kj-n5-081" }
        },
        {
          id: "mn5-v1-q13",
          section: "grammar",
          type: "choice",
          prompt: "請選出正確的動詞變化：美術館內禁止拍照（請不要拍照）。",
          jpSentence: "ここは{美術館|びじゅつかん}ですから、{写真|しゃしん}を（　　）ください。",
          options: ["{撮|と}りないで", "{撮|と}らないで", "{撮|と}ってないで", "{撮|と}るないで"],
          answer: 1,
          explanation: "請求對方不要做某事使用「ない形＋でください」。「撮る（とる）」是Ⅰ類（五段）動詞，ない形為「撮らない」→「撮らないでください」。",
          links: { unitId: "b-u4", chapterId: "tb-ch7", flashcardId: "fc-b28", kanjiId: "kj-n5-091" }
        },
        {
          id: "mn5-v1-q14",
          section: "grammar",
          type: "choice",
          prompt: "請選出正確的接續表現：表達「吃完早餐之後就去學校」（動作先後順序）。",
          jpSentence: "{朝|あさ}ごはんを（　　）、{学校|がっこう}へ{行|い}きます。",
          options: ["{食|た}べるから", "{食|た}べたから", "{食|た}べてから", "{食|た}べながら"],
          answer: 2,
          explanation: "「動詞て形＋から」表示「做完前項動作之後，再做後項動作」。注意「食べるから」的「から」會變成表示原因理由（因為要吃）。",
          links: { unitId: "b-u6", chapterId: "tb-ch7", flashcardId: "fc-b01", kanjiId: "kj-n5-086" }
        },
        {
          id: "mn5-v1-q15",
          section: "grammar",
          type: "choice",
          prompt: "請選出正確的指示詞：回答「那棟大樓是什麼？」時，雙方都看著遠處同一棟建築。",
          jpSentence: "A：「（　　）ビルは{何|なん}ですか。」 B：「{新|あたら}しい{図書館|としょかん}です。」",
          options: ["あの", "あれ", "あそこ", "どの"],
          answer: 0,
          explanation: "後方緊接名詞「ビル（大樓）」，必須使用連體指示詞「この／その／あの」；「あれ」與「あそこ」單獨作名詞使用，不能直接修飾名詞。",
          links: { unitId: "b-u2", chapterId: "tb-ch3", flashcardId: "fc-b04", kanjiId: "kj-n5-095" }
        },
        {
          id: "mn5-v1-q16",
          section: "grammar",
          type: "choice",
          prompt: "【句子重組 ★】「我昨天在書店買了日文書」：きのう ＿＿ ＿＿ ★ ＿＿ 買いました。請問 ★（第 3 格）應填入哪一個選項？",
          jpSentence: "きのう ＿＿ ＿＿ ★ ＿＿ {買|か}いました。",
          options: ["{本屋|ほんや}", "で", "{本|ほん}を", "{日本語|にほんご}の"],
          answer: 3,
          explanation: "正確日語語序為：「きのう ［1：本屋］ ［2：で］ ［3 ★：日本語の］ ［4：本を］ 買いました。」（動作場所「本屋で」＋名詞修飾「日本語の本」＋受詞助詞「を」），因此第 3 格 ★ 為「日本語の」。",
          links: { unitId: "b-u3", chapterId: "tb-ch2", flashcardId: "fc-b05", kanjiId: "kj-n5-053" }
        },

        // ==================== 第三部分：讀解 (8 題，3 篇短文) ====================
        {
          id: "mn5-v1-q17",
          section: "reading",
          type: "choice",
          passageTitle: "【短文一】留學生小美的日曜日記",
          passageJp:
            "きのうは{日曜日|にちようび}でした。{朝|あさ}{八時|はちじ}に{起|お}きて、{部屋|へや}を{掃除|そうじ}しました。" +
            "それから、{十時|じゅうじ}に{友達|ともだち}のリンさんと{駅|えき}の{前|まえ}で{会|あ}いました。" +
            "わたしたちはバスで{大|おお}きい{公園|こうえん}へ{行|い}きました。{公園|こうえん}はとても{静|しず}かで、{花|はな}がきれいでした。" +
            "{昼|ひる}ごはんは{公園|こうえん}の{近|ちか}くのレストランでカレーを{食|た}べました。とても{美味|おい}しかったですが、{少|すこ}し{高|たか}かったです。",
          prompt: "根據【短文一】，小美昨天早上在和朋友見面「之前」做了什麼事？",
          options: [
            "打掃了自己的房間",
            "在車站前吃了早餐",
            "一個人去公園散步",
            "去餐廳吃了咖哩飯"
          ],
          answer: 0,
          explanation: "文中寫道「朝八時に起きて、部屋を掃除しました。それから、十時に友達のリンさんと駅の前で会いました」，故見面前先打掃了房間。",
          links: { unitId: "b-u6", chapterId: "tb-ch7", flashcardId: "fc-b07", kanjiId: "kj-n5-049" }
        },
        {
          id: "mn5-v1-q18",
          section: "reading",
          type: "choice",
          passageTitle: "【短文一】留學生小美的日曜日記",
          passageJp:
            "きのうは{日曜日|にちようび}でした。{朝|あさ}{八時|はちじ}に{起|お}きて、{部屋|へや}を{掃除|そうじ}しました。" +
            "それから、{十時|じゅうじ}に{友達|ともだち}のリンさんと{駅|えき}の{前|まえ}で{会|あ}いました。" +
            "わたしたちはバスで{大|おお}きい{公園|こうえん}へ{行|い}きました。{公園|こうえん}はとても{静|しず}かで、{花|はな}がきれいでした。" +
            "{昼|ひる}ごはんは{公園|こうえん}の{近|ちか}くのレストランでカレーを{食|た}べました。とても{美味|おい}しかったですが、{少|すこ}し{高|たか}かったです。",
          prompt: "根據【短文一】，小美和リンさん是搭乘什麼交通工具去公園的？",
          options: ["電車", "公車（バス）", "走路", "計程車"],
          answer: 1,
          explanation: "文中明確寫出「わたしたちはバスで大きい公園へ行きました」（我們搭公車去了大公園）。",
          links: { unitId: "b-u3", chapterId: "tb-ch4", flashcardId: "fc-b25", kanjiId: "kj-n5-073" }
        },
        {
          id: "mn5-v1-q19",
          section: "reading",
          type: "choice",
          passageTitle: "【短文一】留學生小美的日曜日記",
          passageJp:
            "きのうは{日曜日|にちようび}でした。{朝|あさ}{八時|はちじ}に{起|お}きて、{部屋|へや}を{掃除|そうじ}しました。" +
            "それから、{十時|じゅうじ}に{友達|ともだち}のリンさんと{駅|えき}の{前|まえ}で{会|あ}いました。" +
            "わたしたちはバスで{大|おお}きい{公園|こうえん}へ{行|い}きました。{公園|こうえん}はとても{静|しず}かで、{花|はな}がきれいでした。" +
            "{昼|ひる}ごはんは{公園|こうえん}の{近|ちか}くのレストランでカレーを{食|た}べました。とても{美味|おい}しかったですが、{少|すこ}し{高|たか}かったです。",
          prompt: "根據【短文一】，小美對午餐的咖哩飯有什麼感想？",
          options: [
            "非常便宜又好吃",
            "雖然很貴，但是不好吃",
            "非常好吃，但價格稍微有點貴",
            "份量很少，沒有吃飽"
          ],
          answer: 2,
          explanation: "最後一句「とても美味しかったですが、少し高かったです」表示「非常好吃，但稍微有點貴」。",
          links: { unitId: "b-u5", chapterId: "tb-ch6", flashcardId: "fc-b03", kanjiId: "kj-n5-095" }
        },
        {
          id: "mn5-v1-q20",
          section: "reading",
          type: "choice",
          passageTitle: "【短文二】櫻花市圖書館利用指南（告示）",
          passageJp:
            "【さくら{図書館|としょかん}のお{知|し}らせ】\n" +
            "・{開館時間|かいかんじかん}：{午前|ごぜん}{九時|くじ}から{午後|ごご}{七時|しちじ}まで（{土曜日|どようび}・{日曜日|にちようび}は{午後|ごご}{五時|ごじ}まで）\n" +
            "・{休|やす}みの{日|ひ}：{毎週|まいしゅう}{月曜日|げつようび}\n" +
            "・{本|ほん}は{一人|ひとり}{五冊|ごさつ}まで、{二週間|にしゅうかん}{借|か}りることができます。\n" +
            "・{来週|らいしゅう}の{水曜日|すいようび}は、{図書館|としょかん}の{掃除|そうじ}がありますから、{休|やす}みです。",
          prompt: "根據【短文二】的告示，如果在「星期日」想去這間圖書館，最晚幾點會閉館？",
          options: ["晚上 7 點", "上午 9 點", "下午 2 點", "下午 5 點"],
          answer: 3,
          explanation: "告示第一條括號註明「土曜日・日曜日は午後五時まで」，因此週六與週日只開到下午 5 點。",
          links: { unitId: "b-u3", chapterId: "tb-ch5", flashcardId: "fc-b04", kanjiId: "kj-n5-023" }
        },
        {
          id: "mn5-v1-q21",
          section: "reading",
          type: "choice",
          passageTitle: "【短文二】櫻花市圖書館利用指南（告示）",
          passageJp:
            "【さくら{図書館|としょかん}のお{知|し}らせ】\n" +
            "・{開館時間|かいかんじかん}：{午前|ごぜん}{九時|くじ}から{午後|ごご}{七時|しちじ}まで（{土曜日|どようび}・{日曜日|にちようび}は{午後|ごご}{五時|ごじ}まで）\n" +
            "・{休|やす}みの{日|ひ}：{毎週|まいしゅう}{月曜日|げつようび}\n" +
            "・{本|ほん}は{一人|ひとり}{五冊|ごさつ}まで、{二週間|にしゅうかん}{借|か}りることができます。\n" +
            "・{来週|らいしゅう}の{水曜日|すいようび}は、{図書館|としょかん}の{掃除|そうじ}がありますから、{休|やす}みです。",
          prompt: "根據【短文二】，一個人一次最多可以借幾本書、借多久？",
          options: [
            "最多 5 本，可借兩週",
            "最多 2 本，可借五週",
            "最多 5 本，可借一週",
            "最多 7 本，可借兩週"
          ],
          answer: 0,
          explanation: "第三條「本は一人五冊まで、二週間借りることができます」表示每人最多 5 本、可借 2 週。",
          links: { unitId: "b-u2", chapterId: "tb-ch5", flashcardId: "fc-b04", kanjiId: "kj-n5-032" }
        },
        {
          id: "mn5-v1-q22",
          section: "reading",
          type: "choice",
          passageTitle: "【短文二】櫻花市圖書館利用指南（告示）",
          passageJp:
            "【さくら{図書館|としょかん}のお{知|し}らせ】\n" +
            "・{開館時間|かいかんじかん}：{午前|ごぜん}{九時|くじ}から{午後|ごご}{七時|しちじ}まで（{土曜日|どようび}・{日曜日|にちようび}は{午後|ごご}{五時|ごじ}まで）\n" +
            "・{休|やす}みの{日|ひ}：{毎週|まいしゅう}{月曜日|げつようび}\n" +
            "・{本|ほん}は{一人|ひとり}{五冊|ごさつ}まで、{二週間|にしゅうかん}{借|か}りることができます。\n" +
            "・{来週|らいしゅう}の{水曜日|すいようび}は、{図書館|としょかん}の{掃除|そうじ}がありますから、{休|やす}みです。",
          prompt: "根據【短文二】，「下週」這間圖書館有哪些天會休館？",
          options: [
            "只有星期一",
            "星期一與星期三",
            "星期三與星期日",
            "星期六與星期日"
          ],
          answer: 1,
          explanation: "固定休館日為「毎週月曜日（每週一）」，加上第四條「来週の水曜日は…休みです」，因此下週一與下週三皆休館。",
          links: { unitId: "b-u3", chapterId: "tb-ch2", flashcardId: "fc-b26", kanjiId: "kj-n5-089" }
        },
        {
          id: "mn5-v1-q23",
          section: "reading",
          type: "choice",
          passageTitle: "【短文三】佐藤先生寄給王同學的訊息",
          passageJp:
            "ワンさんへ\n" +
            "お{元気|げんき}ですか。あしたの{晩|ばん}ごはんの{約束|やくそく}ですが、{駅|えき}の{東口|ひがしぐち}にある{新|あたら}しいラーメン{屋|や}はどうですか。" +
            "わたしはあした{六時|ろくじ}まで{仕事|しごと}がありますから、{六時半|ろくじはん}にお{店|みせ}の{前|まえ}で{会|あ}いましょう。" +
            "もし{時間|じかん}が{大丈夫|だいじょうぶ}じゃなかったら、{電話|でんわ}かメールで{教|おし}えてくださいね。\n" +
            "{佐藤|さとう}",
          prompt: "根據【短文三】，佐藤先生為什麼約「六點半」在店門口見面？",
          options: [
            "因為他明天工作到六點",
            "因為拉麵店六點半才開門",
            "因為王同學六點半才下課",
            "因為電車六點半才到東口"
          ],
          answer: 0,
          explanation: "訊息中提到「わたしはあした六時まで仕事がありますから、六時半にお店の前で会いましょう」，原因是佐藤工作到六點。",
          links: { unitId: "b-u6", chapterId: "tb-ch5", flashcardId: "fc-b06", kanjiId: "kj-n5-025" }
        },
        {
          id: "mn5-v1-q24",
          section: "reading",
          type: "choice",
          passageTitle: "【短文三】佐藤先生寄給王同學的訊息",
          passageJp:
            "ワンさんへ\n" +
            "お{元気|げんき}ですか。あしたの{晩|ばん}ごはんの{約束|やくそく}ですが、{駅|えき}の{東口|ひがしぐち}にある{新|あたら}しいラーメン{屋|や}はどうですか。" +
            "わたしはあした{六時|ろくじ}まで{仕事|しごと}がありますから、{六時半|ろくじはん}にお{店|みせ}の{前|まえ}で{会|あ}いましょう。" +
            "もし{時間|じかん}が{大丈夫|だいじょうぶ}じゃなかったら、{電話|でんわ}かメールで{教|おし}えてくださいね。\n" +
            "{佐藤|さとう}",
          prompt: "根據【短文三】，如果王同學明天六點半「不方便」的話，應該怎麼做？",
          options: [
            "直接改天再去佐藤先生的公司",
            "七點整直接去車站西口等",
            "打電話或發郵件告訴佐藤先生",
            "先自己去拉麵店點餐"
          ],
          answer: 2,
          explanation: "末句「もし時間が大丈夫じゃなかったら、電話かメールで教えてくださいね」表示若時間不行請用電話或郵件告知。",
          links: { unitId: "b-u1", chapterId: "tb-ch7", flashcardId: "fc-b09", kanjiId: "kj-n5-083" }
        },

        // ==================== 第四部分：聽力 (8 題，音檔分離於 audioTracks) ====================
        {
          id: "mn5-v1-q25",
          section: "listening",
          type: "listening",
          audioTrackId: "n5-m1-aud-01",
          prompt: "請聽商店裡的對話：這位女生最後一共要付多少錢買蘋果？",
          options: ["150 日圓", "300 日圓", "450 日圓", "600 日圓"],
          answer: 2,
          explanation: "店員說一顆蘋果 150 日圓（百五十円），女生說「じゃあ、三つください（請給我三個）」，150 × 3 = 450 日圓。",
          links: { unitId: "b-u2", chapterId: "tb-ch5", flashcardId: "fc-b05", kanjiId: "kj-n5-014" }
        },
        {
          id: "mn5-v1-q26",
          section: "listening",
          type: "listening",
          audioTrackId: "n5-m1-aud-02",
          prompt: "請聽兩人的對話：他們明天約「幾點」在車站前見面？",
          options: ["下午 2 點整", "下午 1 點半", "下午 2 點半", "中午 12 點半"],
          answer: 1,
          explanation: "電影是下午 2 點開始（午後二時から），男生提議「一時半に駅の前で会いましょう（1 點半在車站前見面吧）」。",
          links: { unitId: "b-u6", chapterId: "tb-ch5", flashcardId: "fc-b24", kanjiId: "kj-n5-077" }
        },
        {
          id: "mn5-v1-q27",
          section: "listening",
          type: "listening",
          audioTrackId: "n5-m1-aud-03",
          prompt: "請聽對話：田中先生每天早上怎麼去公司？",
          options: ["搭電車去", "走路去", "騎腳踏車去", "搭公車去"],
          answer: 3,
          explanation: "田中先生回答「いいえ、わたしの家は駅から遠いですから、バスで行きます」（因為我家離車站很遠，所以搭公車去）。",
          links: { unitId: "b-u3", chapterId: "tb-ch4", flashcardId: "fc-b02", kanjiId: "kj-n5-078" }
        },
        {
          id: "mn5-v1-q28",
          section: "listening",
          type: "listening",
          audioTrackId: "n5-m1-aud-04",
          prompt: "請聽問路對話：郵局（郵便局）在什麼位置？",
          options: [
            "白色建築物的旁邊、銀行的前面",
            "白色建築物的後面、銀行的裡面",
            "車站的旁邊、醫院的前面",
            "銀行的後面、公園的對面"
          ],
          answer: 0,
          explanation: "女生說「あの白い建物の隣です（那棟白色建築物的旁邊）」，男生確認「銀行の前ですね（在銀行前面對吧）」，女生回答「はい、そうです」。",
          links: { unitId: "b-u4", chapterId: "tb-ch3", flashcardId: "fc-b16", kanjiId: "kj-n5-027" }
        },
        {
          id: "mn5-v1-q29",
          section: "listening",
          type: "listening",
          audioTrackId: "n5-m1-aud-05",
          prompt: "請聽對話：這位女生在「星期六（土曜日）」做了什麼事？",
          options: [
            "和朋友出去買東西",
            "因為下雨，在家看書",
            "去圖書館借書",
            "去公園賞花"
          ],
          answer: 1,
          explanation: "女生區分了兩天：「土曜日は雨でしたから、家で本を読んでいました（週六因為下雨在家看書）」，和朋友去購物是星期日的事！",
          links: { unitId: "b-u5", chapterId: "tb-ch7", flashcardId: "fc-b12", kanjiId: "kj-n5-067" }
        },
        {
          id: "mn5-v1-q30",
          section: "listening",
          type: "listening",
          audioTrackId: "n5-m1-aud-06",
          prompt: "請聽老師在教室的宣布：明天的考試「不可以」做什麼？",
          options: [
            "不可以把橡皮擦放在桌上",
            "不可以用鉛筆作答",
            "不可以使用字典",
            "不可以九點以前進教室"
          ],
          answer: 2,
          explanation: "老師說「机の上には鉛筆と消しゴムだけ出してください。辞書は使わないでください」（桌上只拿鉛筆與橡皮擦，請不要使用字典）。",
          links: { unitId: "b-u4", chapterId: "tb-ch7", flashcardId: "fc-b10", kanjiId: "kj-n5-092" }
        },
        {
          id: "mn5-v1-q31",
          section: "listening",
          type: "listening",
          audioTrackId: "n5-m1-aud-07",
          prompt: "請聽咖啡廳點餐對話：兩位客人分別點了什麼飲料？",
          options: [
            "男生點熱咖啡，女生點冰茶",
            "兩個人都點熱咖啡",
            "男生點冰咖啡，女生點熱茶",
            "男生點熱茶，女生點冰水"
          ],
          answer: 0,
          explanation: "男生說「熱い（あつい）コーヒーをお願いします」，女生說「冷たい（つめたい）お茶をください」。",
          links: { unitId: "b-u2", chapterId: "tb-ch6", flashcardId: "fc-b18", kanjiId: "kj-n5-087" }
        },
        {
          id: "mn5-v1-q32",
          section: "listening",
          type: "listening",
          audioTrackId: "n5-m1-aud-08",
          prompt: "請聽暑假計畫對話：李同學（リーさん）今年暑假打算做什麼？",
          options: [
            "先回自己的國家，再去北海道",
            "留在學校每天打工",
            "回國探望父母兩個月",
            "不回國，想去北海道旅行"
          ],
          answer: 3,
          explanation: "李同學回答「いいえ、今年は帰りません。北海道へ旅行に行きたいです」（今年不回國，想去北海道旅行）。",
          links: { unitId: "b-u6", chapterId: "tb-ch7", flashcardId: "fc-b26", kanjiId: "kj-n5-080" }
        }
      ]
    }
  ]
};
