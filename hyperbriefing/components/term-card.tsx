"use client";

import { useState } from "react";
import { terms } from "../lib/glossary";

export function TermCard({ dailyIndex }: { dailyIndex: number }) {
  const [selected, setSelected] = useState(dailyIndex);
  const term = terms[selected];

  return (
    <section aria-labelledby="term-heading" className="mb-5 rounded-2xl bg-white px-5 pt-5 pb-2 shadow-sm ring-1 ring-slate-100">
      <h2 id="term-heading" className="text-sm font-semibold text-slate-700">📖 오늘의 AI 용어 한마디</h2>
      <select
        aria-label="AI 용어 선택" value={selected} onChange={event => setSelected(Number(event.target.value))}
        className="mt-3 min-h-11 w-full rounded-xl border border-teal-100 bg-teal-50 px-2 text-sm font-bold text-teal-900 focus-visible:outline-2 focus-visible:outline-teal-700"
      >
        {terms.map(({ name }, i) => <option key={name} value={i}>{name}</option>)}
      </select>
      <div aria-live="polite" className="mt-3 space-y-2 text-sm leading-relaxed break-keep text-slate-700">
        <p>{term.definition}</p>
        <p className="text-slate-600"><strong className="font-semibold text-teal-700">예시</strong> · {term.example}</p>
      </div>
      <div className="mt-1 flex items-center justify-between text-xs font-semibold text-teal-700">
        <a href={term.source} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-lg hover:underline">
          용어 출처 ↗<span className="sr-only"> (새 창)</span>
        </a>
        <button className="min-h-11 rounded-lg px-1 hover:underline" onClick={() => setSelected(selected === dailyIndex ? (dailyIndex + 1) % terms.length : dailyIndex)}>
          {selected === dailyIndex ? "다른 용어 보기 →" : "오늘의 용어로 돌아가기"}
        </button>
      </div>
    </section>
  );
}
