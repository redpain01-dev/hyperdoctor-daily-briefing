import Parser from "rss-parser";

export type AiArticle = {
  title: string;
  link: string;
  source: string;
  publishedAt: string;
};

const feeds = [
  { source: "AI타임스", url: "https://www.aitimes.com/rss/allArticle.xml" },
  { source: "연합뉴스", url: "https://www.yna.co.kr/rss/industry.xml" },
  { source: "전자신문", url: "https://rss.etnews.com/Section901.xml", host: "www.etnews.com" },
  { source: "한국경제", url: "https://www.hankyung.com/feed/it" },
  { source: "매일경제", url: "https://www.mk.co.kr/rss/50700001/" },
  { source: "IT조선", url: "https://it.chosun.com/rss/allArticle.xml" },
];
const day = 86_400_000;
const aiTopic = /인공\s*지능|거대\s*언어\s*모델|생성형|머신러닝|딥러닝|챗봇|제미나이|앤트로픽|바이브\s*코딩|\b(?:AI|OpenAI|LLMs?|ChatGPT|GPT|Claude|Gemini|Copilot)\b/i;
const avianFlu = /고병원성|조류\s*(?:독감|인플루엔자)|살처분|가금농장/;
const physicianTopics = /의료|진료|병원|의사|헬스케어|의약|신약|제약|바이브\s*코딩|영상\s*생성|로컬\s*(?:AI|LLM)/i;

// AI타임스와 IT조선은 UTC 오프셋이 없는 한국 시각을 제공한다.
function publishedTime(value: string) {
  const local = /^(\d{4}-\d\d-\d\d)[ T](\d\d:\d\d:\d\d)$/.exec(value);
  return Date.parse(local ? local[1] + "T" + local[2] + "+09:00" : value);
}

function articleUrl(link: string, host: string) {
  if (!URL.canParse(link)) return null;
  const url = new URL(link);
  if (url.protocol !== "https:" || url.host !== host || url.username || url.password) return null;
  url.hash = "";
  for (const key of Array.from(url.searchParams.keys())) {
    if (/^utm_/i.test(key)) url.searchParams.delete(key);
  }
  return url.href;
}

async function readFeed(feed: (typeof feeds)[number], now: number): Promise<AiArticle[]> {
  const response = await fetch(feed.url, {
    cache: "no-store",
    signal: AbortSignal.timeout(4_000),
  });
  if (!response.ok) throw new Error("RSS HTTP " + response.status);
  const { items } = await new Parser().parseString(await response.text());
  const host = feed.host ?? new URL(feed.url).host;
  const articles: AiArticle[] = [];
  for (const item of items) {
    const title = item.title?.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
    if (!title || !aiTopic.test(title) || avianFlu.test(title)) continue;
    const time = publishedTime(item.pubDate ?? item.isoDate ?? "");
    if (!Number.isFinite(time) || time > now || time < now - 7 * day) continue;
    const link = articleUrl(item.link ?? "", host);
    if (link) articles.push({ title, link, source: feed.source, publishedAt: new Date(time).toISOString() });
  }
  return articles;
}

export async function getAiNews(): Promise<AiArticle[]> {
  const now = Date.now();
  const results = await Promise.allSettled(feeds.map((feed) => readFeed(feed, now)));
  const articles = results.flatMap((result) => result.status === "fulfilled" ? result.value : []);
  articles.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  const seen = new Set<string>();
  const unique = articles.filter(({ title, link }) => {
    const key = title.replace(/^\[속보\]|\(종합\d*보?\)$/g, "").toLowerCase().replace(/[^가-힣a-z0-9]/g, "");
    if (!key || seen.has(link) || seen.has(key)) return false;
    seen.add(link);
    seen.add(key);
    return true;
  });

  // 지난 24시간의 진료·제작 관련 뉴스 두 건까지 포함하되, 화면에는 모두 최신순으로 보낸다.
  const selected = new Set(unique.filter(({ title, publishedAt }) =>
    physicianTopics.test(title) && Date.parse(publishedAt) >= now - day
  ).slice(0, 2));
  for (const article of unique) {
    if (selected.size >= 8) break;
    selected.add(article);
  }
  return unique.filter((article) => selected.has(article));
}
