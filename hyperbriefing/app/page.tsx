import { Fragment, Suspense } from "react";
import { cacheLife } from "next/cache";
import { connection } from "next/server";
import { BriefingFooter, BriefingHeader } from "@/components/briefing-frame";
import { AnonymousPollCard } from "@/components/anonymous-poll-card";
import { DailyQuoteSection, NoticeSection, WeatherSection } from "@/components/briefing-sections";
import { kstNow } from "@/lib/kst";
import { getTodayMovieQuote, getTodayQuote } from "@/lib/quotes";
import { getWeeklyWeather } from "@/lib/weather";
import { NewsCard } from "../components/news-card";
import { PracticeCard } from "../components/practice-card";
import { LocalLlmCard } from "../components/local-llm-card";
import { TermCard } from "../components/term-card";
import { UpdatesCard } from "../components/updates-card";
import { dailyTermIndex } from "../lib/glossary";
import { hyperbriefingPollEndpoint, readControl, readNotice } from "../lib/publication";
import type { Control } from "../lib/ai-updates";
import { getAiNews } from "../lib/ai-news";

async function LatestNews() {
  "use cache";
  const articles = await getAiNews();
  cacheLife(articles.length
    ? { stale: 60, revalidate: 600, expire: 900 }
    : { stale: 0, revalidate: 30, expire: 60 });
  return <NewsCard articles={articles} checkedAt={new Date().toISOString()} />;
}

// 날짜를 캐시 키에 포함해 한국 자정 이후에도 어제의 ‘오늘’ 예보를 재사용하지 않는다.
async function Forecast({ date }: { date: string }) {
  "use cache";
  const rows = await getWeeklyWeather("no-store");
  const weather = rows?.filter((row) => row.date >= date);
  cacheLife(weather?.length
    ? { stale: 60, revalidate: 1800, expire: 3600 }
    : { stale: 0, revalidate: 60, expire: 120 });
  return <WeatherSection weather={weather?.length ? weather : null} />;
}

function Pending({ children }: { children: React.ReactNode }) {
  return <p role="status" className="mb-5 rounded-2xl bg-white p-5 text-sm text-slate-500 shadow-sm">{children}</p>;
}

async function PublishedNotice({ control }: { control: Control }) {
  const notice = await readNotice(control);
  return notice ? <NoticeSection notice={notice} /> : null;
}

async function ManagedSections({ today }: { today: Date }) {
  const date = today.toISOString().slice(0, 10);
  const control = await readControl();
  if (!control) return <Pending>브리핑 설정을 읽지 못했습니다. 잠시 후 새로고침해 주세요.</Pending>;
  const cards = {
    quote: <DailyQuoteSection quote={getTodayQuote(today)} movieQuote={getTodayMovieQuote(today)} />,
    weather: <Suspense fallback={<Pending>이번 주 서울 날씨를 확인하고 있습니다.</Pending>}>
      <Forecast date={date} />
    </Suspense>,
    news: <Suspense fallback={<Pending>AI 소식을 불러오고 있습니다.</Pending>}>
      <LatestNews />
    </Suspense>,
    updates: <Suspense fallback={<Pending>공식 업데이트를 확인하고 있습니다.</Pending>}>
      <UpdatesCard today={date} control={control} />
    </Suspense>,
    practice: <PracticeCard today={today} />,
    term: <TermCard dailyIndex={dailyTermIndex(today)} />,
    lab: <LocalLlmCard weekday={today.getUTCDay()} />,
    notice: <Suspense fallback={null}><PublishedNotice control={control} /></Suspense>,
    poll: <AnonymousPollCard endpoint={hyperbriefingPollEndpoint()} />,
  };
  return (
    <>
      {control.sections.filter(section => section.enabled).map(({ key }) => (
        <Fragment key={date + key}>{cards[key]}</Fragment>
      ))}
    </>
  );
}

async function Edition() {
  await connection();
  const today = kstNow();
  return (
    <>
      <BriefingHeader today={today} title="하이퍼닥터 데일리브리핑" logo="/hyperbriefing-logo.png" />
      <Suspense fallback={<Pending>오늘의 코너를 준비하고 있습니다.</Pending>}>
        <ManagedSections today={today} />
      </Suspense>
      <BriefingFooter today={today} name="하이퍼브리핑" />
    </>
  );
}

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pt-8 pb-16">
      <Suspense fallback={<Pending>오늘의 하이퍼브리핑을 준비하고 있습니다.</Pending>}>
        <Edition />
      </Suspense>
    </main>
  );
}
