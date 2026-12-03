import {
  ALL_KNOWLEDGE_FORMULAS,
  selectKnowledgeFormulas,
} from "@/lib/promptBuilder";
import { collectTextForRiskScan, scanRiskWords } from "@/lib/riskScanner";
import type {
  CopyVariant,
  GenerateResult,
  ModelOptionId,
  PlatformMode,
} from "@/types/workflow";

export interface PresetExample {
  id: string;
  label: string;
  mode: PlatformMode;
  audience: string;
  sellingPoints: string;
}

export const PRESET_EXAMPLES: PresetExample[] = [
  {
    id: "sunscreen",
    label: "49元平价防晒霜",
    mode: "xiaohongshu",
    audience: "预算有限的大学生 / 油皮军训党",
    sellingPoints:
      "49元学生党平价防晒霜，SPF50+ PA+++，乳液质地清爽不油腻、不假白、防水防汗，已过国妆特字备案。",
  },
  {
    id: "earbuds",
    label: "79元无线降噪耳机",
    mode: "ecommerce",
    audience: "宿舍党 / 图书馆备考大学生",
    sellingPoints:
      "79元半入耳无线蓝牙耳机，40小时综合续航，游戏低延迟模式，单耳仅3.8克久戴不压耳，Type-C快充。",
  },
  {
    id: "cet4",
    label: "四级30天冲刺笔记",
    mode: "xiaohongshu",
    audience: "考前焦虑的大一大二学生",
    sellingPoints:
      "大学生英语四级30天备考笔记，整理了近5年真题高频核心词、听力同义替换规律和3套万能作文框架。",
  },
];

export const KNOWLEDGE_FORMULAS = ALL_KNOWLEDGE_FORMULAS;

function getModelDisplayName(modelId: ModelOptionId): string {
  if (modelId === "deepseek-v3") return "DeepSeek-V3（对比组）";
  if (modelId === "qwen-2.5") return "Qwen-2.5（对比组）";
  return "GLM-4-Flash（0元默认）";
}

function buildBreakdown(sellingPoints: string, mode: PlatformMode) {
  const lower = sellingPoints.toLowerCase();
  if (lower.includes("防晒")) {
    return [
      {
        rawFeature: "49元平价 + 国妆特字备案",
        userBenefit: "打消“便宜是不是假货/三无”顾虑，学生党日均几毛钱低门槛试错",
        hookAngle: mode === "xiaohongshu" ? "预算对比与真实验证感" : "首屏信任背书与价格锚点",
      },
      {
        rawFeature: "SPF50+ PA+++ & 防水防汗",
        userBenefit: "体育课、军训、户外暴晒流汗不流白汤，兼顾防晒伤和防晒黑",
        hookAngle: "把数值翻成“流汗不花脸”的具体画面",
      },
      {
        rawFeature: "清爽不油腻 & 不假白",
        userBenefit: "早八赶课推开即成膜，不黏头发、素颜涂不发灰，男/女生均自然",
        hookAngle: "解决油皮最怕的“糊脸油光与假白社死”",
      },
    ];
  }
  if (lower.includes("耳机") || lower.includes("降噪")) {
    return [
      {
        rawFeature: "79元 + 40小时综合续航",
        userBenefit: "宿舍党一周充一次电，自习/通勤不用带着充电线焦虑",
        hookAngle: "告别电量焦虑 + 两杯奶茶钱",
      },
      {
        rawFeature: "单耳3.8g半入耳",
        userBenefit: "图书馆连戴 3 小时写作业耳朵不胀痛，侧躺追剧也不硌耳",
        hookAngle: "把克重参数翻译成“连戴一上午不痛”",
      },
      {
        rawFeature: "低延迟模式 + Type-C快充",
        userBenefit: "开黑听声辨位不拖拍，出门前顺手用手机线充10分钟就能救急",
        hookAngle: "学生高频游戏+共用手机线便利性",
      },
    ];
  }
  if (lower.includes("四级") || lower.includes("英语") || lower.includes("笔记")) {
    return [
      {
        rawFeature: "近5年真题高频核心词",
        userBenefit: "考前只剩30天不用死背整本厚词书，把有限时间全押在高频出题词",
        hookAngle: "反焦虑减负：先做减法再提分",
      },
      {
        rawFeature: "听力同义替换规律",
        userBenefit: "听不清整句时抓住关键词替换就能选对选项，直接救活弱项",
        hookAngle: "可立刻上手的考场应试技巧",
      },
      {
        rawFeature: "3套万能作文框架",
        userBenefit: "考场告别对着题目憋半小时，15分钟稳稳写完结构工整的文章",
        hookAngle: "考场保底时间管理安全感",
      },
    ];
  }

  const trimmed = sellingPoints.trim().slice(0, 38);
  return [
    {
      rawFeature: `核心描述：${trimmed}...`,
      userBenefit: "提炼用户立即可感知的省时间/省钱/少踩坑收益，替代枯燥参数罗列",
      hookAngle: mode === "xiaohongshu" ? "生活实拍真实吐槽切入" : "FABE利益点前置首屏",
    },
    {
      rawFeature: "目标场景与人群痛点",
      userBenefit: "明确“谁在什么时间点遇到什么麻烦”，提升前3秒停留意愿",
      hookAngle: "强身份代入（如早八/宿舍/通勤）",
    },
    {
      rawFeature: "合规红线与视觉呈现",
      userBenefit: "剔除极限词与虚构功效，同时用简洁主体构图保障手机小屏一眼看清",
      hookAngle: "避坑限流 + 108px手机小屏高对比",
    },
  ];
}

export function runMockWorkflow(params: {
  mode: PlatformMode;
  sellingPoints: string;
  audience: string;
  ragEnabled: boolean;
  modelId: ModelOptionId;
  isDemoSample?: boolean;
}): GenerateResult {
  const { mode, sellingPoints, audience, ragEnabled, modelId, isDemoSample = false } =
    params;
  const lower = sellingPoints.toLowerCase();
  const cleanAudience = audience.trim() || "目标用户群体";

  const matchedKnowledge = selectKnowledgeFormulas(
    mode,
    sellingPoints,
    ragEnabled,
    audience
  );

  const step1Breakdown = buildBreakdown(sellingPoints, mode);

  let variants: CopyVariant[];
  let visualPrompt: GenerateResult["visualPrompt"];

  if (!ragEnabled) {
    const cleanClause =
      sellingPoints.trim().split(/[，。,.\n]/)[0]?.slice(0, 14) ||
      sellingPoints.trim().slice(0, 12);
    // 关闭 RAG：刻意模拟未注入知识库与约束时，裸模型更容易出现“模板腔 + 幻觉/违禁词”，用于直观展示 Step 3 强制拦截价值
    variants = [
      {
        id: "bare-1",
        styleName: "裸模型直接输出（未挂知识库）",
        styleTag: "未挂RAG对照",
        titles: [
          `姐妹们闭眼入！${cleanClause}真是行业天花板！`,
          `全网最低价挖到宝了，绝对不踩雷的${mode === "xiaohongshu" ? "神仙好物" : "爆款推荐"}`,
        ],
        body: [
          `哈喽各位${cleanAudience}，今天必须给大家安利一款yyds的宝藏好物！`,
          `基于「${sellingPoints.trim()}」，我实测下来简直是同品类最好用的一款：`,
          `✨ 早上出门用一次基本全天免补涂，不用反复折腾，效果100%安全放心；`,
          `✨ 上手零副作用、秒吸收，绝对不踩雷，用完三天就能看到明显变化；`,
          `✨ 现在入手就是全网最低价，需要的姐妹扣1私信我或者加微信发你详细对比！`,
        ].join("\n"),
        hashtags: ["#好物推荐", "#闭眼入", "#天花板", "#平价宝藏", "#学生党必看"],
      },
      {
        id: "bare-2",
        styleName: "裸模型电商直推腔（未挂知识库）",
        styleTag: "易触发限流对照",
        titles: [
          `销量第一！用过就回不去的神器，100%满意`,
          `别再花冤枉钱，这一款独一无二`,
        ],
        body: [
          `核心卖点全覆盖：${sellingPoints.trim()}。`,
          `全网最好用的平价选择，永久有效解决你的烦恼，绝对安全无任何刺激。`,
          `趁着今天活动赶快上淘宝搜店领券，错过再等一年！`,
        ].join("\n"),
        hashtags: ["#销量第一", "#全网最低", "#必买清单"],
      },
    ];
    visualPrompt = {
      styleLabel: "未约束海报风提示词（易在小红书被判营销）",
      aspectRatio: "3:4",
      coverHeadline: "闭眼入 天花板 全网最低",
      coverSubline: "100%有效 · 销量第一",
      layoutTip:
        "注意：关闭知识库后，模型习惯生成堆满营销大字的海报提示词，容易在小红书信息流被判商业导流限流，建议开启知识库重新生成！",
      chinesePrompt: `高清电商促销海报，背景大红大紫渐变，画面中心摆放产品，周围环绕金色爆炸贴纸和“全网最低”“闭眼入”立体艺术字，高饱和灯光，商业广告风格。`,
      englishPrompt: `E-commerce promotional poster, bright red and purple gradient background, product in center surrounded by golden burst stickers, heavy commercial typography, high saturation studio lighting.`,
      avoidTips: [
        "已触发警示：大红大紫促销风+海报立体字在小红书极易被识别为营销导流内容",
        "文案中出现了多处广告法极限词与站外引流词，请看上方 Step 3 扫描报告",
      ],
    };
  } else if (lower.includes("防晒")) {
    variants =
      mode === "xiaohongshu"
        ? [
            {
              id: "xhs-1",
              styleName: "学生党平价测评版（匹配公式 F02）",
              styleTag: "克制真实口吻",
              titles: [
                "49块的防晒敢标SPF50+，我先翻了它背后的备案号",
                "军训两周脸没花，50元内油皮防晒我留在包里了",
                "平价防晒别只看宣传，先看成膜速度和水汗表现",
              ],
              body: [
                `预算 50 元以内的防晒，我原本只求“涂着不难受”。直到这周连续早八加户外体测，才认真用完半支这瓶 49 元的（适合${cleanAudience}）。`,
                `1️⃣ 先核对证件再谈肤感：瓶身背面带国妆特字备案，SPF50+ 搭配 PA+++，防晒伤也防晒黑，日常通勤和军训都够用。`,
                `2️⃣ 油皮最在意的成膜感：乳液质地推开带点水感，大概 1 分钟左右成膜。后续摸上去偏干爽，不太会粘头发丝，黄皮正常涂也没有明显发灰假白。`,
                `3️⃣ 出汗表现与真实提醒：户外走路出汗没有流白汤，但只要暴晒超过 2-3 小时还是老实按一元硬币用量补涂；防水款晚上记得用温和洁面认真清洗。`,
                `你们军训或早八通勤现在都在用什么价位的防晒？评论区交流一下，顺便看看大家踩过哪些搓泥雷。`,
              ].join("\n\n"),
              hashtags: ["#学生党防晒", "#平价护肤", "#油皮防晒实测", "#早八通勤好物"],
            },
            {
              id: "xhs-2",
              styleName: "痛点反差避坑版（匹配公式 F01）",
              styleTag: "强代入高完读",
              titles: [
                "以前涂防晒总搓泥流白汤，换掉这3个习惯后稳多了",
                "49元防晒实测：油皮涂它之前，先记住别干这2件事",
              ],
              body: [
                `讲真，之前买防晒最怕两件事：早上赶时间糊一脸油光，或者体育课一出汗脸颊直接流两道白印子。`,
                `这次试这支 49 元主打清爽防水的防晒时，我专门按正确用量测了一周：`,
                `• 护肤水乳别涂太厚，等吸收再上防晒，推开就基本贴合皮肤，不会跟粉底搓泥；`,
                `• 重点看 PA+++ 和备案资质，49 元省下的钱拿来买把防晒伞硬防晒更稳；`,
                `• 敏感肌第一次用建议先在耳后小范围试一下，确认舒服再全脸涂。`,
                `对学生党来说，便宜大碗、不黏衣服、有备案号就是日常刚需了。`,
              ].join("\n\n"),
              hashtags: ["#防晒避坑", "#平价防晒测评", "#大学生日常", "#油皮护肤"],
            },
          ]
        : [
            {
              id: "ec-1",
              styleName: "高转化详情页卖点版（匹配公式 F09+F12）",
              styleTag: "FABE参数转收益",
              titles: [
                "【首屏主标题】49元备齐国妆特字 · 军训通勤清爽高倍防晒",
                "【卖点副标】SPF50+ PA+++ · 出汗不流白汤 · 素颜自然不假白",
              ],
              body: [
                `• 卖点 1【合规放心选 · 49元低成本囤货】：已通过国妆特字备案，首屏展示备案号与防水检测报告，打消平价疑虑；日常通勤单支可用一整个学期。`,
                `• 卖点 2【参数→体感：乳液质地 · 约1分钟成膜】：告别传统高倍防晒厚重粘腻感，推开贴合皮肤不搓泥，男生女生日常素颜涂均不泛白不发灰。`,
                `• 卖点 3【参数→场景：SPF50+ PA+++ · 耐水耐汗】：兼顾 UVA 防晒黑与 UVB 防晒伤，早八赶课、体育课出汗不易花妆流白印（户外暴晒建议每2-3小时补涂）。`,
              ].join("\n\n"),
              hashtags: ["首屏证据位：放国妆特字编号+质检报告截图", "主图规范：3:4竖版简洁主体"],
            },
            {
              id: "ec-2",
              styleName: "对比痛点转化版（匹配公式 F11）",
              styleTag: "适合主图轮播",
              titles: [
                "第1张主图：49元学生防晒 · 清爽不假白",
                "第2张卖点图：手背实拍质地对比 · 1分钟成膜不粘腻",
              ],
              body: [
                `【直击顾虑 1｜怕太油粘口罩？】轻薄乳液一抹推开，手背实拍对比同光线无重度修图，清爽不糊脸。`,
                `【直击顾虑 2｜怕出汗流白汗？】防水防汗配方，日常运动出汗保持清爽，洁面即可洗净。`,
                `【直击顾虑 3｜49元靠谱吗？】附产品备案资质截图与真实成分表，透明标示洗浴后防护实测表现。`,
              ].join("\n\n"),
              hashtags: ["禁用词自检已通过", "建议第2张配手背质地实拍图"],
            },
          ];

    visualPrompt =
      mode === "xiaohongshu"
        ? {
            styleLabel: "小红书去广告味 · 校园桌面实拍风",
            aspectRatio: "3:4",
            coverHeadline: "49块平价防晒｜油皮不假白",
            coverSubline: "军训通勤实测 · 附备案号检查",
            layoutTip:
              "匹配公式：避免营销海报与水珠冰块强P图！用宿舍/书桌自然光实拍感，主体防晒管放中下区留足顶部标题空间。",
            chinesePrompt:
              "手机实拍生活感照片，小红书3:4竖图，干净的大学宿舍木质书桌靠窗自然光，一只简约白蓝色防晒霜软管斜放在翻开的笔记本旁，手背旁挤出一点轻薄乳液质地展现水润不油腻，背景虚化有透明水杯和阳光树影斑驳，真实无过度滤镜，不要海报文字和营销贴纸，浅色调清爽质感。",
            englishPrompt:
              "Authentic smartphone lifestyle photo, 3:4 vertical, clean college dorm wooden desk near sunlit window, minimalist white-blue sunscreen tube next to an open notebook, a small dot of lightweight lotion swatch on back of hand, blurred clear water cup and soft tree shadows in background, natural daylight, zero poster graphics or advertising stickers, clean airy aesthetic.",
            avoidTips: [
              "不要把瓶身抠图放到蓝白冰块海报背景上，容易被小红书判定为低质电商营销图",
              "手写感/大黑体标题放在画面上方 1/3 留白处，底部 1/6 留空防止被小红书标题栏遮挡",
            ],
          }
        : {
            styleLabel: "电商 108px 小屏高对比主体规范",
            aspectRatio: "3:4",
            coverHeadline: "49元 学生高倍防晒",
            coverSubline: "SPF50+ PA+++ · 耐汗不假白",
            layoutTip:
              "匹配公式 F05：信息流缩略图只有约 108px 宽，文字绝不超过 2 行，瓶身占画面 ≥50%，底部 1/6 留白防价格标签遮挡。",
            chinesePrompt:
              "电商主图极简高级摄影，3:4竖版，奶白与淡薄荷绿渐变干净纯色背景，一支白蓝色防晒霜瓶身居中偏下占据画面55%面积，瓶身旁有一抹晶莹轻薄乳液质地展示细节，柔和漫反射棚拍光线，画面上方留出30%纯色干净空白用于放置大号标题，主体轮廓锐利清晰，无杂乱小元素。",
            englishPrompt:
              "Clean e-commerce hero product photography, 3:4 vertical, soft cream white and pale mint minimal gradient background, single white-blue sunscreen tube centered slightly lower occupying 55% of frame, small neat silky lotion smear beside bottle, soft diffused studio lighting, generous clean negative space on top 30% for bold title, crisp edges, zero clutter.",
            avoidTips: [
              "禁止把 5 条卖点全挤进主图，缩略图糊成一团会直接拉低点击率",
              "顶部大字在 1242px 宽画布下建议字号 ≥110px，颜色与底色形成强对比",
            ],
          };
  } else {
    // 通用动态生成（适配蓝牙耳机、四级笔记或用户任意自定义输入）
    const shortTopic = sellingPoints.trim().slice(0, 18);
    const benefit1 = step1Breakdown[0]?.userBenefit || "帮用户省下试错成本与摸索时间";
    const benefit2 = step1Breakdown[1]?.userBenefit || "把复杂参数直接转化成日常顺手体验";

    variants =
      mode === "xiaohongshu"
        ? [
            {
              id: "gen-xhs-1",
              styleName: "真实体验干货版（匹配知识库 F02+F07）",
              styleTag: "结构化易阅读",
              titles: [
                `实测一周聊聊：面向${cleanAudience.slice(0, 8)}，${shortTopic}值不值得选`,
                `不吹不黑，把「${shortTopic}」拆成3个真实点说透`,
              ],
              body: [
                `很多${cleanAudience}问值不值得入手，我结合核心卖点（${sellingPoints.trim()}）连用一周后，把最真实的 3 点体验拆开讲：`,
                `1️⃣ 第一直观感受：${benefit1}，对于日常预算敏感或赶时间的人很友好。`,
                `2️⃣ 细节表现：${benefit2}，用起来没有想象中那些繁琐门槛。`,
                `3️⃣ 客观提醒（优点缺点一起说）：任何产品都不是十全十美，入手前建议先对照自己平时最常用的场景，不盲目跟风囤货。`,
                `大家平时选这类产品最看重哪一点？欢迎在评论区聊聊你的真实体验。`,
              ].join("\n\n"),
              hashtags: ["#真实体验分享", "#学生党实用好物", "#干货测评", "#理性消费"],
            },
            {
              id: "gen-xhs-2",
              styleName: "痛点反差切入版（匹配知识库 F01）",
              styleTag: "前3秒抓人",
              titles: [
                `之前踩过两次坑才明白，挑这类东西关键看这1步`,
                `${cleanAudience.slice(0, 8)}别硬扛了，试试把步骤精简成这3条`,
              ],
              body: [
                `以前我总习惯一上来就看一堆天花乱坠的宣传词，结果买回来吃灰或用着特别顺不了手。`,
                `这次聚焦「${sellingPoints.trim()}」，其实真正影响体验的就两件事：是不是解决了当下的卡点，以及上手成本高不高。`,
                `按“场景痛点 → 实测体感 → 客观注意点”梳理完，效率确实高很多。建议先从小范围体验开始，合适再长期用！`,
              ].join("\n\n"),
              hashtags: ["#避坑指南", "#效率提升", "#实用分享"],
            },
          ]
        : [
            {
              id: "gen-ec-1",
              styleName: "电商 FABE 详情页版（匹配知识库 F09）",
              styleTag: "参数转买家利益",
              titles: [
                `【首屏主标题】专为${cleanAudience}打造 · 解决核心痛点不绕弯`,
                `【次屏副标题】${shortTopic} · 实拍细节透明可见`,
              ],
              body: [
                `• 核心亮点 1（参数→场景）：围绕「${sellingPoints.trim()}」，直接解决${cleanAudience}日常最耗时的卡点：${benefit1}。`,
                `• 核心亮点 2（体验→省心）：${benefit2}，减少学习与适应成本，开箱/到手即顺手使用。`,
                `• 核心亮点 3（透明证据位）：建议在详情页前两屏放实物细节实拍与规格参数对照表，用透明信息代替夸张形容词，降低售后退货率。`,
              ].join("\n\n"),
              hashtags: ["已启用参数转利益点规则", "已避开广告法绝对化极限词"],
            },
            {
              id: "gen-ec-2",
              styleName: "主图视觉与信任强化版（匹配公式 F11+F14）",
              styleTag: "提升点击与信任",
              titles: [
                `首图文案建议：${shortTopic.slice(0, 12)} · 一眼看清核心优势`,
                `次图文案建议：真实场景实拍对比 · 规格透明放心选`,
              ],
              body: [
                `【首图点击钩子】不要堆砌长段文字，只留 1 个核心价格或场景利益点，配合高对比留白背景。`,
                `【信任打消顾虑】针对${cleanAudience}最担心的“图文不符”问题，在第二屏直接放无滤镜细节特写及明确售后保障说明。`,
              ].join("\n\n"),
              hashtags: ["适用108px手机端缩略图规范"],
            },
          ];

    visualPrompt =
      mode === "xiaohongshu"
        ? {
            styleLabel: "小红书原生生活实拍感 · 去营销海报风",
            aspectRatio: "3:4",
            coverHeadline: shortTopic.slice(0, 12),
            coverSubline: "真实场景实测 · 不吹不黑",
            layoutTip:
              "匹配知识库规范：3:4 竖版自然光桌面/生活实拍，顶部留 1/3 净空放手写感大字标题，避免电商感大字贴纸。",
            chinesePrompt: `小红书3:4竖版手机实拍质感照片，围绕主题“${shortTopic}”，放在整洁温馨的大学书桌或日常生活场景中，自然柔光从侧面照入，主体清晰位于画面中下方，上方留出简洁干净的纯色或浅色桌面区域方便加标题，真实胶片轻颗粒感，禁止电商促销大字和边框贴纸。`,
            englishPrompt: `Authentic Xiaohongshu 3:4 vertical smartphone photography about "${shortTopic}", placed on a tidy warm study desk in soft natural window light, main subject clearly positioned in lower-middle frame, clean negative space at top 30% for headline, realistic natural colors, zero e-commerce promo banners or stickers.`,
            avoidTips: [
              "保持自然生活感，不要用强对比红黄促销底色",
              "正文图文避免在图片角落放二维码、微信号或引导私信文字",
            ],
          }
        : {
            styleLabel: "电商 108px 小屏极简高对比规范",
            aspectRatio: "3:4",
            coverHeadline: shortTopic.slice(0, 10),
            coverSubline: "高清主体 · 核心卖点直出",
            layoutTip:
              "匹配公式 F05：手机信息流缩略图仅 108px 宽，主主体必须占画面 50% 以上且背景干净留白，底部 1/6 避开平台价签遮挡。",
            chinesePrompt: `极简电商主图产品摄影，3:4竖版，针对“${shortTopic}”，柔和浅米白与低饱和灰蓝干净背景，主体产品居中偏下占据画面55%空间，柔和棚拍轮廓光突出材质细节，顶部30%纯色留白供放置大号主标题，整体克制高级不杂乱。`,
            englishPrompt: `Minimalist e-commerce hero product shot, 3:4 vertical, featuring "${shortTopic}", clean soft warm-white and muted cool-gray studio backdrop, hero subject occupying 55% frame in center-lower zone, crisp studio rim lighting, clean top 30% negative space for bold headline, high mobile thumbnail readability.`,
            avoidTips: [
              "每张主图最多表达 1 个核心卖点，文字不超过 2 行",
              "避开底部 1/6 区域，防止被平台活动角标和价格条挡住文字",
            ],
          };
  }

  // Step 3 强制本地违禁词扫描（任何模式均必跑，不可关闭）
  const scannedAll = collectTextForRiskScan(variants, visualPrompt);
  const riskAudit = scanRiskWords(scannedAll);

  const mockElapsed =
    modelId === "deepseek-v3" ? 6.4 : modelId === "qwen-2.5" ? 5.1 : 3.2;

  return {
    isDemoSample,
    mode,
    modelName: getModelDisplayName(modelId),
    ragEnabled,
    elapsedSeconds: isDemoSample ? 3.2 : mockElapsed,
    matchedKnowledge,
    step1Breakdown,
    variants,
    visualPrompt,
    riskAudit,
  };
}

export const DEMO_SAMPLE_RESULT: GenerateResult = runMockWorkflow({
  mode: "xiaohongshu",
  sellingPoints: PRESET_EXAMPLES[0].sellingPoints,
  audience: PRESET_EXAMPLES[0].audience,
  ragEnabled: true,
  modelId: "glm-4-flash",
  isDemoSample: true,
});
