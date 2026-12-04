"use client";

import { useState } from "react";
import { Check, Copy, Image as ImageIcon, Sparkles } from "lucide-react";
import { copyTextToClipboard } from "@/lib/clipboard";
import type { PlatformMode, VisualPromptSpec } from "@/types/workflow";

interface VisualPromptCardProps {
  visual: VisualPromptSpec;
  mode: PlatformMode;
}

export function VisualPromptCard({ visual, mode }: VisualPromptCardProps) {
  const [copiedLang, setCopiedLang] = useState<"zh" | "en" | null>(null);
  const [copyFailed, setCopyFailed] = useState(false);

  const handleCopy = async (text: string, lang: "zh" | "en") => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopyFailed(false);
      setCopiedLang(lang);
      setTimeout(() => setCopiedLang(null), 2000);
    } else {
      setCopiedLang(null);
      setCopyFailed(true);
      setTimeout(() => setCopyFailed(false), 3500);
    }
  };

  return (
    <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-studio">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div
            className={`flex h-7 w-7 items-center justify-center rounded-lg ${
              mode === "xiaohongshu"
                ? "bg-coral-50 text-coral-600"
                : "bg-cobalt-50 text-cobalt-600"
            }`}
          >
            <ImageIcon className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-zinc-900">
              AI 封面配图生图词 & 手机小屏版式预览
            </h3>
            <p className="text-xs text-zinc-500">
              {visual.styleLabel} · 比例 {visual.aspectRatio}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-medium text-zinc-600">
          <Sparkles className="h-3 w-3" />
          适配即梦 / 豆包 / Midjourney
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* 左侧：108px 手机信息流 3:4 版式安全构图预览 */}
        <div className="lg:col-span-4">
          <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 p-3">
            <p className="mb-2 text-center text-[11px] font-semibold text-zinc-500">
              3:4 手机信息流安全构图示意
            </p>
            <div className="mx-auto flex aspect-[3/4] w-40 flex-col justify-between rounded-xl border border-zinc-300 bg-gradient-to-b from-amber-50/60 via-white to-zinc-100 p-2 shadow-sm">
              {/* ① 标题安全区 */}
              <div
                className={`rounded-lg border px-2 py-1.5 text-center ${
                  mode === "xiaohongshu"
                    ? "border-coral-500/30 bg-coral-50/80"
                    : "border-cobalt-600/30 bg-cobalt-50/80"
                }`}
              >
                <p className="text-[11px] font-extrabold leading-tight text-zinc-900">
                  {visual.coverHeadline}
                </p>
                <p className="mt-0.5 text-[9px] text-zinc-600">
                  {visual.coverSubline}
                </p>
              </div>

              {/* ② 产品主体区 (≥50%) */}
              <div className="my-1.5 flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-zinc-300 bg-white/80 px-2 text-center">
                <span className="text-[10px] font-semibold text-zinc-700">
                  主体占画面 ≥ 50%
                </span>
                <span className="mt-0.5 text-[9px] text-zinc-400">
                  {mode === "xiaohongshu"
                    ? "自然光实拍 · 留白净空"
                    : "108px 缩略图一眼看清"}
                </span>
              </div>

              {/* ③ 底部 1/6 遮挡避坑区 */}
              <div className="rounded bg-rose-100/70 px-1.5 py-1 text-center text-[8px] font-medium text-rose-700">
                底部 1/6 易被标题遮挡，勿放重点
              </div>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-zinc-500">
              {visual.layoutTip}
            </p>
          </div>
        </div>

        {/* 右侧：可直接复制的中文/英文提示词 */}
        <div className="flex flex-col gap-3 lg:col-span-8">
          {copyFailed && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              当前浏览器限制自动复制，请长按下方提示词手动复制。
            </div>
          )}

          <div className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-zinc-800">
                中文生图提示词（直接粘入即梦 AI / 豆包生图）
              </span>
              <button
                type="button"
                onClick={() => handleCopy(visual.chinesePrompt, "zh")}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100"
              >
                {copiedLang === "zh" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="text-emerald-700">已复制</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>一键复制中文词</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-xs leading-relaxed text-zinc-700">
              {visual.chinesePrompt}
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-zinc-800">
                英文生图提示词（适配 Midjourney / Flux）
              </span>
              <button
                type="button"
                onClick={() => handleCopy(visual.englishPrompt, "en")}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100"
              >
                {copiedLang === "en" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="text-emerald-700">已复制</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>一键复制英文词</span>
                  </>
                )}
              </button>
            </div>
            <p className="font-mono text-[11px] leading-relaxed text-zinc-600">
              {visual.englishPrompt}
            </p>
          </div>

          <div className="rounded-xl border border-amber-200/70 bg-amber-50/60 p-2.5">
            <p className="text-[11px] font-semibold text-amber-900">
              数字化设计视觉避坑提醒：
            </p>
            <ul className="mt-1 list-inside list-disc space-y-0.5 text-[11px] text-amber-800">
              {visual.avoidTips.map((tip, i) => (
                <li key={i}>{tip}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
