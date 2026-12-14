"use client";

import { useState, useSyncExternalStore } from "react";

const key = "hyperbriefing:saved-prompts:v1";

// 브라우저에는 편집부 예문의 고정 ID만 저장한다.
function snapshot() {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

function subscribe(update: () => void) {
  window.addEventListener("storage", update);
  window.addEventListener(key, update);
  return () => {
    window.removeEventListener("storage", update);
    window.removeEventListener(key, update);
  };
}

const serverSnapshot = () => "";
const ids = (value: string) => new Set(value.split(",").filter(Boolean));

export function useSavedPrompts() {
  return ids(useSyncExternalStore(subscribe, snapshot, serverSnapshot));
}

export function SavePrompt({ id }: { id: string }) {
  const saved = useSavedPrompts().has(id);
  const [failed, setFailed] = useState(false);

  function toggle() {
    const next = ids(snapshot());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    try {
      localStorage.setItem(key, Array.from(next).join(","));
      window.dispatchEvent(new Event(key));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  return (
    <>
      <button type="button" aria-label="프롬프트 저장" aria-pressed={saved} onClick={toggle}
        className="inline-flex min-h-11 min-w-[76px] shrink-0 items-center justify-center gap-1 rounded-xl border border-teal-200 text-sm font-semibold text-teal-800 hover:bg-teal-50 focus-visible:ring-2 focus-visible:ring-teal-700 aria-pressed:bg-teal-50">
        <span aria-hidden="true" className="text-base">{saved ? "★" : "☆"}</span>
        {saved ? "저장됨" : "저장"}
      </button>
      {failed && (
        <p className="basis-full text-xs leading-relaxed text-amber-800" role="alert">
          브라우저에서 저장할 수 없습니다. 프롬프트를 복사해 두세요.
        </p>
      )}
    </>
  );
}
