"use client";

import { useState } from "react";
import type { Product, WeeklyRelease } from "../lib/ai-updates";

function Change({ item }: { item: WeeklyRelease }) {
  const { daysAgo, date, product, headline, feature, application, source } = item;
  const info = (
    <>
      <span className="flex w-11 shrink-0 flex-col items-center gap-1">
        <span className="w-full rounded-md bg-teal-50 py-1 text-center text-[11px] font-bold text-teal-800">
          {daysAgo ? "D-" + daysAgo : "D-DAY"}
        </span>
        <time dateTime={date} className="text-[11px] text-slate-500">{date.slice(5).replace("-", ".")}</time>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-semibold text-teal-700">{product}</span>
        <span className="mt-1 block text-sm leading-snug font-medium break-keep text-slate-800">{headline}</span>
      </span>
    </>
  );
  const row = "flex cursor-pointer items-center gap-3 rounded-md py-3 hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-teal-700";
  return (
    <details className="group">
      <summary className={row + " list-none [&::-webkit-details-marker]:hidden"}>
        {info}
        <span aria-hidden="true" className="text-xs text-slate-500 motion-safe:transition-transform group-open:rotate-180">▾</span>
      </summary>
      <div className="mb-3 rounded-xl bg-slate-50 px-3 pt-3">
        <dl className="text-sm leading-relaxed break-keep text-slate-700">
          <dt className="mb-1 text-xs font-bold text-slate-600">주요 기능</dt>
          <dd>{feature}</dd>
          <dt className="mt-3 mb-1 text-xs font-bold text-teal-800">의사 활용 예시</dt>
          <dd>{application}</dd>
        </dl>
        <a href={source} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded text-xs font-semibold text-teal-700 underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-teal-700">
          {product} 공식 발표 ↗<span className="sr-only"> (새 창)</span>
        </a>
      </div>
    </details>
  );
}

export function WeeklyUpdates({ items }: { items: WeeklyRelease[] }) {
  const [filter, setFilter] = useState<Product | "전체">("전체");
  const [expanded, setExpanded] = useState(false);
  const matches = filter === "전체" ? items : items.filter(item => item.product === filter);
  // 접힌 화면에서도 발표가 있었던 모든 날짜를 훑어볼 수 있다.
  const preview = matches.filter((item, i) => i === 0 || matches[i - 1].date !== item.date);
  const more = matches.length - preview.length;
  return (
    <>
      <div role="group" aria-label="서비스별 업데이트" className="mt-3 flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
        {(["전체", "ChatGPT", "Claude", "Gemini"] as const).map(product => (
          <button type="button" key={product} aria-pressed={filter === product}
            onClick={() => { setFilter(product); setExpanded(false); }}
            className="min-h-11 flex-1 cursor-pointer rounded-lg px-1 text-xs font-medium text-slate-600 hover:text-teal-800 focus-visible:outline-2 focus-visible:outline-teal-700 aria-pressed:bg-white aria-pressed:font-bold aria-pressed:text-teal-800 aria-pressed:shadow-sm">
            {product}
          </button>
        ))}
      </div>
      <p role="status" className="mt-3 text-xs text-slate-500">
        {!matches.length ? "해당 기간에 확인된 발표가 없습니다."
          : more && !expanded ? "날짜별 한 건씩 표시" : matches.length + "건 모두 표시"}
        {matches.length > 0 && " · 눌러서 주요 기능과 의사 활용 예시 보기"}
      </p>
      <ul className="divide-y divide-slate-100">
        {(expanded ? matches : preview).map(item => (
          <li key={item.id}><Change item={item} /></li>
        ))}
      </ul>
      {more > 0 && (
        <button type="button" aria-expanded={expanded}
          onClick={() => {
            setExpanded(!expanded);
            if (expanded) document.getElementById("updates-heading")?.scrollIntoView({ block: "start" });
          }}
          className="-mb-2 flex min-h-11 w-full cursor-pointer items-center justify-center rounded-lg border-t border-slate-100 text-xs font-semibold text-blue-600 hover:bg-blue-50 focus-visible:outline-teal-700">
          {expanded ? "날짜별 한 건으로 접기 ▴" : "나머지 기능 " + more + "건 더 보기 ▾"}
        </button>
      )}
    </>
  );
}
