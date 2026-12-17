// 별도로 배포되는 매니저의 src/lib/hyperbriefing/schema.ts와 같은 버전의 파일 계약이다.
export const SECTION_LABELS = {
  quote: "오늘의 한마디 · 오늘의 명대사",
  weather: "이번 주 날씨",
  news: "AI 소식",
  updates: "AI 업데이트 소식",
  practice: "오늘의 AI 활용법",
  term: "오늘의 AI 용어 한마디",
  lab: "로컬 LLM 실험실",
  notice: "방장 공지",
  poll: "익명 투표",
} as const;

export type SectionKey = keyof typeof SECTION_LABELS;
export type Product = "ChatGPT" | "Claude" | "Gemini";
export type Release = {
  id: string;
  product: Product;
  date: string;
  source: string;
  headline: string;
  feature: string;
  application: string;
};
export type Override = Pick<Release, "headline" | "feature" | "application"> & { hidden: boolean };
export type Control = {
  version: 1;
  notice: { enabled: boolean; title: string; body: string };
  sections: { key: SectionKey; enabled: boolean }[];
  overrides: Record<string, Override>;
};
export type Digest = { version: 1; checkedAt: string; unavailable: Product[]; items: Release[] };
const officialHosts: Record<Product, string[]> = {
  ChatGPT: ["help.openai.com", "openai.com"],
  Claude: ["claude.com", "www.anthropic.com"],
  Gemini: ["blog.google", "aistudio.google.com", "ai.google.dev", "support.google.com"],
};

export class HyperbriefingValidationError extends Error {}

function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new HyperbriefingValidationError(message);
}

function record(value: unknown): asserts value is Record<string, unknown> {
  check(value !== null && typeof value === "object" && !Array.isArray(value)
    && [Object.prototype, null].includes(Object.getPrototypeOf(value)), "하이퍼브리핑 데이터 형식을 확인해 주세요.");
}

function text(value: unknown, limit: number, label: string) {
  check(typeof value === "string" && value.trim().length > 0 && value.trim().length <= limit,
    label + " 항목은 1~" + limit + "자로 입력해 주세요.");
  return value.trim();
}

function releaseId(value: unknown) {
  check(typeof value === "string" && /^[a-z0-9][a-z0-9-]{0,95}$/.test(value)
    && !Object.hasOwn(Object.prototype, value), "AI 업데이트 식별자가 올바르지 않습니다.");
  return value;
}

function copy(value: Record<string, unknown>) {
  return {
    headline: text(value.headline, 120, "업데이트 제목"),
    feature: text(value.feature, 600, "주요 기능"),
    application: text(value.application, 600, "의사 활용법"),
  };
}

export function parseControl(value: unknown): Control {
  record(value);
  check(value.version === 1, "하이퍼브리핑 설정 버전을 확인해 주세요.");
  record(value.notice);
  check(typeof value.notice.enabled === "boolean", "공지 노출 설정을 확인해 주세요.");
  const notice = {
    enabled: value.notice.enabled,
    title: text(value.notice.title, 50, "공지 제목"),
    body: text(value.notice.body, 3000, "공지 본문"),
  };

  check(Array.isArray(value.sections) && (value.sections.length === 6 || value.sections.length === Object.keys(SECTION_LABELS).length),
    "하이퍼브리핑의 모든 코너를 포함해 주세요.");
  const sections = value.sections.map((section) => {
    record(section);
    check(typeof section.key === "string" && Object.hasOwn(SECTION_LABELS, section.key)
      && typeof section.enabled === "boolean", "코너 노출 설정을 확인해 주세요.");
    return { key: section.key as SectionKey, enabled: section.enabled };
  });
  check(new Set(sections.map(({ key }) => key)).size === sections.length, "코너 순서에 중복된 항목이 있습니다.");
  if (sections.length === 6) {
    // 이전 설정의 숨김·순서를 지키면서 화면에 고정돼 있던 코너만 기본 위치에 추가한다.
    check(sections.every(({ key }) => key !== "quote" && key !== "notice" && key !== "poll"),
      "하이퍼브리핑의 모든 코너를 포함해 주세요.");
    sections.unshift({ key: "quote", enabled: true });
    sections.push({ key: "notice", enabled: true }, { key: "poll", enabled: true });
  }

  record(value.overrides);
  const entries = Object.entries(value.overrides);
  check(entries.length <= 100, "AI 업데이트는 최대 100건까지 수정할 수 있습니다.");
  const overrides: Control["overrides"] = {};
  for (const [id, edit] of entries) {
    record(edit);
    check(typeof edit.hidden === "boolean", "업데이트 노출 설정을 확인해 주세요.");
    overrides[releaseId(id)] = { hidden: edit.hidden, ...copy(edit) };
  }
  return { version: 1, notice, sections, overrides };
}

function productName(value: unknown): Product {
  check(typeof value === "string" && Object.hasOwn(officialHosts, value), "지원하지 않는 AI 서비스입니다.");
  return value as Product;
}

function validDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString().slice(0, 10) === value;
}

function parseRelease(value: unknown): Release {
  record(value);
  const product = productName(value.product);
  check(typeof value.date === "string" && validDate(value.date), "AI 업데이트 발표일을 확인해 주세요.");
  check(typeof value.source === "string" && value.source.length <= 2048 && URL.canParse(value.source),
    "AI 업데이트 원문 주소를 확인해 주세요.");
  const url = new URL(value.source);
  check(url.protocol === "https:" && !url.port && !url.username && !url.password
    && officialHosts[product].includes(url.hostname), "서비스의 공식 원문 주소를 확인해 주세요.");
  return { id: releaseId(value.id), product, date: value.date, source: url.href, ...copy(value) };
}

export function parseDigest(value: unknown): Digest {
  record(value);
  check(value.version === 1 && Array.isArray(value.items) && value.items.length <= 100
    && Array.isArray(value.unavailable), "자동 수집 파일을 확인해 주세요.");
  check(typeof value.checkedAt === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(value.checkedAt)
    && validDate(value.checkedAt.slice(0, 10)) && Number.isFinite(Date.parse(value.checkedAt)), "수집 시각이 올바르지 않습니다.");
  const items = value.items.map(parseRelease);
  check(new Set(items.map(({ id }) => id)).size === items.length, "같은 AI 업데이트 식별자가 중복되었습니다.");
  return { version: 1, checkedAt: value.checkedAt, unavailable: [...new Set(value.unavailable.map(productName))], items };
}

export type WeeklyRelease = Release & { daysAgo: number };
const dayMs = 86_400_000;

export function sevenDayWindow(today: string) {
  return { start: new Date(Date.parse(today) - 6 * dayMs).toISOString().slice(0, 10), end: today };
}


export function koreanDate(now: Date) {
  return new Date(now.getTime() + 9 * 3_600_000).toISOString().slice(0, 10);
}

export function getAiUpdates(today: string, digest: Digest, control: Control) {
  const { start } = sevenDayWindow(today);
  const updates: WeeklyRelease[] = [];
  for (const item of digest.items) {
    const edit = control.overrides[item.id];
    if (item.date < start || item.date > today || edit?.hidden) continue;
    updates.push({ ...item, ...edit, daysAgo: (Date.parse(today) - Date.parse(item.date)) / dayMs });
  }
  updates.sort((a, b) => a.daysAgo - b.daysAgo);
  return { updates, start, checkedAt: digest.checkedAt, unavailable: digest.unavailable };
}

// 자동화가 만드는 것은 새 발표와 정정분뿐이다. 누락된 발표는 7일이 지날 때까지 보존한다.
export function mergeDaily(previous: Digest, incoming: unknown, now: Date): Digest {
  const today = koreanDate(now);
  const { start } = sevenDayWindow(today);
  record(incoming);
  check(incoming.date === today && incoming.base === previous.checkedAt,
    "오늘의 수집 결과와 직전 수집 시각을 확인하세요. 이미 갱신된 자료는 덮어쓰지 않습니다.");
  const batch = parseDigest({ ...incoming, version: 1, checkedAt: now.toISOString() });
  check(batch.unavailable.length < 3, "전체 수집 실패로 마지막 정상 요약을 유지합니다.");
  const byId = new Map(previous.items.filter(item => item.date >= start && item.date <= today).map(item => [item.id, item]));
  for (const item of batch.items) {
    check(item.date >= start && item.date <= today, "최근 7일 밖의 발표입니다.");
    check([item.headline, item.feature, item.application].every(value => /[가-힣]/.test(value)), "제목, 주요 기능과 의사 활용 예시를 한국어로 작성하세요.");
    check(item.application !== item.feature, "의사 활용 예시는 기능과 별도로 작성하세요.");
    const existing = previous.items.find(old => old.id === item.id);
    check(!existing || (item.product === existing.product && item.date === existing.date && item.source === existing.source),
      "기존 업데이트 식별자를 다른 발표에 사용할 수 없습니다.");
    byId.set(item.id, item);
  }
  const items = [...byId.values()].sort((a, b) => b.date.localeCompare(a.date));
  const unique = new Set(items.map(item => [item.product, item.date, item.headline.replace(/\s/g, "").toLowerCase()].join("|")));
  check(unique.size === items.length, "중복된 발표가 있습니다. 첫 수집 때의 식별자를 사용하세요.");
  return parseDigest({ ...batch, items });
}
