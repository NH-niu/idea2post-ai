"use client";

import { useState } from "react";
import { CheckCircle2, MessageSquareHeart, X } from "lucide-react";

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function FeedbackModal({ isOpen, onClose }: FeedbackModalProps) {
  const [role, setRole] = useState("在校大学生");
  const [adoption, setAdoption] = useState("改一小部分就能用");
  const [favorite, setFavorite] = useState("违禁词标红提醒");
  const [suggestion, setSuggestion] = useState("");
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <MessageSquareHeart className="h-5 w-5 text-coral-500" />
            <div>
              <h3 className="text-base font-bold text-zinc-900">
                内测反馈问卷（V1.0 公测体验）
              </h3>
              <p className="text-xs text-zinc-500">
                欢迎记录你的真实体验与改进建议，后续将接入在线问卷统一汇总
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

        {submitted ? (
          <div className="py-8 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <p className="mt-3 text-sm font-bold text-zinc-900">
              感谢你的反馈！已临时记录在当前页面
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              在线统计问卷通道即将开放，也欢迎把使用中遇到的 Badcase 直接发给作者继续迭代！
            </p>
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                onClose();
              }}
              className="mt-4 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
            >
              返回工作台
            </button>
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
                3. 哪个功能对你帮助最大？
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
                4. 目前用起来最希望我改进的一个地方？
              </label>
              <textarea
                rows={3}
                value={suggestion}
                onChange={(e) => setSuggestion(e.target.value)}
                placeholder="例如：希望增加某个品类的模板、或者某处按钮不够明显..."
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
                提交体验反馈
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
