"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowUp,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Eye,
  Info,
  KeyRound,
  Layers,
  MessageSquareHeart,
  RefreshCw,
  Shield,
  ShoppingBag,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { CopyVariantsCard } from "@/components/CopyVariantsCard";
import { FeedbackModal } from "@/components/FeedbackModal";
import { KnowledgeBaseModal } from "@/components/KnowledgeBaseModal";
import { RiskAuditBanner } from "@/components/RiskAuditBanner";
import { VisualPromptCard } from "@/components/VisualPromptCard";
import { WorkflowStepper } from "@/components/WorkflowStepper";
import { DEMO_SAMPLE_RESULT, PRESET_EXAMPLES } from "@/data/mockSimulation";
import { sanitizeGenerateResult } from "@/lib/riskScanner";
import type {
  GenerateApiErrorResponse,
  GenerateResult,
  ModelOptionId,
  PlatformMode,
} from "@/types/workflow";

const AUDIENCE_CHIPS = [
  "预算有限的大学生 / 军训党",
  "早八通勤族 / 上班族",
  "小红书新手博主",
  "淘宝 / 跨境电商买家",
];

export default function HomePage() {
  const [mode, setMode] = useState<PlatformMode>("xiaohongshu");
  const [sellingPoints, setSellingPoints] = useState(
    PRESET_EXAMPLES[0].sellingPoints
  );
  const [audience, setAudience] = useState(PRESET_EXAMPLES[0].audience);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [ragEnabled, setRagEnabled] = useState(true);
  const [modelId, setModelId] = useState<ModelOptionId>("glm-4-flash");
  const [customApiKey, setCustomApiKey] = useState("");

  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [liveSeconds, setLiveSeconds] = useState(0);
  const [activeStep, setActiveStep] = useState(0); // 0 idle, 1..3 running, 4 done
  const [result, setResult] = useState<GenerateResult | null>(null);
  const [preReplaceResult, setPreReplaceResult] =
    useState<GenerateResult | null>(null);
  const [lastReplacedCount, setLastReplacedCount] = useState(0);
  const [resultRunId, setResultRunId] = useState(0);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [kbModalOpen, setKbModalOpen] = useState(false);
  const [isPresetAudience, setIsPresetAudience] = useState(true);
  const [presetTopicAnchor, setPresetTopicAnchor] = useState(
    PRESET_EXAMPLES[0].sellingPoints.slice(0, 6)
  );
  const [audienceAutoCleared, setAudienceAutoCleared] = useState(false);

  const timersRef = useRef<number[]>([]);
  const tickerRef = useRef<number | null>(null);
  const outputSectionRef = useRef<HTMLElement | null>(null);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (tickerRef.current !== null) {
      window.clearInterval(tickerRef.current);
      tickerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const scrollToTopConfig = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const scrollToOutputOnMobile = () => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      window.requestAnimationFrame(() => {
        outputSectionRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    }
  };

  const handleSelectPreset = (presetId: string) => {
    const found = PRESET_EXAMPLES.find((p) => p.id === presetId);
    if (!found) return;
    setMode(found.mode);
    setSellingPoints(found.sellingPoints);
    setAudience(found.audience);
    setIsPresetAudience(true);
    setPresetTopicAnchor(found.sellingPoints.slice(0, 6));
    setAudienceAutoCleared(false);
    setValidationError(null);
    setApiError(null);
  };

  const handleViewDemoSample = () => {
    clearTimers();
    setIsRunning(false);
    setValidationError(null);
    setApiError(null);
    setPreReplaceResult(null);
    setLastReplacedCount(0);
    setMode("xiaohongshu");
    setSellingPoints(PRESET_EXAMPLES[0].sellingPoints);
    setAudience(PRESET_EXAMPLES[0].audience);
    setIsPresetAudience(true);
    setPresetTopicAnchor(PRESET_EXAMPLES[0].sellingPoints.slice(0, 6));
    setAudienceAutoCleared(false);
    setRagEnabled(true);
    setActiveStep(4);
    setResultRunId((id) => id + 1);
    setResult(DEMO_SAMPLE_RESULT);
    scrollToOutputOnMobile();
  };

  const handleAutoReplaceAll = () => {
    if (!result) return;
    const { nextResult, replacedCount } = sanitizeGenerateResult(result);
    if (replacedCount === 0) return;
    setPreReplaceResult(result);
    setLastReplacedCount(replacedCount);
    setResult(nextResult);
  };

  const handleUndoReplace = () => {
    if (!preReplaceResult) return;
    setResult(preReplaceResult);
    setPreReplaceResult(null);
    setLastReplacedCount(0);
  };

  const handleRunWorkflow = async () => {
    const trimmed = sellingPoints.trim();
    if (trimmed.length < 5) {
      setValidationError(
        "请补充至少 5 个字的产品或主题核心卖点（也可以直接点击上方「一键填入示例」）。"
      );
      return;
    }
    if (trimmed.length > 500) {
      setValidationError("输入内容请控制在 500 字以内，避免占用过多上下文窗口。");
      return;
    }

    clearTimers();
    setValidationError(null);
    setApiError(null);
    setPreReplaceResult(null);
    setLastReplacedCount(0);
    setIsRunning(true);
    setLiveSeconds(0);
    setActiveStep(1);
    setResult(null);
    scrollToOutputOnMobile();

    const startedMs = Date.now();
    tickerRef.current = window.setInterval(() => {
      setLiveSeconds((Date.now() - startedMs) / 1000);
    }, 100);

    const t1 = window.setTimeout(() => setActiveStep(2), 1500);
    const t2 = window.setTimeout(() => setActiveStep(3), 9000);
    timersRef.current = [t1, t2];

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          sellingPoints: trimmed,
          audience,
          ragEnabled,
          modelId,
          customApiKey: customApiKey.trim() || undefined,
        }),
      });

      clearTimers();

      if (!response.ok) {
        const errPayload = (await response.json().catch(() => null)) as
          | GenerateApiErrorResponse
          | null;
        setActiveStep(0);
        setApiError(
          errPayload?.error ||
            `服务返回异常（HTTP ${response.status}），请点击重试（不会用演示样例冒充真实结果）。`
        );
        return;
      }

      const data = (await response.json()) as GenerateResult;
      setResultRunId((id) => id + 1);
      setResult(data);
      setActiveStep(4);
    } catch {
      clearTimers();
      setActiveStep(0);
      setApiError("请求未能送达服务端，请检查本地服务是否正在运行后点击重试。");
    } finally {
      setIsRunning(false);
    }
  };

  const isXhs = mode === "xiaohongshu";

  return (
    <div className="min-h-screen bg-porcelain pb-12">
      {/* 顶部导航栏 */}
      <header className="border-b border-zinc-200/80 bg-white/90 backdrop-blur-md lg:sticky lg:top-0 lg:z-30">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 sm:px-6 sm:py-3">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-sm ${
                isXhs ? "bg-coral-500" : "bg-cobalt-600"
              }`}
            >
              <Wand2 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="whitespace-nowrap text-base font-extrabold tracking-tight text-zinc-900">
                  爆款工坊 AI
                </h1>
                <span className="shrink-0 whitespace-nowrap rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                  <span className="sm:hidden">V1.0.8</span>
                  <span className="hidden sm:inline">
                    Idea2Post Agent · V1.0.8 公测双模型版
                  </span>
                </span>
              </div>
              <p className="mt-0.5 text-[11px] leading-snug text-zinc-500 sm:text-xs">
                面向新手博主与中小电商卖家的知识库驱动型图文 & 配图词工作台
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleViewDemoSample}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100"
            >
              <Eye className="h-3.5 w-3.5 text-zinc-500" />
              <span>查看防晒霜演示样例</span>
            </button>
            <button
              type="button"
              onClick={() => setFeedbackOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-coral-500/30 bg-coral-50 px-3 py-1.5 text-xs font-semibold text-coral-600 transition hover:bg-coral-100"
            >
              <MessageSquareHeart className="h-3.5 w-3.5" />
              <span>内测反馈问卷</span>
            </button>
          </div>
        </div>
      </header>

      {/* 主体两栏工作台 */}
      <main className="mx-auto mt-6 grid max-w-7xl grid-cols-1 gap-6 px-4 sm:px-6 lg:grid-cols-12">
        {/* 左侧：需求配置区 */}
        <section className="lg:col-span-5">
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-studio lg:sticky lg:top-20">
            {/* 1. 双模式切换 */}
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-zinc-500">
                1. 选择创作场景模式
              </label>
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-zinc-100 p-1">
                <button
                  type="button"
                  onClick={() => setMode("xiaohongshu")}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                    isXhs
                      ? "bg-white text-coral-600 shadow-sm"
                      : "text-zinc-600 hover:text-zinc-900"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>小红书爆款图文</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode("ecommerce")}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                    !isXhs
                      ? "bg-white text-cobalt-600 shadow-sm"
                      : "text-zinc-600 hover:text-zinc-900"
                  }`}
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>电商高转化卖点</span>
                </button>
              </div>
              <p className="mt-1.5 text-[11px] text-zinc-500">
                {isXhs
                  ? "小红书模式：去广告味生活实拍配图词 + 口语化钩子 + 导流限流词扫描"
                  : "电商模式：FABE参数转买家利益点 + 108px小屏主体构图 + 广告法极限词拦截"}
              </p>
            </div>

            {/* 2. 一键填入示例 */}
            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  2. 核心卖点与主题（一键示例降门槛）
                </label>
                <span className="text-[11px] text-zinc-400">
                  {sellingPoints.trim().length} / 500 字
                </span>
              </div>
              <div className="mb-2 flex flex-wrap gap-1.5">
                {PRESET_EXAMPLES.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => handleSelectPreset(ex.id)}
                    className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-medium text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-100"
                  >
                    + {ex.label}
                  </button>
                ))}
              </div>
              <textarea
                rows={4}
                value={sellingPoints}
                onChange={(e) => {
                  const nextVal = e.target.value;
                  setSellingPoints(nextVal);
                  if (validationError) setValidationError(null);
                  if (
                    isPresetAudience &&
                    audience.trim().length > 0 &&
                    (nextVal.trim().length === 0 ||
                      (presetTopicAnchor.length > 0 &&
                        !nextVal.includes(presetTopicAnchor)))
                  ) {
                    setAudience("");
                    setIsPresetAudience(false);
                    setAudienceAutoCleared(true);
                  }
                }}
                placeholder="输入商品参数、价格、或你想分享的笔记主题（不少于 5 个字）..."
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 p-3 text-sm leading-relaxed text-zinc-900 outline-none transition focus:border-zinc-400 focus:bg-white"
              />
              {!validationError &&
                sellingPoints.trim().length >= 5 &&
                sellingPoints.trim().length < 18 && (
                  <p className="mt-1.5 text-[11px] leading-relaxed text-amber-700">
                    提示：当前卖点较简短（{sellingPoints.trim().length}{" "}
                    字），开启 RAG 时 AI 对未提供的参数会留 [占位符]
                    而非瞎编；补充核心参数或使用场景效果更佳。
                  </p>
                )}
              {validationError && (
                <div className="mt-2 flex items-start gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{validationError}</span>
                </div>
              )}
            </div>

            {/* 3. 目标受众 */}
            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-500">
                3. 目标受众人群
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={audience}
                  onChange={(e) => {
                    setAudience(e.target.value);
                    setIsPresetAudience(false);
                    setAudienceAutoCleared(false);
                  }}
                  placeholder="留空则由 AI 按卖点自动推断受众（也可手填或点下方标签）"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 py-2 pl-3 pr-8 text-xs text-zinc-900 outline-none transition focus:border-zinc-400 focus:bg-white"
                />
                {audience.length > 0 && (
                  <button
                    type="button"
                    aria-label="清空目标受众"
                    onClick={() => {
                      setAudience("");
                      setIsPresetAudience(false);
                      setAudienceAutoCleared(false);
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-zinc-400 transition hover:bg-zinc-200 hover:text-zinc-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              {audienceAutoCleared && audience.trim().length === 0 && (
                <p className="mt-1 text-[11px] text-amber-700">
                  已检测到更换新主题，已自动清空旧示例受众（留空将由 AI
                  自动推断，也可点下方标签自选）。
                </p>
              )}
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {AUDIENCE_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => {
                      setAudience(chip);
                      setIsPresetAudience(false);
                      setAudienceAutoCleared(false);
                    }}
                    className="rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] text-zinc-600 hover:bg-zinc-200"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>

            {/* 4. P1 高级评测对比设置（默认折叠，符合 PRD V1.0 评审修订） */}
            <div className="mt-4 rounded-xl border border-zinc-200/90 bg-zinc-50/70">
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-semibold text-zinc-700"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-zinc-500" />
                  高级评测对比设置（P1 · RAG开关与模型对比）
                </span>
                {showAdvanced ? (
                  <ChevronUp className="h-4 w-4 text-zinc-400" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-zinc-400" />
                )}
              </button>

              {showAdvanced && (
                <div className="space-y-3 border-t border-zinc-200/80 px-3.5 py-3 text-xs">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-zinc-800">
                        开启外挂知识库增强（RAG）
                      </p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-500">
                        关闭后将跳过 15 条爆款公式与约束词库，直出“纯裸模型”结果用于对照实验。
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={ragEnabled}
                      onClick={() => setRagEnabled((v) => !v)}
                      className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition ${
                        ragEnabled ? "bg-emerald-600" : "bg-zinc-300"
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition ${
                          ragEnabled ? "translate-x-4" : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-[11px] text-zinc-600 ring-1 ring-zinc-200/70">
                    <Shield className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>
                      安全底线：任何模式下 Step 3 违禁词扫描均<strong>强制开启</strong>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setKbModalOpen(true)}
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 transition hover:text-emerald-800 hover:underline"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>浏览内置 15 条公式 + 30 条违禁词库 →</span>
                  </button>

                  <div>
                    <label className="mb-1 block font-semibold text-zinc-700">
                      底层对比模型路由（已接入真实 API）
                    </label>
                    <select
                      value={modelId}
                      onChange={(e) =>
                        setModelId(e.target.value as ModelOptionId)
                      }
                      className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-800 outline-none"
                    >
                      <option value="glm-4-flash">
                        智谱 GLM-4-Flash（0元默认主线 · 公网直连）
                      </option>
                      <option value="glm-4.5-flash">
                        智谱新一代 GLM-4.5-Flash（0元强对比组 · 公网直连）
                      </option>
                      <option value="deepseek-v3">
                        DeepSeek-V4-Pro（魔搭评测组 · 需国内本地/自定义Key）
                      </option>
                      <option value="qwen-2.5">
                        Qwen3.5-122B（魔搭评测组 · 需国内本地/自定义Key）
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 flex items-center gap-1.5 font-semibold text-zinc-700">
                      <KeyRound className="h-3.5 w-3.5 text-zinc-500" />
                      <span>临时填入自定义 API Key（可选）</span>
                    </label>
                    <input
                      type="password"
                      value={customApiKey}
                      onChange={(e) => setCustomApiKey(e.target.value)}
                      placeholder="留空则默认读取 .env.local / 平台环境变量"
                      className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-800 outline-none focus:border-zinc-400"
                    />
                    <p className="mt-1 text-[10px] text-zinc-400">
                      安全提示：仅随本次请求发送至服务端转发，绝不保存在仓库或浏览器本地。
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* 5. 主启动按钮 */}
            <button
              type="button"
              disabled={isRunning}
              onClick={handleRunWorkflow}
              className={`mt-5 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white shadow-sm transition disabled:cursor-not-allowed disabled:opacity-60 ${
                isXhs
                  ? "bg-coral-500 hover:bg-coral-600"
                  : "bg-cobalt-600 hover:bg-cobalt-700"
              }`}
            >
              <Wand2 className="h-4 w-4" />
              <span>
                {isRunning ? "真实大模型思考生成中..." : "启动三步 AI 工作流"}
              </span>
            </button>

            <p className="mt-2.5 text-center text-[11px] text-zinc-400">
              {modelId === "glm-4-flash"
                ? "当前路由：智谱免费 GLM-4-Flash-250414（15条公式RAG · 30项违禁词扫描与一键替换 · 45s超时保护）"
                : modelId === "glm-4.5-flash"
                  ? "当前路由：智谱新一代 GLM-4.5-Flash（0元公网直连强对比组 · 15条公式RAG · 30项违禁词扫描）"
                  : modelId === "deepseek-v3"
                    ? "当前路由：DeepSeek-V4-Pro（魔搭国内/自定义Key评测组 · 15条公式RAG · 30项违禁词扫描）"
                    : "当前路由：Qwen3.5-122B（魔搭国内/自定义Key评测组 · 15条公式RAG · 30项违禁词扫描）"}
            </p>
          </div>
        </section>

        {/* 右侧：Agent 工作流过程与输出区 */}
        <section ref={outputSectionRef} className="space-y-4 lg:col-span-7">
          <WorkflowStepper
            activeStep={activeStep}
            isRunning={isRunning}
            liveSeconds={liveSeconds}
            elapsedSeconds={result ? result.elapsedSeconds : null}
            ragEnabled={result ? result.ragEnabled : ragEnabled}
          />

          {/* 接口报错或超时容错提示（严格不拿演示样例冒充结果） */}
          {apiError && !isRunning && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50/90 p-5 shadow-studio">
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <div className="flex-1">
                  <h3 className="text-sm font-bold text-amber-950">
                    本次模型调用未完成（严格区分失败态与演示样例）
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-amber-900">
                    {apiError}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleRunWorkflow}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>立即重试</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAdvanced(true);
                        scrollToTopConfig();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100/50"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      <span>去高级设置填入 Key</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleViewDemoSample}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>先看预设防晒霜样例</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 未生成前的引导态 */}
          {!result && !isRunning && !apiError && (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white/70 p-8 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-600">
                <BookOpen className="h-6 w-6" />
              </div>
              <h2 className="mt-3 text-base font-bold text-zinc-900">
                准备就绪：点击左侧「启动三步 AI 工作流」调用真实大模型
              </h2>
              <p className="mx-auto mt-1.5 max-w-lg text-xs leading-relaxed text-zinc-500">
                你可以直接填入任意产品或主题体验实时生成；也可以展开【高级评测对比设置】关掉
                RAG 知识库开关对比“纯裸模型”实测差异！
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={handleRunWorkflow}
                  className="rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
                >
                  立即运行当前配置
                </button>
                <button
                  type="button"
                  onClick={handleViewDemoSample}
                  className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                >
                  直接查看防晒霜样例
                </button>
              </div>
            </div>
          )}

          {/* 生成结果展示 */}
          {result && (
            <div className="space-y-4">
              {/* 窄屏快捷返回顶部按钮（解决手机/窄窗口来回滚动痛点） */}
              <div className="flex justify-end lg:hidden">
                <button
                  type="button"
                  onClick={scrollToTopConfig}
                  className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-semibold text-zinc-700 shadow-sm hover:bg-zinc-50"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                  <span>返回顶部改配置 / 切开关</span>
                </button>
              </div>

              {/* JSON 降级纯文本容错提醒 */}
              {result.usedPlainTextFallback && (
                <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
                  <Info className="h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    提示：本次大模型输出未严格遵循 JSON 格式，已触发后端容错降级为纯文本完整展示（Step 3 违禁词扫描仍照常生效）。
                  </span>
                </div>
              )}

              {/* 独立演示样例区分提醒（严格落地 PRD V1.0 修订第1条） */}
              {result.isDemoSample && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/80 px-4 py-2.5 text-xs text-blue-900">
                  <span className="inline-flex items-center gap-2 font-medium">
                    <Info className="h-4 w-4 shrink-0 text-blue-600" />
                    当前展示为顶栏独立的【预设防晒霜演示样例】，与实时 API 生成结果严格区分，不占用调用额度。
                  </span>
                  <button
                    type="button"
                    onClick={handleRunWorkflow}
                    className="shrink-0 rounded-lg bg-blue-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-700"
                  >
                    改为实跑工作流
                  </button>
                </div>
              )}

              {/* Step 1 卖点拆解 + Step 2 RAG 检索状态 */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-studio">
                  <div className="mb-2.5 flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-700">
                      Step 1 · 卖点→买家利益拆解
                    </h3>
                    <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-500">
                      {result.modelName}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {result.step1Breakdown.map((item, i) => (
                      <div
                        key={i}
                        className="rounded-xl border border-zinc-100 bg-zinc-50/80 p-2.5 text-xs"
                      >
                        <p className="font-semibold text-zinc-800">
                          {item.rawFeature}
                        </p>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-600">
                          → {item.userBenefit}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-studio">
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-700">
                      Step 2 · 知识库（RAG）召回记录
                    </h3>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                          result.ragEnabled
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {result.ragEnabled
                          ? `从 15 条召回 ${result.matchedKnowledge.length} 条`
                          : "已关闭 RAG"}
                      </span>
                      <button
                        type="button"
                        onClick={() => setKbModalOpen(true)}
                        className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[10px] font-semibold text-zinc-700 transition hover:bg-zinc-100"
                      >
                        查看 15+30 知识库
                      </button>
                    </div>
                  </div>

                  {result.ragEnabled ? (
                    <div className="space-y-2">
                      {result.matchedKnowledge.map((k) => (
                        <div
                          key={k.id}
                          className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-2.5 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="font-semibold text-emerald-900">
                              [{k.id}] {k.name}
                            </span>
                            <span className="text-[10px] text-emerald-700">
                              {k.tags.join(" · ")}
                            </span>
                          </div>
                          {k.matchReason && (
                            <p className="mt-1 inline-block rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 ring-1 ring-emerald-200/70">
                              {k.matchReason}
                            </p>
                          )}
                          <p className="mt-1 text-[11px] text-zinc-600">
                            结构：{k.structure}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs leading-relaxed text-amber-900">
                      <p className="font-bold">当前处于纯裸模型对照状态</p>
                      <p className="mt-1 text-[11px] text-amber-800">
                        本次生成未注入爆款结构公式与合规提示约束，用于直接测验裸模型的原生输出表现——你可以向下查看 Step 3 扫描报告是否检出风险词！
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Step 3 强制合规扫描报告（放在文案上方醒目预警或确认） */}
              <RiskAuditBanner
                audit={result.riskAudit}
                onAutoReplaceAll={handleAutoReplaceAll}
                canUndoReplace={preReplaceResult !== null}
                onUndoReplace={handleUndoReplace}
                lastReplacedCount={lastReplacedCount}
              />

              {/* Step 2 双版本文案卡片 */}
              <CopyVariantsCard
                key={resultRunId}
                variants={result.variants}
                mode={result.mode}
              />

              {/* Step 3 AI 封面生图词与 108px 小屏构图预览 */}
              <VisualPromptCard
                visual={result.visualPrompt}
                mode={result.mode}
              />

              <div className="flex justify-center pt-1 lg:hidden">
                <button
                  type="button"
                  onClick={scrollToTopConfig}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 shadow-sm hover:bg-zinc-50"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                  <span>返回顶部重新配置或切 RAG 开关</span>
                </button>
              </div>
            </div>
          )}
        </section>
      </main>

      <FeedbackModal
        isOpen={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
      />
      <KnowledgeBaseModal
        isOpen={kbModalOpen}
        onClose={() => setKbModalOpen(false)}
      />
    </div>
  );
}
