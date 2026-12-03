import knowledgeBase from "@/data/knowledge_base.json";
import type {
  CopyVariant,
  GenerateResult,
  RiskAuditReport,
  RiskCategory,
  RiskWordHit,
  RiskWordRule,
  VisualPromptSpec,
} from "@/types/workflow";

/**
 * Step 3 确定性本地违禁/限流词规则库（对齐 PRD V1.0 与 Day 6 知识库素材包 B 完整 30 项）。
 * 注意：任何模式下（无论是否开启 RAG）均强制执行，且未命中时不作“绝对合规”承诺。
 */
export const RISK_WORD_RULES: RiskWordRule[] = knowledgeBase.riskRules.map(
  (r) => ({
    id: r.id,
    category: r.category as RiskCategory,
    subCategory: r.subCategory,
    pattern: r.pattern,
    displayWord: r.displayWord,
    riskReason: r.riskReason,
    safeReplacement: r.safeReplacement,
    autoReplaceText: r.autoReplaceText,
  })
);

export const RISK_RULE_COUNT = RISK_WORD_RULES.length;

/**
 * 统一收集需要进入 Step 3 确定性合规扫描的全部文本片段。
 */
export function collectTextForRiskScan(
  variants: CopyVariant[],
  visualPrompt: Pick<VisualPromptSpec, "coverHeadline" | "coverSubline">
): string {
  const parts = [
    visualPrompt.coverHeadline,
    visualPrompt.coverSubline,
    ...variants.flatMap((v) => [...v.titles, v.body, ...v.hashtags]),
  ];
  return parts.join("\n");
}

export function scanRiskWords(text: string): RiskAuditReport {
  const hits: RiskWordHit[] = [];
  let totalHitCount = 0;

  for (const rule of RISK_WORD_RULES) {
    const regex = new RegExp(rule.pattern, "gi");
    const matches = text.match(regex);
    if (matches && matches.length > 0) {
      const uniqueMatched = Array.from(new Set(matches));
      totalHitCount += matches.length;
      hits.push({
        ruleId: rule.id,
        matchedText: uniqueMatched.join(" / "),
        category: rule.category,
        riskReason: rule.riskReason,
        safeReplacement: rule.safeReplacement,
        autoReplaceText: rule.autoReplaceText,
        count: matches.length,
      });
    }
  }

  // 违禁词越多扣分越多；0 命中给 96 分（预留人工复核空间，不给 100 分绝对承诺）
  const complianceScore =
    totalHitCount === 0 ? 96 : Math.max(35, 95 - totalHitCount * 12);

  return {
    hits,
    totalHitCount,
    complianceScore,
    scannedCharCount: text.length,
    disclaimer:
      totalHitCount === 0
        ? `未命中内置 ${RISK_RULE_COUNT} 项高危风险词库，发布前仍建议结合具体类目规则人工复核（不作绝对不限流承诺）。`
        : `共检测到 ${totalHitCount} 处高风险表达（覆盖 ${hits.length} 条规则），可点击「一键合规替换」自动修正或按下方建议手动调整。`,
  };
}

/**
 * 按规则引擎将高危违禁词确定性替换为克制、合规的表达。
 */
export function autoReplaceRiskWords(text: string): {
  text: string;
  replacedCount: number;
} {
  let current = text;
  let replacedCount = 0;

  for (const rule of RISK_WORD_RULES) {
    const regex = new RegExp(rule.pattern, "gi");
    current = current.replace(regex, () => {
      replacedCount += 1;
      return rule.autoReplaceText;
    });
  }

  return { text: current, replacedCount };
}

/**
 * 一键合规替换整份生成结果中的全部标题、正文、标签及封面字，并实时重算 Step 3 合规报告。
 */
export function sanitizeGenerateResult(result: GenerateResult): {
  nextResult: GenerateResult;
  replacedCount: number;
} {
  let replacedCount = 0;

  const apply = (input: string): string => {
    const res = autoReplaceRiskWords(input);
    replacedCount += res.replacedCount;
    return res.text;
  };

  const nextVariants: CopyVariant[] = result.variants.map((v) => ({
    ...v,
    titles: v.titles.map(apply),
    body: apply(v.body),
    hashtags: v.hashtags.map(apply),
  }));

  const nextVisualPrompt: VisualPromptSpec = {
    ...result.visualPrompt,
    coverHeadline: apply(result.visualPrompt.coverHeadline),
    coverSubline: apply(result.visualPrompt.coverSubline),
  };

  const scannedText = collectTextForRiskScan(nextVariants, nextVisualPrompt);
  const nextRiskAudit = scanRiskWords(scannedText);

  return {
    replacedCount,
    nextResult: {
      ...result,
      variants: nextVariants,
      visualPrompt: nextVisualPrompt,
      riskAudit: nextRiskAudit,
    },
  };
}

/**
 * 将文本切分为普通文本与命中风险词高亮片段，供前端安全渲染（避免 innerHTML）。
 */
export function splitTextWithRiskHighlight(
  text: string
): Array<{ text: string; isRisk: boolean; tip?: string }> {
  const combinedPattern = RISK_WORD_RULES.map((r) => `(?:${r.pattern})`).join("|");
  const regex = new RegExp(combinedPattern, "gi");
  const segments: Array<{ text: string; isRisk: boolean; tip?: string }> = [];

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    const matchedStr = match[0];
    if (matchedStr.length === 0) {
      regex.lastIndex += 1;
      continue;
    }
    if (match.index > lastIndex) {
      segments.push({
        text: text.slice(lastIndex, match.index),
        isRisk: false,
      });
    }
    const matchedRule = RISK_WORD_RULES.find((r) =>
      new RegExp(`^(?:${r.pattern})$`, "i").test(matchedStr)
    );
    segments.push({
      text: matchedStr,
      isRisk: true,
      tip: matchedRule
        ? `${matchedRule.category}｜建议：${matchedRule.safeReplacement}`
        : "命中内置风险词库，建议替换",
    });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    segments.push({
      text: text.slice(lastIndex),
      isRisk: false,
    });
  }

  return segments.length > 0 ? segments : [{ text, isRisk: false }];
}
