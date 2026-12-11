"use client";

import { useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  MessageSquareHeart,
  X,
} from "lucide-react";
import { copyTextToClipboard } from "@/lib/clipboard";

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SURVEY_URL = (process.env.NEXT_PUBLIC_FEEDBACK_SURVEY_URL || "").trim();

export function FeedbackModal({ isOpen, onClose }: FeedbackModalProps) {
  const [role, setRole] = useState("在校大学生");
  const [adoption, setAdoption] = useState("改一小部分就能用");
  const [timeSaved, setTimeSaved] = useState("省一半以上");
  const [favorite, setFavorite] = useState("违禁词标红提醒");
  const [suggestion, setSuggestion] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  if (!isOpen) return null;

  const formattedFeedback = [
    "【爆款工坊 AI · V1.0.8 内测反馈】",
    `1. 身份：${role}`,
    `2. 结果可用度：${adoption}`,
    `3. 节省时间：${timeSaved}`,
    `4. 最有帮助功能：${favorite}`,
    `5. 建议/吐槽：${suggestion.trim() || "暂无"}`,
  ].join("\n");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCopied(false);
    setCopyFailed(false);
    setSubmitted(true);
  };

  const handleCopyFeedback = async () => {
    const ok = await copyTextToClipboard(formattedFeedback);
    if (ok) {
      setCopied(true);
      setCopyFailed(false);
    } else {
      setCopyFailed(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <MessageSquareHeart className="h-5 w-5 shrink-0 text-coral-500" />
            <div>
              <h3 className="text-base font-bold text-zinc-900">
                内测反馈问卷（V1.0.8 真实用户公测）
              </h3>
              <p className="text-xs text-zinc-500">
                5 个小问题花 30 秒吐槽，帮我把工具打磨到 V1.1！
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {SURVEY_URL && (
          <a
            href={SURVEY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 flex items-center justify-between rounded-xl border border-coral-200 bg-coral-50 px-3.5 py-2.5 text-xs font-semibold text-coral-700 transition hover:bg-coral-100"
          >
            <span>前往 30 秒在线内测问卷（推荐自动汇总）</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
          </a>
        )}

        {submitted ? (
          <div className="py-5 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <p className="mt-3 text-sm font-bold text-zinc-900">
              感谢参与公测！你的反馈已整理好
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              {SURVEY_URL
                ? "如未填写上方在线问卷，也可以一键复制下面整理好的反馈发给我："
                : "当前为轻量无后端弹窗，请点击下方一键复制，发进交流群或私信作者即可计入 V1.1 迭代："}
            </p>

            <pre className="mt-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-left text-[11px] leading-relaxed whitespace-pre-wrap text-zinc-700">
              {formattedFeedback}
            </pre>

            {copyFailed && (
              <p className="mt-2 text-[11px] text-amber-700">
                当前浏览器限制自动写入剪贴板，请长按上方文字框全选复制发给我～
              </p>
            )}

            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={handleCopyFeedback}
                className="inline-flex items-center gap-1.5 rounded-xl bg-coral-500 px-4 py-2 text-xs font-semibold text-white hover:bg-coral-600"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>已复制反馈，去粘贴发送吧</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>一键复制我的反馈发给作者</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  onClose();
                }}
                className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
              >
                返回工作台
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-xs">
            <div>
              <label className="mb-1 block font-semibold text-zinc-700">
                1. 你的身份主要是？
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-zinc-800 outline-none focus:border-zinc-400"
              >
                <option>在校大学生</option>
                <option>自媒体新手博主</option>
                <option>电商卖家 / 运营</option>
                <option>面试官 / 产品同行</option>
                <option>其他</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block font-semibold text-zinc-700">
                2. 生成结果直接可用或微调后可用的比例？
              </label>
              <select
                value={adoption}
                onChange={(e) => setAdoption(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-zinc-800 outline-none focus:border-zinc-400"
              >
                <option>几乎全用</option>
                <option>改一小部分就能用</option>
                <option>只能当参考灵感</option>
                <option>感觉不太好用</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block font-semibold text-zinc-700">
                3. 相比自己写 30–40 分钟，这个工具大概帮你省多少时间？
              </label>
              <select
                value={timeSaved}
                onChange={(e) => setTimeSaved(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-zinc-800 outline-none focus:border-zinc-400"
              >
                <option>省一半以上</option>
                <option>省一小半</option>
                <option>没怎么省时间</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block font-semibold text-zinc-700">
                4. 哪个功能对你帮助最大？
              </label>
              <select
                value={favorite}
                onChange={(e) => setFavorite(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-zinc-800 outline-none focus:border-zinc-400"
              >
                <option>违禁词标红提醒</option>
                <option>爆款开头与参数转利益点</option>
                <option>108px 构图预览与 AI 生图词</option>
                <option>一键示例零门槛体验</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block font-semibold text-zinc-700">
                5. 目前用起来最别扭、最希望我改进的一个地方？（必填吐槽）
              </label>
              <textarea
                rows={3}
                value={suggestion}
                onChange={(e) => setSuggestion(e.target.value)}
                placeholder="例如：标题还不够口语、希望增加某类商品模板、某按钮不顺手..."
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-zinc-800 outline-none focus:border-zinc-400"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-zinc-200 px-4 py-2 font-medium text-zinc-600 hover:bg-zinc-50"
              >
                取消
              </button>
              <button
                type="submit"
                className="rounded-xl bg-zinc-900 px-4 py-2 font-semibold text-white hover:bg-zinc-800"
              >
                整理并提交反馈
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
