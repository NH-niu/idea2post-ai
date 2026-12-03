"use client";

import { useEffect, useState } from "react";
import {
  BookOpen,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";
import knowledgeBase from "@/data/knowledge_base.json";

interface KnowledgeBaseModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function KnowledgeBaseModal({
  isOpen,
  onClose,
}: KnowledgeBaseModalProps) {
  const [activeTab, setActiveTab] = useState<"formulas" | "riskRules">(
    "formulas"
  );

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const xhsFormulas = knowledgeBase.formulas.filter(
    (f) => f.mode === "xiaohongshu"
  );
  const ecFormulas = knowledgeBase.formulas.filter(
    (f) => f.mode === "ecommerce"
  );

  const riskGroups: Array<{ category: string; items: typeof knowledgeBase.riskRules }> =
    ["广告法极限词", "虚假功效承诺", "小红书营销/导流词"].map((category) => ({
      category,
      items: knowledgeBase.riskRules.filter((r) => r.category === category),
    }));

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/45 p-3 backdrop-blur-sm sm:p-5"
    >
      <div className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-zinc-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-zinc-900">
                内置 RAG 外挂知识库（{knowledgeBase.formulas.length} 条公式 +{" "}
                {knowledgeBase.riskRules.length} 项违禁词）
              </h3>
              <p className="text-xs text-zinc-500">
                来源：{knowledgeBase.meta.source}（只读透明展示，供检索召回与合规核对）
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭知识库弹窗"
            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-zinc-200 bg-zinc-50/70 px-5 py-2.5">
          <button
            type="button"
            onClick={() => setActiveTab("formulas")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              activeTab === "formulas"
                ? "bg-emerald-700 text-white shadow-sm"
                : "bg-white text-zinc-600 ring-1 ring-zinc-200 hover:bg-zinc-100"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              爆款结构公式库（{knowledgeBase.formulas.length} 条：小红书{" "}
              {xhsFormulas.length} / 电商 {ecFormulas.length}）
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("riskRules")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              activeTab === "riskRules"
                ? "bg-red-700 text-white shadow-sm"
                : "bg-white text-zinc-600 ring-1 ring-zinc-200 hover:bg-zinc-100"
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>
              高危违禁词与安全替换库（{knowledgeBase.riskRules.length} 条：3 大类 × 10 条）
            </span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {activeTab === "formulas" ? (
            <div className="space-y-6">
              <div>
                <div className="mb-2.5 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-coral-50 px-2.5 py-0.5 text-xs font-bold text-coral-600 ring-1 ring-coral-500/20">
                    <Sparkles className="h-3 w-3" />
                    小红书爆款公式（{xhsFormulas.length} 条）
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {xhsFormulas.map((f) => (
                    <div
                      key={f.id}
                      className="rounded-xl border border-zinc-200/80 bg-zinc-50/50 p-3 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-bold text-zinc-900">
                          [{f.id}] {f.name}
                        </span>
                        <span className="shrink-0 rounded-md bg-coral-50 px-2 py-0.5 text-[10px] font-semibold text-coral-600">
                          {f.tags.join(" · ")}
                        </span>
                      </div>
                      <p className="mt-1.5 leading-relaxed text-zinc-700">
                        <strong className="text-zinc-900">结构：</strong>
                        {f.structure}
                      </p>
                      <p className="mt-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] leading-relaxed text-zinc-600 ring-1 ring-zinc-200/60">
                        <strong>范例：</strong>
                        {f.example}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2.5 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-cobalt-50 px-2.5 py-0.5 text-xs font-bold text-cobalt-700 ring-1 ring-cobalt-600/20">
                    <ShoppingBag className="h-3 w-3" />
                    电商高转化卖点公式（{ecFormulas.length} 条）
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {ecFormulas.map((f) => (
                    <div
                      key={f.id}
                      className="rounded-xl border border-zinc-200/80 bg-zinc-50/50 p-3 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-bold text-zinc-900">
                          [{f.id}] {f.name}
                        </span>
                        <span className="shrink-0 rounded-md bg-cobalt-50 px-2 py-0.5 text-[10px] font-semibold text-cobalt-700">
                          {f.tags.join(" · ")}
                        </span>
                      </div>
                      <p className="mt-1.5 leading-relaxed text-zinc-700">
                        <strong className="text-zinc-900">结构：</strong>
                        {f.structure}
                      </p>
                      <p className="mt-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] leading-relaxed text-zinc-600 ring-1 ring-zinc-200/60">
                        <strong>范例：</strong>
                        {f.example}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {riskGroups.map((group) => (
                <div key={group.category}>
                  <div className="mb-2.5 flex items-center justify-between">
                    <h4 className="text-xs font-bold text-zinc-900">
                      {group.category}（{group.items.length} 条）
                    </h4>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                    {group.items.map((rule) => (
                      <div
                        key={rule.id}
                        className="rounded-xl border border-red-200/70 bg-red-50/25 p-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-red-800">
                            [{rule.id}] {rule.displayWord}
                          </span>
                          <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-medium text-red-700">
                            {rule.subCategory}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-zinc-600">
                          <strong className="text-zinc-800">风险：</strong>
                          {rule.riskReason}
                        </p>
                        <p className="mt-1 rounded-lg bg-emerald-50/90 px-2 py-1 text-[11px] text-emerald-900">
                          <strong>安全改写建议：</strong>
                          {rule.safeReplacement}
                        </p>
                        <p className="mt-1 text-[11px] text-emerald-700">
                          <strong>一键替换词：</strong>
                          <span className="rounded bg-white px-1.5 py-0.5 font-medium ring-1 ring-emerald-200">
                            {rule.autoReplaceText}
                          </span>
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-zinc-200 bg-zinc-50 px-5 py-3 text-xs text-zinc-500">
          <span>
            开启 RAG 后每次按模式与关键词动态召回 Top 3 公式；Step 3 扫描在所有模式下强制生效。
          </span>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-xl bg-zinc-900 px-4 py-1.5 font-semibold text-white hover:bg-zinc-800"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
}
