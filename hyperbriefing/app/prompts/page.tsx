import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { kstNow } from "@/lib/kst";
import { getPracticeArchive } from "../../lib/practice";
import { PromptLibrary } from "../../components/prompt-library";

const title = "AI 프롬프트 보관함 | 하이퍼브리핑";
const description = "의료 AI, 바이브 코딩, AI 영상 제작, 로컬 LLM 실습을 다시 찾아보세요.";

export const metadata: Metadata = {
  title, description,
  alternates: { canonical: "/prompts" },
  openGraph: { title, description, url: "/prompts", images: ["/hyperbriefing-share.png"] },
  twitter: { card: "summary", title, description, images: ["/hyperbriefing-share.png"] },
};

async function Library() {
  await connection();
  const today = kstNow();
  return <PromptLibrary items={getPracticeArchive(today)} today={today.toISOString().slice(0, 10)} />;
}

export default function PromptsPage() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-16">
      <Link href="/#practice-heading" className="inline-flex min-h-11 items-center rounded-lg text-sm font-semibold text-teal-700 hover:underline">
        ← 오늘의 브리핑
      </Link>
      <h1 className="mt-3 text-2xl font-bold text-slate-900">AI 프롬프트 보관함</h1>
      <p className="mt-2 mb-5 text-sm leading-relaxed break-keep text-slate-600">
        외래 인계, 발주, 논문 검토처럼 필요한 업무를 검색하세요. 예시와 빈 양식을 따로 복사할 수 있습니다. 저장한 항목은 이 브라우저에서만 보입니다.
      </p>
      <Suspense fallback={<p role="status" className="text-sm text-slate-600">실습을 불러오고 있습니다.</p>}>
        <Library />
      </Suspense>
    </main>
  );
}
