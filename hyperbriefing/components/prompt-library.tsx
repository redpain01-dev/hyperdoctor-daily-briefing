"use client";

import { useState } from "react";
import type { Practice } from "../lib/practice";
import { useSavedPrompts } from "./bookmarks";
import { PracticeCopy } from "./practice-copy";

type Entry = Practice & { date: string };

export function PromptLibrary({ items, today }: { items: Entry[]; today: string }) {
  const saved = useSavedPrompts();
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("");
  const [onlySaved, setOnlySaved] = useState(false);
  const topics = Array.from(new Set(items.map(item => item.topic)));
  const words = query.trim().toLowerCase().split(/\s+/);
  const visible = items.filter(item => {
    if (onlySaved && !saved.has(item.id)) return false;
    if (topic && topic !== item.topic) return false;
    const text = [item.date, item.title, item.topic, item.situation, item.instruction, item.prompt, item.output, item.check].join(" ").toLowerCase();
    return words.every(word => text.includes(word));
  });

  return (
    <>
      <div role="search" aria-label="프롬프트 검색" className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <input
          type="search" value={query} onChange={event => setQuery(event.target.value)}
          aria-label="활용 상황, 제목, 날짜 검색" placeholder="활용 상황, 제목, 날짜 검색"
          className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-base placeholder:text-slate-500 focus-visible:outline-teal-700"
        />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <select aria-label="주제 선택" value={topic} onChange={event => setTopic(event.target.value)}
            className="min-h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-2 text-sm font-medium text-slate-700 focus-visible:outline-teal-700">
            <option value="">전체 주제</option>
            {topics.map(name => <option key={name}>{name}</option>)}
          </select>
          <button
            type="button" aria-pressed={onlySaved} onClick={() => setOnlySaved(!onlySaved)}
            className="min-h-11 rounded-xl border border-teal-200 px-3 text-sm font-semibold text-teal-800 hover:bg-teal-50 focus-visible:outline-teal-700 aria-pressed:bg-teal-700 aria-pressed:text-white"
          >
            <span aria-hidden="true">{onlySaved ? "★" : "☆"}</span> 저장한 실습
          </button>
        </div>
      </div>
      <div className="my-2 flex min-h-11 items-center justify-between text-xs">
        <p role="status" className="font-semibold text-slate-600">프롬프트 {visible.length}개</p>
        {(query || topic || onlySaved) && (
          <button className="min-h-11 px-2 font-semibold text-teal-700 underline underline-offset-4"
            onClick={() => { setQuery(""); setTopic(""); setOnlySaved(false); }}>
            필터 초기화
          </button>
        )}
      </div>
      {visible.length === 0 && (
        <p className="rounded-xl bg-slate-50 p-5 text-center text-sm leading-relaxed break-keep text-slate-600">
          {onlySaved && saved.size === 0
            ? "저장한 실습이 없습니다. 실습을 열고 ☆ 저장을 눌러 보세요."
            : "일치하는 실습이 없습니다. 다른 검색어나 주제를 선택해 보세요."}
        </p>
      )}
      {visible.map(item => (
        <details key={item.id} className="group mb-3 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
          <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-2 p-4 hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-700 [&::-webkit-details-marker]:hidden">
            <span>
              <span className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                <span className="font-semibold text-teal-700">{item.topic}</span>
                <span>{item.minutes}분</span>
                {!item.situation && <span>기초 연습</span>}
                {item.date && <time dateTime={item.date}>{item.date === today ? "오늘" : item.date}</time>}
                {saved.has(item.id) && <span className="font-semibold text-amber-700">★ 저장됨</span>}
              </span>
              <span className="text-sm leading-relaxed font-semibold break-keep text-slate-800">{item.title}</span>
            </span>
            <span aria-hidden="true" className="text-slate-500 motion-safe:transition-transform group-open:rotate-180">▾</span>
          </summary>
          <div className="border-t border-slate-100 px-4 py-4 text-sm leading-relaxed break-keep text-slate-700">
            <p className="mb-2 text-xs text-slate-500">{item.level} · {item.device}</p>
            {item.situation && <p className="mb-3 rounded-xl bg-teal-50 px-3 py-2"><strong className="text-teal-800">이럴 때 쓰세요</strong> · {item.situation}</p>}
            <p>{item.instruction}</p>
            <PracticeCopy id={item.id} prompt={item.prompt} template={item.template} />
            <div className="mt-4 rounded-xl bg-amber-50 p-3">
              <h2 className="mb-1 font-semibold text-amber-900">결과 확인</h2>
              {item.output && <p className="mb-3 rounded-lg bg-white px-3 py-2 whitespace-pre-line">{item.output}</p>}
              <p>{item.check}</p>
              {item.followUp && <p className="mt-2">{item.followUp}</p>}
            </div>
            {item.reference && (
              <a href={item.reference.href} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center text-xs text-teal-700 underline underline-offset-4">
                {item.reference.title} ↗<span className="sr-only"> (새 창)</span>
              </a>
            )}
          </div>
        </details>
      ))}
    </>
  );
}
