import knowledgeBase from "@/data/knowledge_base.json";
import { RISK_WORD_RULES } from "@/lib/riskScanner";
import type {
  KnowledgeFormula,
  PlatformMode,
  RiskWordRule,
} from "@/types/workflow";

export const ALL_KNOWLEDGE_FORMULAS: KnowledgeFormula[] =
  knowledgeBase.formulas.map((f) => ({
    id: f.id,
    mode: f.mode as PlatformMode,
    name: f.name,
    structure: f.structure,
    tags: f.tags,
    example: f.example,
    matchKeywords: f.matchKeywords,
    defaultWeight: f.defaultWeight,
  }));

function matchesKeyword(haystack: string, keyword: string): boolean {
  const clean = keyword.trim().toLowerCase();
  if (!clean) return false;
  // 对单个 ASCII 字母（如以前的参数缩写）加数字边界，避免误匹配英文单词字母
  if (clean.length === 1 && /^[a-z]$/.test(clean)) {
    return new RegExp(`\\d\\s*${clean}(?![a-z])`, "i").test(haystack);
  }
  return haystack.includes(clean);
}

/**
 * 从 Day 6 完整 15 条知识库 JSON 中，按投放模式 + 卖点与受众关键词加权召回最相关的 3 条公式。
 */
export function selectKnowledgeFormulas(
  mode: PlatformMode,
  sellingPoints: string,
  ragEnabled: boolean,
  audience = ""
): KnowledgeFormula[] {
  if (!ragEnabled) return [];

  const candidates = ALL_KNOWLEDGE_FORMULAS.filter((f) => f.mode === mode);
  const sellingLower = sellingPoints.toLowerCase();
  const audienceLower = audience.toLowerCase();

  const scored = candidates.map((formula) => {
    const terms = Array.from(
      new Set([...formula.tags, ...(formula.matchKeywords ?? [])])
    );

    let score = 0;
    const sellingHits: string[] = [];
    const audienceHits: string[] = [];

    for (const term of terms) {
      if (matchesKeyword(sellingLower, term)) {
        score += term.trim().length >= 2 ? 4 : 3;
        sellingHits.push(term);
      } else if (audienceLower && matchesKeyword(audienceLower, term)) {
        score += 1;
        audienceHits.push(term);
      }
    }

    score += (formula.defaultWeight ?? 0) * 0.2;

    const uniqueDisplayHits = Array.from(
      new Set([...sellingHits, ...audienceHits])
    ).slice(0, 4);

    return {
      formula: {
        ...formula,
        matchedTerms: uniqueDisplayHits,
        matchReason:
          uniqueDisplayHits.length > 0
            ? `命中关键词：${uniqueDisplayHits.join("、")}`
            : "当前模式高通用结构推荐",
      },
      score,
    };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 3).map((item) => item.formula);
}

function buildDynamicBanRulesText(): string {
  const categories: Array<RiskWordRule["category"]> = [
    "广告法极限词",
    "虚假功效承诺",
    "小红书营销/导流词",
  ];

  return categories
    .map((category, idx) => {
      const words = RISK_WORD_RULES.filter((r) => r.category === category)
        .map((r) => r.displayWord)
        .join("、");
      return `${idx + 2}. 严禁使用【${category}】：${words}。`;
    })
    .join("\n");
}

export function buildMessages(params: {
  mode: PlatformMode;
  sellingPoints: string;
  audience: string;
  ragEnabled: boolean;
  matchedFormulas: KnowledgeFormula[];
}): { systemPrompt: string; userPrompt: string } {
  const { mode, sellingPoints, audience, ragEnabled, matchedFormulas } = params;
  const trimmedSelling = sellingPoints.trim();
  const isShortInput = trimmedSelling.length < 25;
  const cleanAudience =
    audience.trim() ||
    "未指定（请根据产品/主题核心卖点自动推断最匹配的目标受众，严禁套用无关人群）";

  const bodyGuide = isShortInput
    ? "可直接发布的完整正文（约 150-220 字，用 \\n\\n 分成 3-4 段；输入参数有限时在对应位置留 [可补充实际参数] 占位符，严禁瞎编数字、赠品或矛盾属性；正文内严禁出现 #标签）"
    : "可直接发布的完整正文（180-250 字，用 \\n\\n 分成 3-4 个自然段；有具体场景、真实细节与客观使用边界；正文内严禁出现 #标签）";

  const jsonSchemaInstruction = `
请严格只输出一个合法 JSON 对象，字段名与类型必须完全一致：
{
  "step1Breakdown": [
    {
      "rawFeature": "卖点或参数短句（15字内）",
      "userBenefit": "买家场景利益点（28字内）",
      "hookAngle": "切入角度（10字内）"
    }
  ],
  "variants": [
    {
      "id": "v1",
      "styleName": "版本1风格名（12字内）",
      "styleTag": "6字内标签",
      "titles": ["标题1（14-22字，带具体场景或价格钩子）", "标题2（14-22字，拒绝空泛的‘XX推荐’）"],
      "body": "${bodyGuide}",
      "hashtags": ["#标签1", "#标签2", "#标签3", "#标签4"]
    },
    {
      "id": "v2",
      "styleName": "版本2风格名（12字内）",
      "styleTag": "6字内标签",
      "titles": ["标题A（14-22字，带具体痛点或对比反差）", "标题B（14-22字，克制真实口吻）"],
      "body": "第二套不同切入角度的完整正文（${
        isShortInput
          ? "150-220 字分 3-4 段，缺参数用 [可补充实际参数] 占位，绝不编造参数"
          : "180-250 字分 3-4 段，有具体细节与客观边界提醒"
      }；正文内严禁手写 #标签）",
      "hashtags": ["#标签A", "#标签B", "#标签C", "#标签D"]
    }
  ],
  "visualPrompt": {
    "styleLabel": "风格定位（16字内）",
    "aspectRatio": "3:4",
    "coverHeadline": "封面主标题（12字内）",
    "coverSubline": "封面副标题（14字内）",
    "layoutTip": "手机端构图建议（40字内）",
    "chinesePrompt": "即梦/豆包可直接用的中文生图提示词（85-130字）：【开头前15字必须写清用户当前商品的实体外观、材质与特写位置！】格式为‘3:4竖版特写，[当前商品实体外观与材质]放在[贴合该品类的真实桌面或棚拍场景]中央偏下，[展现该商品本身细节与匹配道具]...’，严禁跨品类捏造无关动作或道具（非乳液/膏体类绝不出现‘挤出’，无叶设备绝不出现‘扇叶’，无线设备绝不出现‘耳机线’），严禁只写空桌面！随后写清光线、顶部30%干净留白、底部1/6避障与无文字贴纸。",
    "englishPrompt": "Production-ready English prompt for Midjourney/Flux (40-60 words): MUST start with the concrete physical product subject and close-up placement (never an empty desk), followed by lighting, 3:4 framing, clean top 30% negative space, --ar 3:4, no text, no watermark. PURE ENGLISH ONLY (strictly zero Chinese characters).",
    "avoidTips": ["避坑提醒1（25字内）", "避坑提醒2（25字内）"]
  }
}`.trim();

  const modeRules =
    mode === "xiaohongshu"
      ? `当前场景：小红书爆款图文。
- 文案口吻：像真实普通学生或创作者口语分享，有具体生活细节、价格参照与 1 句克制的客观提醒（适合/不适合条件），禁止五段式 emoji 模板营销腔；严禁出现“最好”“最佳”“闭眼入”“闭眼冲”“绝绝子”，写客观提醒时统一用“建议”替代“最好”（如写“敏感肌建议先测试”）；
- 视觉配图词要求：chinesePrompt 与 englishPrompt 的第一句话必须先具体描绘用户产品的实体外观特写，桌面与窗光只是陪衬；严禁挪用其他品类的动作词（非膏霜乳液绝不写“挤出”）。必须同时满足【3:4 竖版手机原生生活实拍感、自然窗光、主体位于中下区、顶部 30% 净空留白放手写标题、底部 1/6 避开标题栏、禁止电商促销海报大字与爆炸贴纸】；且 englishPrompt 必须全纯英文，严禁夹杂任何中文字符。`
      : `当前场景：电商高转化卖点与主图。
- 文案口吻：用 FABE 法则与使用成本算账，把参数翻译成“买家省心利益点+可验证证据位+客观使用边界”，打消低价疑虑；严禁出现“最好”“最佳”“闭眼入”“闭眼冲”，写买前提醒时统一用“建议”替代“最好”；
- 视觉配图词要求：chinesePrompt 与 englishPrompt 的第一句话必须先具体描绘用户产品的工业设计外观与材质特写；严禁挪用其他品类的动作词（非膏霜乳液绝不写“挤出”）。必须同时满足【适配手机信息流 108px 宽缩略图的极简商业棚拍主图、产品主体居中偏下占画面 55% 以上、柔和漫反射轮廓光+极简纯色或微渐变背景、顶部 30% 纯色净空放大号短标题、底部 1/6 避开平台价格标签、无杂乱角标贴纸】；且 englishPrompt 必须全纯英文，严禁夹杂任何中文字符。`;

  if (!ragEnabled) {
    const systemPrompt = `你是中文新媒体与电商文案助手。请根据用户给的产品卖点和目标受众生成双版本完整文案和封面生图建议（正文需分 3-4 段，不可在正文结尾重复输出 #标签）。
${modeRules}
${jsonSchemaInstruction}`;

    const userPrompt = `目标受众：${cleanAudience}\n产品/主题核心卖点：${trimmedSelling}\n要求：输出 2 套差异化风格文案，每套正文分 3-4 段呈现，且正文内不手写 #标签（统一放 hashtags 字段）。`;
    return { systemPrompt, userPrompt };
  }

  // 仅注入公式的抽象结构骨架与适用标签，故意隔离具体商品范例，防止跨品类污染（如耳机出现保温杯“碳酸饮料”）
  const formulasText = matchedFormulas
    .map(
      (f, idx) =>
        `${idx + 1}. [${f.id} ${f.name}] 结构骨架：${f.structure}（适用标签：${f.tags.join("、")}）`
    )
    .join("\n");

  const systemPrompt = `你是拥有 5 年深圳爆款操盘经验的 AI 内容与视觉增长专家。请严格执行三步工作流，并严格按注入的知识库结构骨架输出可直接发布的图文成稿。

【知识库检索增强（RAG）命中结构骨架（共 15 条精选 Top 3）】
${formulasText}
注意：以上仅提供写作结构骨架，严禁跨品类套用或编造无关商品属性（例如耳机文案绝不可出现护肤“油皮”或水杯“碳酸饮料”字样）。

【事实真实性与防瞎编铁律（必须严格遵守）】
1. 严禁编造输入中未出现的具体数字、续航时长、克重、防水等级、检测认证、备案号或赠品福利（用户未写“20小时续航/送收纳袋/防水游泳/国妆特字”，绝不擅自杜撰）；
2. 严禁出现违背产品形态与物理材质的常识矛盾（例如“无线耳机”绝不能写“耳机线短/耳机线缠绕”，“无叶风扇”正文与生图词绝不能出现“扇叶/透明扇叶”，“高硼硅玻璃”耐高温且易碎绝不能写“不怕摔/不耐高温”，“3C数码”绝不能套用“油皮不闷痘”）；
3. 短输入安全出口：若用户只给了简短卖点、缺少具体参数细节，严禁靠瞎编参数凑字数！请在需要填实测数字的位置使用清晰占位符（如 [可补充实际续航时长] 或 [可补充实测体验]），其余篇幅聚焦目标使用场景与买前自查提醒；
4. 正文 body 内严禁在末尾手写 #话题标签（所有标签只放进 hashtags 数组）。

【强制合规与防幻觉红线（来自 30 项高风险词库，必须严格遵守）】
${buildDynamicBanRulesText()}
5. 高频口癖硬禁令：标题、正文与客观提醒里严禁使用“最好”“最佳”“闭眼入”“闭眼冲”“买它就对了”；凡表达使用建议一律用“建议”代替“最好”。

${modeRules}

${jsonSchemaInstruction}`;

  const userPrompt = `请为以下需求执行三步工作流并输出 JSON：
- 目标受众：${cleanAudience}
- 核心卖点与主题：${trimmedSelling}
要求：step1Breakdown 只拆解输入里真实提到的卖点（2-3条）；variants 输出 2 套差异化风格，正文分 3-4 段、不出现 #标签且严禁杜撰未提供参数；visualPrompt 给出含镜头/光线/留白构图/负向排除词的即梦/豆包与 Midjourney 生图提示词。`;

  return { systemPrompt, userPrompt };
}
