import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { getAiUpdates, mergeDaily, parseDigest, parseControl, koreanDate, sevenDayWindow } from "../lib/ai-updates.ts";
import { collectCandidates } from "../lib/collect-releases.ts";

const load = name => JSON.parse(readFileSync(new URL("../content/" + name + ".json", import.meta.url), "utf8"));
const control = parseControl(load("control"));
const now = new Date("2026-12-14T21:00:00.000Z");
const original = {
  id: "demo", product: "Claude", date: "2026-12-13", source: "https://claude.com/changelog/test",
  headline: "공식 변경 사항", feature: "예약 형식이 바뀝니다.", application: "가상 일정으로 동작을 확인하세요.",
};
const previous = parseDigest({ version: 1, checkedAt: "2026-12-14T03:00:00.000Z", unavailable: [], items: [original] });
const next = { ...original, id: "new-demo", date: "2026-12-15", headline: "두 번째 변경" };
const patch = { date: "2026-12-15", base: previous.checkedAt, unavailable: [], items: [next] };

test("배포 파일을 읽고 한국 자정과 연·월·윤년 경계를 처리한다", () => {
  parseDigest(load("digest"));
  assert.equal(koreanDate(now), "2026-12-15");
  assert.equal(koreanDate(new Date("2026-12-14T14:59:00Z")), "2026-12-14");
  assert.deepEqual(sevenDayWindow("2027-01-03"), { start: "2026-12-28", end: "2027-01-03" });
  assert.equal(sevenDayWindow("2028-03-01").start, "2028-02-24");
});

test("같은 기능은 한 번만 반영하고 정정 이후에도 수동 편집이나 숨김을 우선한다", () => {
  const updated = mergeDaily(previous, { ...patch, items: [next, { ...original, headline: "정정된 한국어 제목" }] }, now);
  const change = { headline: "편집한 제목", feature: "다른 주요 기능", application: "가상 예시", hidden: false };
  const settings = parseControl({ ...control, overrides: { demo: change, "new-demo": { ...change, hidden: true } } });
  const result = getAiUpdates("2026-12-15", updated, settings);
  assert.deepEqual(result.updates.map(i => [i.headline, i.daysAgo]), [["편집한 제목", 2]]);
  assert.equal(updated.items[1].headline, "정정된 한국어 제목");
  assert.deepEqual(getAiUpdates("2026-12-15", updated, { ...control, overrides: {} }).updates.map(i => i.daysAgo), [0, 2]);
  assert.equal(getAiUpdates("2026-12-22", updated, control).updates.length, 0);
  assert.throws(() => mergeDaily(updated, patch, now), /직전 수집/);
});

test("공식 출처와 한국어 요약, 날짜 및 식별자가 유효한 경우에만 갱신한다", () => {
  for (const change of [
    { source: "https://claude.com.evil.example.org/" }, { source: "http://claude.com/" },
    { source: "https://blog.google/" }, { application: "see the post" }, { feature: "" },
    { date: "2026-12-16" }, { date: "2026-12-08" }, { id: "demo" }, { id: "constructor" },
  ]) assert.throws(() => mergeDaily(previous, { ...patch, items: [{ ...next, ...change }] }, now));
  assert.throws(() => mergeDaily(previous, { ...patch, items: [next, { ...next, id: "another" }] }, now));
  assert.throws(() => parseControl({ ...control, sections: control.sections.slice(1) }));
});

test("일부 수집 장애와 신규 발표가 없는 날에는 기존 내용을 보존하고 전체 장애는 저장을 중지한다", () => {
  const result = mergeDaily(previous, { ...patch, items: [], unavailable: ["Gemini"] }, now);
  assert.deepEqual(result.items, [original]);
  assert.deepEqual(result.unavailable, ["Gemini"]);
  assert.throws(() => mergeDaily(previous, { ...patch, unavailable: ["Claude","ChatGPT","Gemini"] }, now));
});

test("발표 후보만 수집하며 D-6 이전, 중복, 미래, 외부 링크를 제외한다", async t => {
  const base = "https://blog.google/innovation-and-ai/products/gemini-app/";
  t.mock.method(Date, "now", () => Date.parse("2027-01-03T12:00:00Z"));
  const post = (title, date, url) =>
    "<item><title>" + title + "</title><pubDate>" + date + "</pubDate><link>" + url + "</link></item>";
  t.mock.method(globalThis, "fetch", async url => {
    if (url.startsWith("https://help.openai.com/")) return new Response(
      "<h1>January 4, 2027</h1><h2>Future</h2><h1>January 3, 2027</h1>" +
      "<h2><b>Video &amp; audio</b></h2><h2>Video &amp; audio</h2><h2>Captions</h2>" +
      "<h1>December 27, 2026</h1><h2>Old</h2>"
    );
    if (url.startsWith("https://claude.com/")) return new Response(
      '<article><div><span class="date">Jan 2, 2027</span><h2><a href="/changelog/test">Editor</a></h2></div></article>'
    );
    return new Response('<rss version="2.0"><channel>' +
      post("Research", "Mon, 28 Dec 2026 10:00:00 GMT", base + "demo/") +
      post("External", "Mon, 28 Dec 2026 10:00:00 GMT", "https://blog.google.example.org/feed") +
      post("Later", "Sun, 03 Jan 2027 13:00:00 GMT", base + "unreleased/") +
      "</channel></rss>");
  });
  const result = await collectCandidates("2026-12-28","2027-01-03");
  assert.deepEqual(result.unavailable, []);
  assert.deepEqual(result.items.map(x => x.headline), ["Video & audio", "Captions", "Editor", "Research"]);
  assert.equal(result.items[2].source, "https://claude.com/changelog/test");
});
