import { NextResponse } from "next/server";
import { buildMessages, selectKnowledgeFormulas } from "@/lib/promptBuilder";
import { collectTextForRiskScan, scanRiskWords } from "@/lib/riskScanner";
import type {
  BenefitBreakdownItem,
  CopyVariant,
  GenerateApiErrorResponse,
  GenerateApiRequest,
  GenerateResult,
  ModelOptionId,
  PlatformMode,
  VisualPromptSpec,
} from "@/types/workflow";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const REQUEST_TIMEOUT_MS = 45_000;

interface ProviderConfig {
  endpoint: string;
  apiKey: string;
  candidateModels: string[];
  displayLabel: string;
  providerTag: string;
  supportsJsonMode: boolean;
  disableThinking?: boolean;
  zhipuDisableThinking?: boolean;
}

function resolveProviderConfig(
  modelId: ModelOptionId,
  customApiKey?: string
): ProviderConfig | GenerateApiErrorResponse {
  const custom = customApiKey?.trim();

  if (modelId === "glm-4-flash" || modelId === "glm-4.5-flash") {
    const apiKey = custom || process.env.ZHIPU_API_KEY?.trim() || "";
    if (!apiKey) {
      return {
        code: "MISSING_KEY",
        error:
          "尚未配置智谱免费 API Key：请在部署平台环境变量（或本地 .env.local）中配置 ZHIPU_API_KEY，或展开左侧「高级评测对比设置」临时粘贴 Key 测试。",
      };
    }

    if (modelId === "glm-4.5-flash") {
      return {
        endpoint: "https://open.bigmodel.cn/api/paas/v4/chat/completions",
        apiKey,
        candidateModels: ["glm-4.5-flash", "glm-4-flash-250414"],
        displayLabel: "智谱新一代 GLM-4.5-Flash（0元强对比组）",
        providerTag: "智谱 API",
        supportsJsonMode: true,
        zhipuDisableThinking: true,
      };
    }

    const envModel = process.env.ZHIPU_MODEL?.trim();
    const candidates = Array.from(
      new Set([
        ...(envModel ? [envModel] : []),
        "glm-4-flash-250414",
        "glm-4-flash",
      ])
    );
    return {
      endpoint: "https://open.bigmodel.cn/api/paas/v4/chat/completions",
      apiKey,
      candidateModels: candidates,
      displayLabel: "智谱免费 Flash（实时 API）",
      providerTag: "智谱 API",
      supportsJsonMode: true,
    };
  }

  const customIsSf = Boolean(custom && custom.startsWith("sk-"));
  const customIsMs = Boolean(custom && !customIsSf);
  const msKey = customIsMs
    ? custom!
    : !customIsSf
      ? process.env.MODELSCOPE_API_KEY?.trim() || ""
      : "";
  const sfKey = customIsSf
    ? custom!
    : process.env.SILICONFLOW_API_KEY?.trim() || "";

  if (msKey) {
    if (modelId === "deepseek-v3") {
      return {
        endpoint: "https://api-inference.modelscope.cn/v1/chat/completions",
        apiKey: msKey,
        candidateModels: [
          "deepseek-ai/DeepSeek-V4-Pro-0813",
          "deepseek-ai/DeepSeek-V4.1-Flash-1017",
        ],
        displayLabel: "DeepSeek-V4-Pro（魔搭免费 API）",
        providerTag: "魔搭 API",
        supportsJsonMode: false,
        disableThinking: true,
      };
    }

    return {
      endpoint: "https://api-inference.modelscope.cn/v1/chat/completions",
      apiKey: msKey,
      candidateModels: [
        "Qwen/Qwen3.5-122B-A10B",
        "Qwen/Qwen4-35B-A3B",
        "Qwen/Qwen3.8-27B",
      ],
      displayLabel: "Qwen3.5-122B（魔搭免费 API）",
      providerTag: "魔搭 API",
      supportsJsonMode: false,
      disableThinking: true,
    };
  }

  if (!sfKey) {
    return {
      code: "MISSING_KEY",
      error:
        "该魔搭/硅基评测模型需在本地环境或展开「高级设置」填入自定义 Key 调用；公网线上体验请直接选用「智谱 GLM-4-Flash」或「智谱新一代 GLM-4.5-Flash」（0元免配 Key，稳定直连）。",
    };
  }

  if (modelId === "deepseek-v3") {
    return {
      endpoint: "https://api.siliconflow.cn/v1/chat/completions",
      apiKey: sfKey,
      candidateModels: ["deepseek-ai/DeepSeek-V3"],
      displayLabel: "DeepSeek-V3（实时 API）",
      providerTag: "硅基流动",
      supportsJsonMode: false,
    };
  }

  return {
    endpoint: "https://api.siliconflow.cn/v1/chat/completions",
    apiKey: sfKey,
    candidateModels: ["Qwen/Qwen2.5-7B-Instruct"],
    displayLabel: "Qwen-2.5（实时 API）",
    providerTag: "硅基流动",
    supportsJsonMode: false,
  };
}

function extractJsonObject(raw: string): Record<string, unknown> | null {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // Fall through to brace extraction
  }

  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start !== -1 && end > start) {
    try {
      const sliced = cleaned.slice(start, end + 1);
      const parsed = JSON.parse(sliced);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return null;
    }
  }
  return null;
}

const CJK_PROMPT_REPLACEMENTS: Array<[RegExp, string]> = [
  [/斜放在/g, " placed diagonally on "],
  [/偏低|偏下/g, " lower-center "],
  [/特写/g, " close-up "],
  [/留白/g, " negative space "],
  [/自然光/g, " natural light "],
  [/无文字/g, " no text "],
  [/高清/g, " high detail "],
];

function sanitizeEnglishPrompt(raw: string, mode: PlatformMode): string {
  let cleaned = raw ?? "";
  for (const [pattern, replacement] of CJK_PROMPT_REPLACEMENTS) {
    cleaned = cleaned.replace(pattern, replacement);
  }
  cleaned = cleaned
    .replace(/[，。、；：（）「」【】“”‘’！？]/g, ", ")
    .replace(/[\u3400-\u9fff\uf900-\ufaff]+/g, " ")
    .replace(/\s*,\s*/g, ", ")
    .replace(/(?:,\s*){2,}/g, ", ")
    .replace(/\s{2,}/g, " ")
    .replace(/^[\s,]+|[\s,]+$/g, "")
    .trim();

  if (cleaned.length < 35) {
    return mode === "xiaohongshu"
      ? "3:4 vertical smartphone lifestyle photography featuring the everyday product in center-lower frame, soft natural window lighting, clean top 30% negative space for bold headline, bottom 1/6 unobstructed, no text, no watermark, --ar 3:4"
      : "3:4 minimal studio product photography featuring the featured item in center-lower frame over 55% ratio, soft rim lighting, clean top 30% negative space, bottom 1/6 unobstructed, no text, no stickers, --ar 3:4";
  }

  return cleaned;
}

function buildFallbackVisualPrompt(
  mode: PlatformMode,
  sellingPoints: string
): VisualPromptSpec {
  const shortTopic = sellingPoints.trim().slice(0, 12);
  return {
    styleLabel:
      mode === "xiaohongshu"
        ? "小红书自然光生活实拍（降级默认建议）"
        : "电商 108px 手机小屏简洁构图（降级默认建议）",
    aspectRatio: "3:4",
    coverHeadline: shortTopic || "实用好物真实分享",
    coverSubline: "避坑实测 · 细节透明",
    layoutTip:
      "由于本次模型返回非标准 JSON，已自动保留完整文本并补充默认 3:4 安全构图参考。",
    chinesePrompt: `3:4竖版手机实拍照片，围绕“${shortTopic}”，干净自然光线，主体居中偏下占据画面50%以上，顶部留出干净留白区方便放大字标题，真实质感无杂乱促销贴纸。`,
    englishPrompt: `3:4 vertical smartphone lifestyle photography featuring the featured everyday product, soft natural lighting, main subject occupying over 50% in center-lower frame, clean negative space at top for bold headline, no clutter, --ar 3:4`,
    avoidTips: [
      "发布前建议手动核查正文里的具体功效与合规用词",
      "底部 1/6 留空避免被平台标题栏遮挡",
    ],
  };
}

function normalizeStructuredResult(
  parsed: Record<string, unknown> | null,
  rawContent: string,
  mode: PlatformMode,
  sellingPoints: string
): {
  usedPlainTextFallback: boolean;
  step1Breakdown: BenefitBreakdownItem[];
  variants: CopyVariant[];
  visualPrompt: VisualPromptSpec;
} {
  if (!parsed) {
    return {
      usedPlainTextFallback: true,
      step1Breakdown: [
        {
          rawFeature: sellingPoints.trim().slice(0, 36),
          userBenefit: "模型本次以纯文本形式回复，已通过 JSON 降级兜底直接呈现完整生成内容",
          hookAngle: "纯文本容错展示",
        },
      ],
      variants: [
        {
          id: "plain-fallback-1",
          styleName: "模型纯文本容错输出",
          styleTag: "JSON降级兜底",
          titles: [sellingPoints.trim().slice(0, 20) || "AI 生成内容（容错模式）"],
          body: rawContent.trim() || "模型返回内容为空，请重试。",
          hashtags: ["#AI内容生成"],
        },
      ],
      visualPrompt: buildFallbackVisualPrompt(mode, sellingPoints),
    };
  }

  const rawBreakdown = Array.isArray(parsed.step1Breakdown)
    ? parsed.step1Breakdown
    : [];
  const step1Breakdown: BenefitBreakdownItem[] = rawBreakdown
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .slice(0, 4)
    .map((item) => ({
      rawFeature: String(item.rawFeature ?? "核心卖点"),
      userBenefit: String(item.userBenefit ?? "对应场景利益点"),
      hookAngle: String(item.hookAngle ?? "场景切入"),
    }));

  if (step1Breakdown.length === 0) {
    step1Breakdown.push({
      rawFeature: sellingPoints.trim().slice(0, 36),
      userBenefit: "聚焦核心受众关注的使用体感与省心价值",
      hookAngle: "直击痛点",
    });
  }

function cleanVariantBodyAndHashtags(
  rawBody: string,
  rawHashtags: string[]
): { body: string; hashtags: string[] } {
  let body = rawBody.trim();
  const extractedTags: string[] = [];

  const trailingTagsRegex =
    /(?:^|\s|(?<=[。！？!?\n]))((?:#[^\s#，。,.;；!！?？、】【()（）]{1,24})(?:\s*#[^\s#，。,.;；!！?？、】【()（）]{1,24})*)\s*$/;

  while (true) {
    const match = body.match(trailingTagsRegex);
    if (!match || !match[1] || match.index === undefined) break;

    const found = (match[1].match(/#[^\s#，。,.;；!！?？、】【()（）]{1,24}/g) ?? [])
      .map((t) => t.trim())
      .filter((t) => t.length > 1);

    if (found.length === 0) break;

    extractedTags.unshift(...found);
    body = body.slice(0, match.index).trimEnd();
  }

  body = body.replace(/(?:\r?\n)+\s*(?:标签|话题)[：:]\s*$/, "").trim();

  const mergedTags = Array.from(
    new Set(
      [...rawHashtags, ...extractedTags]
        .map((t) => t.trim())
        .filter(Boolean)
    )
  ).slice(0, 6);

  return {
    body: body || rawBody.trim(),
    hashtags: mergedTags,
  };
}

  const rawVariants = Array.isArray(parsed.variants) ? parsed.variants : [];
  const variants: CopyVariant[] = rawVariants
    .filter((v): v is Record<string, unknown> => Boolean(v && typeof v === "object"))
    .slice(0, 3)
    .map((v, idx) => {
      const baseHashtags = Array.isArray(v.hashtags)
        ? v.hashtags.map((h) => String(h)).filter(Boolean).slice(0, 6)
        : [];
      const cleaned = cleanVariantBodyAndHashtags(
        String(v.body ?? ""),
        baseHashtags
      );
      return {
        id: String(v.id ?? `v-${idx + 1}`),
        styleName: String(v.styleName ?? `生成版本 ${idx + 1}`),
        styleTag: String(v.styleTag ?? "实时生成"),
        titles: Array.isArray(v.titles)
          ? v.titles.map((t) => String(t)).filter(Boolean).slice(0, 4)
          : ["建议主标题"],
        body: cleaned.body,
        hashtags: cleaned.hashtags,
      };
    })
    .filter((v) => v.body.trim().length > 0);

  if (variants.length === 0) {
    return {
      usedPlainTextFallback: true,
      step1Breakdown,
      variants: [
        {
          id: "plain-fallback-1",
          styleName: "模型纯文本容错输出",
          styleTag: "结构缺失兜底",
          titles: [sellingPoints.trim().slice(0, 20)],
          body: rawContent.trim(),
          hashtags: ["#AI内容生成"],
        },
      ],
      visualPrompt: buildFallbackVisualPrompt(mode, sellingPoints),
    };
  }

  const vpRaw =
    parsed.visualPrompt && typeof parsed.visualPrompt === "object"
      ? (parsed.visualPrompt as Record<string, unknown>)
      : null;
  const fallbackVp = buildFallbackVisualPrompt(mode, sellingPoints);

  const visualPrompt: VisualPromptSpec = vpRaw
    ? {
        styleLabel: String(vpRaw.styleLabel ?? fallbackVp.styleLabel),
        aspectRatio: String(vpRaw.aspectRatio ?? "3:4"),
        coverHeadline: String(vpRaw.coverHeadline ?? fallbackVp.coverHeadline),
        coverSubline: String(vpRaw.coverSubline ?? fallbackVp.coverSubline),
        layoutTip: String(vpRaw.layoutTip ?? fallbackVp.layoutTip),
        chinesePrompt: String(vpRaw.chinesePrompt ?? fallbackVp.chinesePrompt),
        englishPrompt: sanitizeEnglishPrompt(
          String(vpRaw.englishPrompt ?? fallbackVp.englishPrompt),
          mode
        ),
        avoidTips: Array.isArray(vpRaw.avoidTips)
          ? vpRaw.avoidTips.map((t) => String(t)).filter(Boolean).slice(0, 4)
          : fallbackVp.avoidTips,
      }
    : fallbackVp;

  return {
    usedPlainTextFallback: false,
    step1Breakdown,
    variants,
    visualPrompt,
  };
}

export async function POST(req: Request) {
  const startedAt = Date.now();

  let body: GenerateApiRequest;
  try {
    body = (await req.json()) as GenerateApiRequest;
  } catch {
    return NextResponse.json<GenerateApiErrorResponse>(
      { code: "VALIDATION", error: "请求体格式不正确。" },
      { status: 400 }
    );
  }

  const mode: PlatformMode =
    body.mode === "ecommerce" ? "ecommerce" : "xiaohongshu";
  const sellingPoints = String(body.sellingPoints ?? "").trim();
  const audience = String(body.audience ?? "").trim();
  const ragEnabled = Boolean(body.ragEnabled);
  const modelId: ModelOptionId =
    body.modelId === "glm-4.5-flash" ||
    body.modelId === "deepseek-v3" ||
    body.modelId === "qwen-2.5"
      ? body.modelId
      : "glm-4-flash";

  if (sellingPoints.length < 5) {
    return NextResponse.json<GenerateApiErrorResponse>(
      {
        code: "VALIDATION",
        error: "请补充至少 5 个字的核心卖点后再启动工作流。",
      },
      { status: 400 }
    );
  }
  if (sellingPoints.length > 500) {
    return NextResponse.json<GenerateApiErrorResponse>(
      {
        code: "VALIDATION",
        error: "核心卖点请控制在 500 字以内。",
      },
      { status: 400 }
    );
  }

  const provider = resolveProviderConfig(modelId, body.customApiKey);
  if ("code" in provider) {
    return NextResponse.json<GenerateApiErrorResponse>(provider, {
      status: 400,
    });
  }

  const matchedKnowledge = selectKnowledgeFormulas(
    mode,
    sellingPoints,
    ragEnabled,
    audience
  );
  const { systemPrompt, userPrompt } = buildMessages({
    mode,
    sellingPoints,
    audience,
    ragEnabled,
    matchedFormulas: matchedKnowledge,
  });

  const controller = new AbortController();
  const timeoutTimer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    let rawContent = "";
    let resolvedModelId = provider.candidateModels[0];
    let lastErrorText = "";
    let lastStatus = 502;

    for (const candidateModel of provider.candidateModels) {
      const requestPayload: Record<string, unknown> = {
        model: candidateModel,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: ragEnabled ? 0.6 : 0.8,
        max_tokens: 1800,
      };
      if (provider.supportsJsonMode) {
        requestPayload.response_format = { type: "json_object" };
      }
      if (provider.disableThinking) {
        requestPayload.enable_thinking = false;
      }
      if (provider.zhipuDisableThinking) {
        requestPayload.thinking = { type: "disabled" };
      }

      const response = await fetch(provider.endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${provider.apiKey}`,
        },
        body: JSON.stringify(requestPayload),
        signal: controller.signal,
      });

      if (response.ok) {
        const data = (await response.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        rawContent = data.choices?.[0]?.message?.content ?? "";
        resolvedModelId = candidateModel;
        break;
      }

      lastStatus = response.status;
      lastErrorText = await response.text().catch(() => "");

      // 401/403 鉴权失败直接终止，不尝试备选模型别名
      if (response.status === 401 || response.status === 403) {
        return NextResponse.json<GenerateApiErrorResponse>(
          {
            code: "UPSTREAM_ERROR",
            error: `[${provider.providerTag}] API Key 鉴权失败或已失效（HTTP ${response.status}），请检查对应平台控制台复制的完整密钥是否多余了空格，或核对账号绑定状态。`,
          },
          { status: 401 }
        );
      }

      const lowerErr = lastErrorText.toLowerCase();
      const looksLikeModelIssue =
        lowerErr.includes("model") ||
        lowerErr.includes("1211") ||
        lowerErr.includes("not found") ||
        lowerErr.includes("not exist") ||
        lowerErr.includes("unsupported") ||
        response.status === 404;

      if (!looksLikeModelIssue) {
        break;
      }
    }

    if (!rawContent) {
      const msg =
        lastStatus === 429
          ? `[${provider.providerTag}] 当前免费模型请求限流拥挤（HTTP 429），请等待几秒后点击重试。`
          : `[${provider.providerTag}] 大模型接口暂时返回异常（HTTP ${lastStatus}），请点击重试（不会用演示样例冒充结果）。`;
      return NextResponse.json<GenerateApiErrorResponse>(
        { code: "UPSTREAM_ERROR", error: msg },
        { status: 502 }
      );
    }

    const parsed = extractJsonObject(rawContent);
    const normalized = normalizeStructuredResult(
      parsed,
      rawContent,
      mode,
      sellingPoints
    );

    // Step 3 强制本地违禁词规则引擎扫描（任何模式不可关闭）
    const textToScan = collectTextForRiskScan(
      normalized.variants,
      normalized.visualPrompt
    );

    const riskAudit = scanRiskWords(textToScan);
    const elapsedSeconds = Number(
      ((Date.now() - startedAt) / 1000).toFixed(1)
    );

    const payload: GenerateResult = {
      isDemoSample: false,
      source: "live_api",
      usedPlainTextFallback: normalized.usedPlainTextFallback,
      resolvedModelId,
      mode,
      modelName: `${provider.displayLabel} · ${resolvedModelId}`,
      ragEnabled,
      elapsedSeconds,
      matchedKnowledge,
      step1Breakdown: normalized.step1Breakdown,
      variants: normalized.variants,
      visualPrompt: normalized.visualPrompt,
      riskAudit,
    };

    return NextResponse.json(payload, { status: 200 });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return NextResponse.json<GenerateApiErrorResponse>(
        {
          code: "TIMEOUT",
          error:
            "请求超过 45 秒未响应，当前免费模型可能拥挤，请点击重试（绝不用预设演示样例冒充生成结果）。",
        },
        { status: 504 }
      );
    }

    return NextResponse.json<GenerateApiErrorResponse>(
      {
        code: "UPSTREAM_ERROR",
        error: "连接大模型接口时发生网络异常，请检查本机网络后点击重试。",
      },
      { status: 502 }
    );
  } finally {
    clearTimeout(timeoutTimer);
  }
}
