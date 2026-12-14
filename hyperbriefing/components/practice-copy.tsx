"use client";

import { useRef, useState } from "react";
import { SavePrompt } from "./bookmarks";

export function PracticeCopy({ id, prompt, template }: { id: string; prompt: string; template?: string }) {
  const [blank, setBlank] = useState(false);
  const current = blank && template
    ? template.replace("{{input}}", "[여기에 가상 예시나 공개 자료를 넣으세요]")
    : prompt;
  const text = useRef<HTMLParagraphElement>(null);
  const [status, setStatus] = useState<"ready" | "copied" | "manual">("ready");

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(current);
      setStatus("copied");
    } catch {
      // 일부 인앱 브라우저에서는 클립보드 접근이 차단된다.
      setStatus("manual");
      if (text.current) {
        text.current.focus();
        window.getSelection()?.selectAllChildren(text.current);
      }
    }
  }

  return (
    <>
      {template && (
        <div role="group" aria-label="프롬프트 형식" className="mt-4 flex gap-1 rounded-xl bg-slate-100 p-1">
          {["예시 포함", "빈 양식"].map((name, index) => (
            <button key={name} type="button" aria-pressed={blank === Boolean(index)}
              onClick={() => { setBlank(Boolean(index)); setStatus("ready"); }}
              className="min-h-11 flex-1 cursor-pointer rounded-lg px-1 text-sm font-semibold text-slate-600 focus-visible:outline-teal-700 aria-pressed:bg-white aria-pressed:text-teal-800 aria-pressed:shadow-sm">
              {name}
            </button>
          ))}
        </div>
      )}
      <p
        ref={text}
        tabIndex={-1}
        className="mt-3 rounded-xl bg-slate-50 px-3.5 py-3 text-sm leading-relaxed whitespace-pre-line text-slate-800 select-text focus:outline-2 focus:outline-teal-700"
      >
        {current}
      </p>
      <p className="mt-2 text-xs leading-relaxed text-slate-500">
        실제 환자 정보는 입력하지 마세요. 결과는 사용 전에 원자료와 대조하세요.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={copyPrompt}
          className="min-h-11 flex-1 rounded-xl bg-teal-700 px-2 py-2 text-sm font-semibold break-keep text-white hover:bg-teal-800 focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 active:bg-teal-900 motion-safe:transition-colors"
        >
          {status === "copied" ? "복사했어요" : blank ? "빈 양식 복사" : "프롬프트 복사"}
        </button>
        <SavePrompt id={id} />
      </div>
      <div role="status" className="text-xs leading-relaxed text-slate-700">
        {status === "copied" && <span>{blank ? "빈 양식을 복사했어요. 대괄호 안을 바꿔 사용하세요." : "예문을 포함한 문장 전체를 복사했어요."}</span>}
        {status === "manual" && (
          <p className="mt-2">자동 복사가 차단됐습니다. 위 문장을 길게 누르거나 드래그해 직접 복사해 주세요.</p>
        )}
      </div>
    </>
  );
}
