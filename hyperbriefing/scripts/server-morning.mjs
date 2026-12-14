import { appendFile, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { koreanDate, mergeDaily, parseDigest, sevenDayWindow } from "../lib/ai-updates.ts";

import { summarizeCandidates } from "../lib/server-digest.ts";
import { getDailyPractice } from "../lib/practice.ts";

const directory = process.env.RUNNER_TEMP;
if (!directory) throw new Error("RUNNER_TEMP is required");
const target = new URL("../content/digest.json", import.meta.url);
const snapshot = join(directory, "candidates.json");
const patch = join(directory, "incoming.json");
const previous = parseDigest(JSON.parse(await readFile(target, "utf8")));
const today = koreanDate(new Date());
const mode = process.argv[2];
const manual = process.env.GITHUB_EVENT_NAME === "workflow_dispatch";
const out = async (name, value) => appendFile(process.env.GITHUB_OUTPUT, name + "=" + value + "\n");

async function infer(system, user, schema) {
  const response = await fetch("http://127.0.0.1:8097/v1/chat/completions", {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(150000),
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      messages: [{ role: "system", content: system }, { role: "user", content: user + "\n/no_think" }],
      response_format: { type: "json_schema", json_schema: { name: "summary", strict: true, schema } },
      temperature: 0.1, max_tokens: 620, stream: false, seed: 1,
    }),
  });
  if (!response.ok) throw new Error("Inference HTTP " + response.status);
  const raw = (await response.json()).choices[0].message.content;
  return JSON.parse(raw.replace(/^\s*<think>[\s\S]*?<\/think>/, "").trim());
}

if (mode === "collect") {
  const complete = koreanDate(new Date(previous.checkedAt)) === today && !previous.unavailable.length;
  const run = manual || !complete;
  await out("run", run);
  console.log("KST", today, "practice", getDailyPractice(new Date(today)).id, "collect", run);
  if (run) {
    const { start } = sevenDayWindow(today);
    const { collectCandidates } = await import("../lib/collect-releases.ts");
    const collected = await collectCandidates(start, today, { includeApi: true });
    if (collected.unavailable.length === 3) throw new Error("All sources unavailable");
    await writeFile(snapshot, JSON.stringify({ ...collected, date: today }));
    let needed = false;
    await summarizeCandidates(collected.items, previous, async () => {
      needed = true;
      return { publish: false };
    });
    console.log("Candidates", collected.items.length, "unavailable", collected.unavailable);
    await out("model", needed || manual);
  }
} else if (mode === "write") {
  const data = JSON.parse(await readFile(snapshot, "utf8"));
  if (manual) {
    // 최초 실행과 수동 점검에서는 후보가 없는 날에도 한국어 모델 출력을 검증한다. 점검 문구는 저장하지 않는다.
    const sample = {
      product: "ChatGPT", date: today, source: "https://help.openai.com/en/articles/6825453-chatgpt-release-notes",
      headline: "View documents side by side",
      excerpt: "Users can now open two documents side by side and compare their contents in a single window. The new view highlights differences in the text.",
    };
    const probe = await summarizeCandidates([sample], { items: [] }, async (...args) => {
      const response = await infer(...args);
      console.log("Synthetic example only", JSON.stringify(response).slice(0, 760));
      return response;
    });
    if (!probe.items.length) throw new Error("Korean feature and physician use-case validation failed");
    console.log("Korean summary and physician example OK (test only, never published)");
  }
  const { items, failed } = await summarizeCandidates(data.items, previous, infer);
  const unavailable = [...new Set([...data.unavailable, ...failed])];
  const change = { date: data.date, base: previous.checkedAt, unavailable, items };
  mergeDaily(previous, change, new Date());
  await writeFile(patch, JSON.stringify(change));
  console.log("New summaries", items.length, "retry", unavailable);
  if (unavailable.length) console.log("::warning::Incomplete sources will be retried on the next run");
} else if (mode === "publish") {
  // 쓰기 권한이 있는 작업에서는 저장소의 검증 코드만 실행한다. 수집기의 원문·모델 파일은 전달하지 않는다.
  const incoming = JSON.parse(await readFile(patch, "utf8"));
  const next = mergeDaily(previous, incoming, new Date());
  await writeFile(target, JSON.stringify(next, null, 2) + "\n");
  console.log("Verified", today, next.items.length, "summaries");
} else {
  throw new Error("Expected collect, write or publish");
}
