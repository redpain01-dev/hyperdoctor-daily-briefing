"use client";

import { useState } from "react";
import { kvGiB, lessons } from "../lib/local-llm";

const input = "mt-1 block min-h-11 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm font-medium text-slate-800 focus-visible:outline-teal-700";

function KvCalculator() {
  const [tokens, setTokens] = useState(8192);
  const [requests, setRequests] = useState(1);
  return (
    <div className="mt-3 rounded-xl bg-slate-50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <h4 className="text-xs font-semibold text-slate-700">KV 캐시 계산기</h4>
        <span className="text-xs text-slate-500">Qwen3-8B · FP16 KV</span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-600">
        <label>요청당 토큰 수
          <select className={input} value={tokens} onChange={e => setTokens(Number(e.target.value))}>
            {[4096, 8192, 16384, 32768].map(n => <option key={n} value={n}>{n.toLocaleString("ko-KR")}</option>)}
          </select>
        </label>
        <label>동시 요청 수
          <select className={input} value={requests} onChange={e => setRequests(Number(e.target.value))}>
            {[1, 2, 4].map(n => <option key={n} value={n}>{n}건</option>)}
          </select>
        </label>
      </div>
      <output aria-live="polite" className="mt-3 flex flex-wrap items-center justify-between gap-x-2 text-sm text-teal-800">
        KV 캐시 이론값
        <strong className="text-xl tabular-nums">{kvGiB(tokens, requests)} GiB</strong>
      </output>
      <p className="mt-1 text-xs leading-relaxed break-keep text-slate-500">
        요청 간 공유 없이 입력과 출력을 합산합니다. 모델 가중치와 실행 버퍼는 제외합니다.
      </p>
    </div>
  );
}

export function LocalLlmCard({ weekday }: { weekday: number }) {
  const daily = (weekday + 6) % 7;
  const [selected, setSelected] = useState(daily);
  const { question, concept, experiment, interpretation, references } = lessons[selected];
  return (
    <section aria-labelledby="local-llm-heading" className="mb-5 rounded-2xl bg-white px-5 pt-5 pb-2 shadow-sm ring-1 ring-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <h2 id="local-llm-heading" className="text-sm font-semibold text-slate-700">🔬 로컬 LLM 실험실</h2>
        <span className="text-xs font-medium text-teal-800">{selected === daily ? "오늘의 주제" : "주제 " + (selected + 1) + " / " + lessons.length}</span>
      </div>
      <select
        aria-label="로컬 LLM 주제" value={selected} onChange={event => setSelected(Number(event.target.value))}
        className="mt-3 min-h-11 w-full rounded-xl border border-teal-100 bg-teal-50 px-2 text-sm font-bold text-teal-900 focus-visible:outline-2 focus-visible:outline-teal-700"
      >
        {lessons.map(({ topic }, i) => <option key={topic} value={i}>{topic}</option>)}
      </select>
      <div className="mt-3 text-sm leading-relaxed break-keep text-slate-700">
        <h3 aria-live="polite" className="font-semibold text-slate-900">{question}</h3>
        <p className="mt-1.5">{concept}</p>
        {selected === 0 && <KvCalculator />}
        <details key={selected} className="group mt-2 border-b border-slate-100">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between rounded-md text-xs font-semibold text-teal-800 focus-visible:outline-teal-700 [&::-webkit-details-marker]:hidden">
            {selected === 0 ? "계산 근거와 실험 방법" : "실험 방법과 결과 해석"}
            <span aria-hidden="true" className="motion-safe:transition-transform group-open:rotate-180">▾</span>
          </summary>
          <dl className="space-y-3 pb-3">
            <div><dt className="font-semibold text-teal-800">실험 방법</dt><dd className="mt-1">{experiment}</dd></div>
            <div><dt className="font-semibold text-teal-800">결과 해석</dt><dd className="mt-1">{interpretation}</dd></div>
          </dl>
          <div className="flex flex-wrap gap-x-4 border-t border-slate-100 text-xs font-medium text-teal-700">
            {references.map(([label, url]) => (
              <a key={url} href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded underline underline-offset-4">
                {label} ↗<span className="sr-only"> (새 창)</span>
              </a>
            ))}
          </div>
        </details>
      </div>
      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-teal-700">
        {selected !== daily && <button type="button" onClick={() => setSelected(daily)} className="min-h-11 rounded hover:underline">오늘의 주제로</button>}
        <button type="button" onClick={() => setSelected((selected + 1) % lessons.length)} className="ml-auto min-h-11 rounded hover:underline">다음 주제 보기 →</button>
      </div>
    </section>
  );
}
