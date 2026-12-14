import type { Metadata, Viewport } from "next";
import "./globals.css";

const title = "하이퍼닥터 데일리브리핑";
const description = "의사를 위한 오늘의 AI 소식과 실습 한 가지. 의료 AI, 바이브 코딩, AI 영상 제작, 로컬 LLM을 함께 익혀 보세요.";
const image = {
  url: "/hyperbriefing-share.png",
  width: 1000,
  height: 1000,
  alt: "회로 기판 위에 금빛 코딩 기호가 새겨진 청록색 H",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://hyperbriefing.hyperdoctor.app"),
  title,
  description,
  applicationName: "하이퍼브리핑",
  alternates: { canonical: "/" },
  icons: {
    icon: [
      { url: "/favicon.png", sizes: "48x48", type: "image/png" },
      { url: "/hyperbriefing-logo.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    title, description, type: "website", siteName: "하이퍼브리핑",
    locale: "ko_KR", url: "/", images: [image],
  },
  twitter: { card: "summary", title, description, images: [image] },
};

export const viewport: Viewport = { themeColor: "#2E7D6E" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
