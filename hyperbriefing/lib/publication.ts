import { readFile } from "node:fs/promises";
import path from "node:path";
import { parseNoticeJson, type Notice } from "../../src/lib/notice.ts";
import { getAiUpdates, parseControl, parseDigest, type Control } from "./ai-updates.ts";

const IMAGE_DIR = "briefing-assets/notices/hyperbriefing/";
const IMAGE_FILENAME = /^[a-zA-Z0-9_-]{1,160}\.webp$/;

// 매니저와 같은 파일을 요청 시 읽는다. 별도 서버에 배포한 경우 공개 저장소의 전용 경로만 허용한다.
async function readContent(name: string) {
  if (process.env.HYPERBRIEFING_STORAGE === "github" || process.env.VERCEL === "1") {
    const repo = process.env.HYPERBRIEFING_REPOSITORY || "redpain01-dev/hyperdoctor-daily-briefing";
    const ref = process.env.HYPERBRIEFING_BRANCH || "main";
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !/^[\w.-]+$/.test(ref)) throw new Error("Invalid repository");
    const url = "https://raw.githubusercontent.com/" + repo + "/" + ref + "/hyperbriefing/content/" + name;
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(5000), redirect: "error" });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error("Content unavailable");
    return Buffer.from(await response.arrayBuffer());
  }
  const cwd = process.cwd();
  const app = path.basename(cwd) === "hyperbriefing" ? cwd : path.join(cwd, "hyperbriefing");
  const directory = process.env.HYPERBRIEFING_CONTENT_DIR || path.join(app, "content");
  try {
    return await readFile(path.join(directory, name));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

async function readJson(name: "digest.json" | "control.json") {
  const content = await readContent(name);
  if (!content) throw new Error("Content unavailable");
  return JSON.parse(content.toString("utf8"));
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

export async function readNotice(control: Control): Promise<Notice | null> {
  try {
    const content = await readContent("notice.json");
    // 이전 공지는 구조화 공지로 이전하기 전까지만 사용한다.
    if (content === null) return managedNotice(control);
    const notice = parseNoticeJson(content.toString("utf8"));
    if (!notice || !notice.blocks.every(block => block.type !== "image" ||
      (block.src.startsWith("/" + IMAGE_DIR) && IMAGE_FILENAME.test(block.src.slice(IMAGE_DIR.length + 1))))) {
      throw new Error("Invalid notice");
    }
    return notice;
  } catch {
    console.error("하이퍼브리핑 공지를 읽지 못했습니다.");
    return null;
  }
}

export async function noticeImageResponse(filename: string) {
  const missing = () => new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  if (!IMAGE_FILENAME.test(filename)) return missing();
  try {
    const image = await readContent(IMAGE_DIR + filename);
    if (!image || image.toString("ascii", 0, 4) !== "RIFF" || image.toString("ascii", 8, 12) !== "WEBP") return missing();
    return new Response(image, { headers: {
      "Content-Type": "image/webp",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=3600",
    } });
  } catch {
    return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

export function hyperbriefingPollEndpoint() {
  const local = process.env.HYPERBRIEFING_POLL_ORIGIN;
  const origin = process.env.VERCEL !== "1" && local && /^http:\/\/(?:localhost|127\.0\.0\.1):\d{1,5}$/.test(local)
    ? local : "https://briefing-admin.hyperdoctor.app";
  return origin + "/api/public/poll?channel=hyperbriefing";
}
