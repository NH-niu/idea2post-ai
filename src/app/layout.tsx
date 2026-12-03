import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "爆款工坊 AI · Idea2Post Agent | 知识库驱动型图文与配图工作台",
  description:
    "面向新手内容创作者与中小电商卖家的三步 AI Agent 工作台：卖点利益拆解 + 外挂知识库 RAG + 强制违禁词扫描 + 108px 小屏配图生图词。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-porcelain text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
