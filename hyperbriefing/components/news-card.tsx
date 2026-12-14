import type { AiArticle } from "../lib/ai-news";

const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit",
  hourCycle: "h23",
});

function Headlines({ items }: { items: AiArticle[] }) {
  return (
    <ul className="divide-y divide-slate-100">
      {items.map(({ title, link, source, publishedAt }) => (
        <li key={link}>
          <a href={link} target="_blank" rel="noopener noreferrer"
            className="group block rounded-md py-3 focus-visible:outline-2 focus-visible:outline-teal-700">
            <p className="text-sm leading-snug font-medium break-keep text-slate-800 group-hover:text-blue-600">
              {title}<span className="sr-only"> (새 창)</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {source} · <time dateTime={publishedAt}>{dateFormat.format(new Date(publishedAt))}</time>
            </p>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function NewsCard({ articles, checkedAt }: { articles: AiArticle[]; checkedAt: string }) {
  const more = articles.slice(3);
  return (
    <section aria-labelledby="news-heading" className="mb-5 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <h2 id="news-heading" className="text-sm font-semibold text-slate-700">📰 AI 소식</h2>
        <time dateTime={checkedAt} className="text-[11px] text-slate-500">
          {dateFormat.format(new Date(checkedAt))} 확인
        </time>
      </div>
      {articles.length ? (
        <>
          <Headlines items={articles.slice(0, 3)} />
          {more.length > 0 && (
            <details className="group -mb-2 border-t border-slate-100">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-center gap-1 rounded-lg text-xs font-semibold text-blue-600 hover:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500 [&::-webkit-details-marker]:hidden">
                <span className="group-open:hidden">기사 {more.length}건 더 보기</span>
                <span className="hidden group-open:inline">기사 접기</span>
                <span aria-hidden="true" className="motion-safe:transition-transform group-open:rotate-180">▾</span>
              </summary>
              <Headlines items={more} />
            </details>
          )}
        </>
      ) : (
        <p className="mt-3 text-xs leading-relaxed text-slate-500">
          지금은 최신 AI 기사를 확인할 수 없습니다. 잠시 후 다시 열어 주세요.
        </p>
      )}
    </section>
  );
}
