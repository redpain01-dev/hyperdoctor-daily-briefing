import Link from "next/link";
import { getDailyPractice } from "../lib/practice";
import { PracticeCopy } from "./practice-copy";

export function PracticeCard({ today }: { today: Date }) {
  const practice = getDailyPractice(today);

  return (
    <section aria-labelledby="practice-heading" className="mb-5 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-100">
      <div className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="practice-heading" className="text-sm font-semibold text-slate-700">
            <span aria-hidden="true">💡</span> 오늘의 AI 활용법
          </h2>
          <span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-700">
            {practice.topic}
          </span>
        </div>
        <h3 className="mt-3 text-base leading-snug font-bold break-keep text-slate-900">
          {practice.title}
        </h3>
        <p className="mt-1.5 text-xs text-slate-500">
          {practice.level} · 약 {practice.minutes}분 · {practice.device}
        </p>
        <div className="mt-3 rounded-xl bg-teal-50 px-3.5 py-3">
          <p className="text-xs font-bold text-teal-800">이럴 때 쓰세요</p>
          <p className="mt-1 text-sm leading-relaxed text-slate-800">{practice.situation}</p>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-slate-700">{practice.instruction}</p>
        {practice.reference && (
          <a
            className="inline-flex min-h-11 items-center rounded text-xs font-medium text-teal-700 underline underline-offset-4 hover:text-teal-900 focus-visible:ring-2 focus-visible:ring-teal-700"
            href={practice.reference.href}
            target="_blank"
            rel="noopener noreferrer"
          >
            {practice.reference.title} ↗<span className="sr-only"> (새 창)</span>
          </a>
        )}
        <PracticeCopy key={practice.id} id={practice.id} prompt={practice.prompt} template={practice.template} />
      </div>
      <details className="group border-t border-amber-100 bg-amber-50/70 px-5">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between rounded text-sm font-semibold text-amber-800 hover:text-amber-950 focus-visible:ring-2 focus-visible:ring-amber-700 [&::-webkit-details-marker]:hidden">
          결과 예시와 검토 기준
          <span aria-hidden="true" className="motion-safe:transition-transform group-open:rotate-180">▾</span>
        </summary>
        <div className="space-y-3 pb-4 text-sm leading-relaxed text-slate-700">
          <p className="rounded-lg bg-white px-3 py-2 whitespace-pre-line">{practice.output}</p>
          <p><strong className="text-amber-900">검토 기준</strong> · {practice.check}</p>
          {practice.followUp && <p><strong className="text-amber-900">후속 질문</strong> · {practice.followUp}</p>}
        </div>
      </details>
      <Link href="/prompts" className="flex min-h-12 items-center justify-between gap-2 border-t border-slate-100 px-5 py-3 text-sm font-semibold text-teal-800 hover:bg-teal-50 focus-visible:outline-2 focus-visible:-outline-offset-2">
        <span>AI 프롬프트 보관함</span>
        <span className="text-xs font-medium">모아 보기 →</span>
      </Link>
    </section>
  );
}
