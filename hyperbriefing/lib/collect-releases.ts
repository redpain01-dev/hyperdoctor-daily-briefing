import Parser from "rss-parser";

type Product = "ChatGPT" | "Claude" | "Gemini";

type Release = {
  product: Product;
  date: string;
  headline: string;
  source: string;
  excerpt?: string;
};

const chatgpt = "https://help.openai.com/en/articles/6825453-chatgpt-release-notes";
const claude = "https://claude.com/changelog";
const google = "https://blog.google/innovation-and-ai/products/gemini-app/";
const studio = "https://aistudio.google.com/docs/changelog";
const maxExcerpt = 1300;

function contentOnly(html: string) {
  return html.replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|nav|footer|aside|form|svg|iframe|template|button)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ");
}

function clean(raw: string) {
  return contentOnly(raw).replace(/<\/?(?:div|p|br|li|h[1-6]|hr|section|td)\b[^>]*>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&#(x[\da-f]+|\d+);/gi, (entity, code: string) => {
      const value = Number(code.toLowerCase().startsWith("x") ? "0" + code : code);
      return value > 0 && value <= 0x10ffff ? String.fromCodePoint(value) : entity;
    })
    .replace(/&apos;/gi, "'").replace(/&quot;/gi, '"').replace(/&nbsp;/gi, " ")
    .replace(/&(?:ndash|mdash);/gi, "–").replace(/&amp;/gi, "&")
    .replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "").replace(/\s+/g, " ").trim();
}

function excerpt(body: string) {
  const text = clean(body);
  return text.length > maxExcerpt ? text.slice(0, maxExcerpt - 1).trimEnd() + "…" : text;
}

function dateLabel(raw: string) {
  if (!/^[A-Za-z]{3,9} \d{1,2}, \d{4}$/.test(raw)) return "";
  const time = Date.parse(raw + " 00:00:00 GMT");
  return Number.isFinite(time) ? new Date(time).toISOString().slice(0, 10) : "";
}

async function read(url: string) {
  // 요청 주소는 고정된 목록 또는 검증된 공식 경로만 사용한다. 이동 응답을 따라가지 않는다.
  const response = await fetch(url, {
    cache: "no-store", signal: AbortSignal.timeout(6000), redirect: "error",
    headers: { "Accept-Language": "en", ...(url === studio && { Accept: "text/markdown" }) },
  });
  if (!response.ok || response.redirected || (response.url && response.url !== url)) {
    throw new Error("Update source unavailable");
  }
  return response.text();
}

async function chatgptReleases(): Promise<Release[]> {
  const html = contentOnly(await read(chatgpt));
  let date = "";
  const items: Release[] = [];
  const headings = [...html.matchAll(/<h([12])\b[^>]*>([\s\S]*?)<\/h\1>/gi)];
  for (const [index, match] of headings.entries()) {
    const title = clean(match[2]);
    if (match[1] === "1") date = dateLabel(title);
    else if (date && title) {
      const body = html.slice(match.index + match[0].length, headings[index + 1]?.index);
      const text = excerpt(body.split(/<\/(?:article|main)>/i, 1)[0]);
      items.push({ product: "ChatGPT", date, headline: title, source: chatgpt, ...(text && { excerpt: text }) });
    }
  }
  return items;
}

// Claude RSS에 문서 이전일이 표시되는 경우가 있어 변경 기록 본문의 날짜를 읽는다.
async function claudeReleases(): Promise<Release[]> {
  const html = contentOnly(await read(claude));
  const items: Release[] = [];
  for (const [article] of html.matchAll(/<article\b[^>]*>[\s\S]*?<\/article>/gi)) {
    const [, rawDate, slug, title] = article.match(/<span[^>]*>([^<]+)<\/span>\s*<h2[^>]*>\s*<a[^>]*\shref=["']\/changelog\/([\w-]+)["'][^>]*>([\s\S]*?)<\/a>/i) ?? [];
    const date = rawDate && dateLabel(rawDate.trim());
    if (!date || !clean(title)) continue;
    const text = excerpt(article.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i)?.[1] || "");
    items.push({ product: "Claude", date, headline: clean(title), source: claude + "/" + slug, ...(text && { excerpt: text }) });
  }
  return items;
}

async function geminiReleases(): Promise<Release[]> {
  const { items } = await new Parser().parseString(await read(google + "rss/"));
  const now = Date.now();
  return items.flatMap((item): Release[] => {
    const time = Date.parse(item.isoDate ?? item.pubDate ?? "");
    if (!item.title || !item.link || !Number.isFinite(time) || time > now || !clean(item.title)) return [];
    if (!item.link.startsWith(google) || !/^[\w-]+\/?$/.test(item.link.slice(google.length))) return [];
    const text = excerpt(item["content:encoded"] || item.content || item.contentSnippet || "");
    return [{ product: "Gemini", date: new Date(time).toISOString().slice(0, 10), headline: clean(item.title),
      source: item.link, ...(text && { excerpt: text }) }];
  });
}

function markdownText(text: string) {
  return text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[\x60*]/g, "");
}

// AI Studio는 날짜별 마크다운을 제공한다. 들여쓴 하위 목록은 해당 기능의 설명에 포함한다.
async function studioReleases(): Promise<Release[]> {
  const markdown = contentOnly(await read(studio)).replace(/\r\n/g, "\n");
  const items: Release[] = [];
  for (const section of markdown.split(/^##\s+/m).slice(1)) {
    const [, title, anchor] = section.match(/^([A-Za-z]+ \d{1,2}, \d{4})(?:[ \t]+\{%\s*id="([\d-]+)"\s*%\})?[ \t]*\n/) ?? [];
    const date = title && dateLabel(title);
    if (!date) continue;
    const source = studio + "#" + (anchor || date.slice(5) + "-" + date.slice(0, 4));
    for (const bullet of section.split(/^[-*][ \t]+/m).slice(1)) {
      const [, name, body] = bullet.match(/^\*\*([\s\S]*?)\*\*\s*[:–-]?\s*([\s\S]*)/) ?? [];
      if (!name) continue;
      const headline = clean(markdownText(name)).replace(/:$/, "");
      const text = excerpt(markdownText(body));
      if (headline) items.push({ product: "Gemini", date, headline, source, ...(text && { excerpt: text }) });
    }
  }
  return items;
}

// 날짜·중복 필터 뒤 상세 본문을 보강한다. 오류가 난 글은 목록에서 얻은 짧은 설명을 유지한다.
async function enrich(item: Release) {
  const html = contentOnly(await read(item.source));
  const article = html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1] ?? "";
  const paragraphs = item.product === "Claude"
    ? article
    : [...html.matchAll(/<uni-article-paragraph\b[^>]*>([\s\S]*?)<\/uni-article-paragraph>/gi)]
      .map(match => match[1]).join(" ") || article;
  const text = excerpt(paragraphs);
  if (!text) return;
  if (item.product === "Claude" && item.excerpt && !text.includes(item.excerpt)) {
    item.excerpt = excerpt(item.excerpt + " " + text);
  } else if (text.length > (item.excerpt?.length ?? 0)) item.excerpt = text;
}

// 후보 원문은 요약 작업에만 전달하며 독자 화면에 직접 노출하지 않는다.
export async function collectCandidates(start: string, today: string, { includeApi = false } = {}) {
  const batches = await Promise.allSettled([
    chatgptReleases(), claudeReleases(), geminiReleases(), ...(includeApi ? [studioReleases()] : []),
  ]);
  const services = ["ChatGPT", "Claude", "Gemini"] as const;
  const missing = (batch: PromiseSettledResult<Release[]>) => batch.status === "rejected" || !batch.value.length;
  const unavailable = services.filter((_, i) => missing(batches[i]) && !(i === 2 && batches[3] && !missing(batches[3])));
  const candidates = batches.flatMap(batch => batch.status === "fulfilled" ? batch.value : []);
  const seen = new Set<string>();
  const items = candidates.filter(item => {
    const key = [item.product, item.date, item.headline.toLowerCase()].join("|");
    if (item.date < start || item.date > today || seen.has(key)) return false;
    seen.add(key);
    return true;
  }).sort((a, b) => b.date.localeCompare(a.date));
  const details = [
    ...items.filter(item => item.product === "Claude").slice(0, 8),
    ...items.filter(item => item.source.startsWith(google) && (!item.excerpt || item.excerpt.length < 500)).slice(0, 4),
  ];
  await Promise.allSettled(details.map(enrich));
  return { items, unavailable };
}
