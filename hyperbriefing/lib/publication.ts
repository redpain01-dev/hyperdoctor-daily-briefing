import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Notice } from "@/lib/notice";
import { getAiUpdates, parseControl, parseDigest, type Control } from "./ai-updates";

// 매니저와 같은 파일을 요청 시 읽는다. 별도 서버에 배포한 경우 공개 저장소의 전용 경로만 허용한다.
async function readJson(name: "digest.json" | "control.json") {
  if (process.env.HYPERBRIEFING_STORAGE === "github" || process.env.VERCEL === "1") {
    const repo = process.env.HYPERBRIEFING_REPOSITORY || "redpain01-dev/hyperdoctor-daily-briefing";
    const ref = process.env.HYPERBRIEFING_BRANCH || "main";
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !/^[\w.-]+$/.test(ref)) throw new Error("Invalid repository");
    const url = "https://raw.githubusercontent.com/" + repo + "/" + ref + "/hyperbriefing/content/" + name;
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(5000), redirect: "error" });
    if (!response.ok) throw new Error("Content unavailable");
    return response.json();
  }
  const cwd = process.cwd();
  const app = path.basename(cwd) === "hyperbriefing" ? cwd : path.join(cwd, "hyperbriefing");
  const directory = process.env.HYPERBRIEFING_CONTENT_DIR || path.join(app, "content");
  return JSON.parse(await readFile(path.join(directory, name), "utf8"));
}

export async function readControl() {
  try {
    return parseControl(await readJson("control.json"));
  } catch {
    console.error("하이퍼브리핑 편집 설정을 읽지 못했습니다.");
    return null;
  }
}

export async function readUpdates(date: string, control: Control) {
  try {
    return getAiUpdates(date, parseDigest(await readJson("digest.json")), control);
  } catch {
    console.error("하이퍼브리핑 한국어 요약을 읽지 못했습니다.");
    return null;
  }
}

export function managedNotice({ notice }: Control): Notice {
  return {
    schemaVersion: 1, enabled: notice.enabled, title: notice.title, cta: null,
    blocks: notice.body.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
      .map(text => ({ type: "paragraph" as const, children: [{ text }] })),
  };
}
