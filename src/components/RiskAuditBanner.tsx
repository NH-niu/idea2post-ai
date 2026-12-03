"use client";

import { AlertTriangle, RotateCcw, ShieldCheck, Wand2 } from "lucide-react";
import type { RiskAuditReport } from "@/types/workflow";

interface RiskAuditBannerProps {
  audit: RiskAuditReport;
  onAutoReplaceAll?: () => void;
  canUndoReplace?: boolean;
  onUndoReplace?: () => void;
  lastReplacedCount?: number;
}

export function RiskAuditBanner({
  audit,
  onAutoReplaceAll,
  canUndoReplace = false,
  onUndoReplace,
  lastReplacedCount = 0,
}: RiskAuditBannerProps) {
  const hasHits = audit.totalHitCount > 0;

  return (
    <div
      className={`rounded-2xl border p-4 shadow-studio ${
        hasHits
          ? "border-red-200 bg-red-50/60"
          : "border-emerald-200 bg-emerald-50/40"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          {hasHits ? (
            <AlertTriangle className="h-5 w-5 shrink-0 text-red-600" />
          ) : (
            <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" />
          )}
          <div>
            <h3
              className={`text-sm font-bold ${
                hasHits ? "text-red-900" : "text-emerald-900"
              }`}
            >
              Step 3 · 强制合规与违禁词扫描报告（P0 不可关闭）
            </h3>
            <p
              className={`text-xs ${
                hasHits ? "text-red-700" : "text-emerald-700"
              }`}
            >
              {audit.disclaimer}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-zinc-500">
            已扫描 {audit.scannedCharCount} 字
          </span>
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              hasHits
                ? "bg-red-600 text-white"
                : "bg-emerald-600 text-white"
            }`}
          >
            合规参考分：{audit.complianceScore}
          </span>

          {hasHits && onAutoReplaceAll && (
            <button
              type="button"
              onClick={onAutoReplaceAll}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-800"
            >
              <Wand2 className="h-3.5 w-3.5" />
              <span>一键合规替换（共 {audit.totalHitCount} 处）</span>
            </button>
          )}

          {!hasHits && lastReplacedCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
              已自动替换 {lastReplacedCount} 处高危词
            </span>
          )}

          {!hasHits && canUndoReplace && onUndoReplace && (
            <button
              type="button"
              onClick={onUndoReplace}
              className="inline-flex items-center gap-1 rounded-xl border border-zinc-300 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>撤回替换</span>
            </button>
          )}
        </div>
      </div>

      {hasHits && (
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {audit.hits.map((hit) => (
            <div
              key={hit.ruleId}
              className="rounded-xl border border-red-200/80 bg-white p-3 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="inline-flex flex-wrap items-center gap-1.5 font-bold text-red-700">
                  <span className="shrink-0 rounded bg-red-100 px-1.5 py-0.5 text-[11px]">
                    {hit.category}
                  </span>
                  <span>命中：{hit.matchedText}</span>
                </span>
                <span className="shrink-0 whitespace-nowrap pt-0.5 text-[11px] text-zinc-400">
                  出现 {hit.count} 次
                </span>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-600">
                <strong className="text-zinc-800">风险：</strong>
                {hit.riskReason}
              </p>
              <p className="mt-1 rounded-lg bg-emerald-50 px-2 py-1 text-[11px] text-emerald-800">
                <strong>安全替换建议：</strong>
                {hit.safeReplacement}
              </p>
              {hit.autoReplaceText && (
                <p className="mt-1 text-[11px] text-emerald-700">
                  <strong>一键替换为：</strong>
                  <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-medium ring-1 ring-emerald-200">
                    「{hit.autoReplaceText}」
                  </span>
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
