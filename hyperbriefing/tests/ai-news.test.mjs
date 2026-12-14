import assert from "node:assert/strict";
import test from "node:test";
import { getAiNews } from "../lib/ai-news.ts";

const now = Date.parse("2026-12-14T17:00:00+09:00");

function item(title, id, date = "2026-12-14 15:30:00") {
  const link = id.includes(":") ? id : "https://www.aitimes.com/news/" + id;
  return `<item><title><![CDATA[${title}]]></title><link>${link}</link><pubDate>${date}</pubDate></item>`;
}

function useFeed(t, items) {
  t.mock.method(Date, "now", () => now);
  t.mock.method(globalThis, "fetch", async (url) => {
    if (url.includes("etnews.com")) return new Response("broken XML");
    if (url.includes("yna.co.kr")) throw new Error("network unavailable");
    if (!url.includes("www.aitimes.com")) return new Response("", { status: 503 });
    return new Response(`<rss version="2.0"><channel>${items.join("")}</channel></rss>`);
  });
}

test("partial outages, Korean local timestamps and matching articles only", async (t) => {
  useFeed(t, [
    item("KAIST 입학 발표", "1"),
    item("고병원성 AI 발생", "2"),
    item("생성형 AI <b>의료</b> 도입", "3"),
    item("AI 뉴스", "javascript:alert(1)"),
    item("AI 소식", "https://www.aitimes.com.example.org/"),
    item("AI 컴퓨팅", "https://user@www.aitimes.com/"),
    item("AI 다음 주 소식", "4", "2026-12-14 17:00:01"),
    item("인공지능 지난 소식", "5", "2026-12-07 16:59:59"),
    item("LLM 날짜 없음", "6", "not a date"),
  ]);
  assert.deepEqual(await getAiNews(), [{
    title: "생성형 AI 의료 도입",
    source: "AI타임스",
    publishedAt: "2026-12-14T06:30:00.000Z",
    link: "https://www.aitimes.com/news/3",
  }]);
});

test("deduplicate title updates and tracking links, sort by actual instant", async (t) => {
  useFeed(t, [
    item("[속보] AI 모델 출시", "1"),
    item("챗GPT 업데이트", "2?utm_source=test#fragment"),
    item("AI 모델 출시(종합)", "3", "Mon, 14 Dec 2026 16:00:00 +0900"),
    item("AI 새 기능", "2", "Mon, 14 Dec 2026 06:00:00 GMT"),
  ]);
  const rows = await getAiNews();
  assert.deepEqual(rows.map((r) => r.title), ["AI 모델 출시(종합)", "챗GPT 업데이트"]);
  assert.equal(rows[1].link, "https://www.aitimes.com/news/2");
});

test("reserve space for fresh clinical news and keep the list to eight", async (t) => {
  useFeed(t, [
    item("병원 AI 가이드", "101", "2026-12-14 10:00:00"),
    item("의료 AI 실습", "102", "2026-12-14 11:00:00"),
    ...Array.from({ length: 10 }, (_, i) => item("인공지능 소식 " + i, String(i))),
  ]);
  const rows = await getAiNews();
  assert.equal(rows.length, 8);
  assert.deepEqual(rows.slice(-2).map((r) => r.title), ["의료 AI 실습", "병원 AI 가이드"]);
});

test("no usable feeds yields an empty list without fabricated links", async (t) => {
  useFeed(t, []);
  assert.deepEqual(await getAiNews(), []);
});
