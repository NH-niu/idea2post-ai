"use client";

import { CheckCircle2, Circle, Loader2 } from "lucide-react";

interface WorkflowStepperProps {
  activeStep: number; // 0 = idle, 1..3 = running step, 4 = all done
  isRunning: boolean;
  liveSeconds?: number;
  elapsedSeconds: number | null;
  ragEnabled: boolean;
}

const STEPS = [
  {
    id: 1,
    title: "Step 1 · 意图与卖点拆解",
    desc: "将枯燥参数转化为场景利益点",
  },
  {
    id: 2,
    title: "Step 2 · 知识库检索与双稿生成",
    desc: "匹配公式生成文风与生图词",
  },
  {
    id: 3,
    title: "Step 3 · 强制合规扫描与提示词",
    desc: "确定性极限词拦截 + 手机小屏配图词",
  },
];

export function WorkflowStepper({
  activeStep,
  isRunning,
  liveSeconds = 0,
  elapsedSeconds,
  ragEnabled,
}: WorkflowStepperProps) {
  return (
    <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-studio">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            三步可控 Agent 流水线
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
              ragEnabled
                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                : "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
            }`}
          >
            {ragEnabled ? "RAG 知识库已开启" : "纯裸模型对照模式"}
          </span>
        </div>
        <div className="text-xs text-zinc-500">
          {isRunning ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-coral-500" />
              模型实时生成中 {liveSeconds.toFixed(1)}s（免费接口约 15–25s）
            </span>
          ) : elapsedSeconds !== null ? (
            <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 font-medium text-zinc-700">
              本次耗时 {elapsedSeconds.toFixed(1)}s（45s 超时保护）
            </span>
          ) : (
            <span>等待启动工作流</span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {STEPS.map((step) => {
          const isDone = activeStep > step.id;
          const isCurrent = isRunning && activeStep === step.id;

          return (
            <div
              key={step.id}
              className={`flex items-start gap-2.5 rounded-xl border p-2.5 transition-all ${
                isDone
                  ? "border-emerald-200 bg-emerald-50/50"
                  : isCurrent
                    ? "border-coral-500/50 bg-coral-50/50 shadow-sm"
                    : "border-zinc-100 bg-zinc-50/70"
              }`}
            >
              <div className="mt-0.5 shrink-0">
                {isDone ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                ) : isCurrent ? (
                  <Loader2 className="h-4 w-4 animate-spin text-coral-500" />
                ) : (
                  <Circle className="h-4 w-4 text-zinc-300" />
                )}
              </div>
              <div className="min-w-0">
                <p
                  className={`text-xs font-semibold ${
                    isDone
                      ? "text-emerald-900"
                      : isCurrent
                        ? "text-coral-600"
                        : "text-zinc-600"
                  }`}
                >
                  {step.title}
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-500">
                  {step.id === 2 && !ragEnabled
                    ? "跳过知识库，直接测裸模型效果"
                    : step.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
