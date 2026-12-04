"use client";

import { useEffect, useState } from "react";
import { Check, Copy, FileText, Hash, X } from "lucide-react";
import { copyTextToClipboard } from "@/lib/clipboard";
import { splitTextWithRiskHighlight } from "@/lib/riskScanner";
import type { CopyVariant, PlatformMode } from "@/types/workflow";

interface CopyVariantsCardProps {
  variants: CopyVariant[];
  mode: PlatformMode;
}

function HighlightedText({
  text,
  onSelectRisk,
}: {
  text: string;
  onSelectRisk: (word: string, tip: string) => void;
}) {
  const segments = splitTextWithRiskHighlight(text);
  return (
    <>
      {segments.map((seg, idx) =>
        seg.isRisk ? (
          <button
            key={idx}
            type="button"
            title={seg.tip}
            onClick={() =>
              onSelectRisk(
                seg.text,
                seg.tip || "建议按合规报告替换为更稳妥的客观表达"
              )
            }
            className="mx-0.5 inline cursor-pointer rounded bg-red-100 px-1 py-0.5 font-semibold text-red-700 underline decoration-red-400 decoration-wavy underline-offset-2 active:bg-red-200"
          >
            {seg.text}
          </button>
        ) : (
          <span key={idx}>{seg.text}</span>
        )
      )}
    </>
  );
}

export function CopyVariantsCard({ variants, mode }: CopyVariantsCardProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [activeTip, setActiveTip] = useState<{
    word: string;
    tip: string;
  } | null>(null);

  useEffect(() => {
    setSelectedIndex(0);
    setActiveTip(null);
    setCopyFailed(false);
  }, [variants]);

  const active = variants[selectedIndex] ?? variants[0];
  if (!active) return null;

  const fullCopyText = [
    `【可选标题】\n${active.titles.map((t, i) => `${i + 1}. ${t}`).join("\n")}`,
    `【正文内容】\n${active.body}`,
    `【标签/备注】\n${active.hashtags.join(" ")}`,
  ].join("\n\n");

  const handleSelectRisk = (word: string, tip: string) => {
    setActiveTip((prev) => (prev?.word === word ? null : { word, tip }));
  };

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(fullCopyText);
    if (ok) {
      setCopyFailed(false);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } else {
      setCopied(false);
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
            <FileText className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-zinc-900">
              Step 2 · 双风格成稿输出（点击或悬停红字看替换建议）
            </h3>
            <p className="text-xs text-zinc-500">
              同一次请求生成 2 套差异化切入角度，支持一键复制
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
            copied
              ? "bg-emerald-600 text-white"
              : "bg-zinc-900 text-white hover:bg-zinc-800"
          }`}
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5" />
              <span>已复制整篇文案</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>一键复制文案</span>
            </>
          )}
        </button>
      </div>

      {copyFailed && (
        <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          当前浏览器限制自动复制，请长按正文手动全选复制。
        </div>
      )}

      {/* 风格切换标签页 */}
      <div className="mb-3 flex flex-wrap gap-2">
        {variants.map((v, idx) => {
          const isSelected = idx === selectedIndex;
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                isSelected
                  ? mode === "xiaohongshu"
                    ? "border-coral-500 bg-coral-50/70 text-coral-600"
                    : "border-cobalt-600 bg-cobalt-50/70 text-cobalt-700"
                  : "border-zinc-200 bg-zinc-50/60 text-zinc-600 hover:bg-zinc-100"
              }`}
            >
              <span className="font-semibold">{v.styleName}</span>
              <span className="rounded-md bg-white/90 px-1.5 py-0.5 text-[10px] text-zinc-500 ring-1 ring-zinc-200/70">
                {v.styleTag}
              </span>
            </button>
          );
        })}
      </div>

      {/* 手机触屏点击红字后展开的替换建议提示条 */}
      {activeTip && (
        <div className="mb-3 flex items-start justify-between gap-2 rounded-xl border border-red-200 bg-red-50/90 px-3 py-2 text-xs text-red-900">
          <div className="leading-relaxed">
            <span className="font-bold">高危词「{activeTip.word}」替换建议：</span>
            <span>{activeTip.tip}</span>
          </div>
          <button
            type="button"
            onClick={() => setActiveTip(null)}
            aria-label="关闭替换建议"
            className="shrink-0 rounded p-0.5 text-red-500 hover:bg-red-100 hover:text-red-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 标题候选题区 */}
      <div className="mb-3 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3">
        <p className="mb-1.5 text-xs font-semibold text-zinc-700">
          备选钩子标题（建议选 1 条放到封面或首屏）：
        </p>
        <ul className="space-y-1.5 text-xs text-zinc-800">
          {active.titles.map((title, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-[10px] font-bold text-zinc-700">
                {idx + 1}
              </span>
              <span className="font-medium leading-relaxed">
                <HighlightedText text={title} onSelectRisk={handleSelectRisk} />
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* 正文展示区 */}
      <div className="rounded-xl border border-zinc-200/80 bg-white p-3.5">
        <p className="mb-2 text-xs font-semibold text-zinc-500">正文内容</p>
        <div className="whitespace-pre-line text-sm leading-7 text-zinc-800">
          <HighlightedText text={active.body} onSelectRisk={handleSelectRisk} />
        </div>

        {active.hashtags.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-zinc-100 pt-3">
            <Hash className="h-3.5 w-3.5 text-zinc-400" />
            {active.hashtags.map((tag, i) => (
              <span
                key={i}
                className="rounded-lg bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600"
              >
                <HighlightedText text={tag} onSelectRisk={handleSelectRisk} />
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
