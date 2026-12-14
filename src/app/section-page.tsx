import { BriefingHeader, BriefingFooter } from "@/components/briefing-frame";
import { Fragment, type ReactNode } from "react";
import { HyperInvestBriefingCard } from "@/components/hyperinvest-briefing-card";
import { HyperLivePromoCard } from "@/components/hyperlive-promo-card";
import { AnonymousPollCard } from "@/components/anonymous-poll-card";
import {
  AdvertisementSection,
  ClinicalEnglishSection,
  DailyQuoteSection,
  HyperSoapSection,
  JournalSection,
  MarketSection,
  MedicalNewsSection,
  MediLogSection,
  NoticeSection,
  TaxCalendarSection,
  WeatherSection,
} from "@/components/briefing-sections";
import { getBitcoin } from "@/lib/bitcoin";
import { getDailyEnglishPhrase } from "@/lib/dailyEnglishPhrase";
import { getUsdKrw } from "@/lib/fx";
import { getKospi } from "@/lib/kospi";
import { kstNow } from "@/lib/kst";
import { getMedicalNews } from "@/lib/medNews";
import { getNasdaq } from "@/lib/nasdaq";
import { getNotice } from "@/lib/notice";
import { getMedicalJournalReview } from "@/lib/pubmedReview";
import { getTodayMovieQuote, getTodayQuote } from "@/lib/quotes";
import { getSectionConfig, type SectionId } from "@/lib/section-config";
import { getUpcomingDeadlines } from "@/lib/taxDeadlines";
import { getWeeklyWeather } from "@/lib/weather";

// 이 페이지는 정적 export로 빌드된다(GitHub Pages는 서버 런타임이 없음).
// 데이터와 코너 설정은 GitHub Actions가 사이트를 다시 빌드할 때 반영된다.

export default async function SectionPage() {
  const today = kstNow();
  const [fx, kospi, nasdaq, bitcoin, weather, news, journalReview] = await Promise.all([
    getUsdKrw(),
    getKospi(),
    getNasdaq(),
    getBitcoin(),
    getWeeklyWeather(),
    getMedicalNews(),
    getMedicalJournalReview(),
  ]);
  const deadlines = getUpcomingDeadlines(today);
  const quote = getTodayQuote(today);
  const movieQuote = getTodayMovieQuote(today);
  const dailyPhrase = getDailyEnglishPhrase(today);
  const notice = getNotice();
  const sectionConfig = getSectionConfig();

  const sectionViews: Record<SectionId, ReactNode> = {
    "daily-quote": <DailyQuoteSection quote={quote} movieQuote={movieQuote} />,
    weather: <WeatherSection weather={weather} />,
    market: <MarketSection fx={fx} kospi={kospi} nasdaq={nasdaq} bitcoin={bitcoin} />,
    medilog: <MediLogSection today={today} />,
    "tax-calendar": <TaxCalendarSection deadlines={deadlines} />,
    "medical-news": <MedicalNewsSection news={news} />,
    journal: <JournalSection journalReview={journalReview} />,
    // Keep the existing section ID so manager-published order/visibility settings remain valid.
    "clinical-english": (
      <>
        <ClinicalEnglishSection dailyPhrase={dailyPhrase} />
        <HyperInvestBriefingCard />
        <HyperLivePromoCard />
      </>
    ),
    "hyper-soap": <HyperSoapSection />,
    notice: <NoticeSection notice={notice} />,
    advertisement: <AdvertisementSection />,
  };

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pb-16 pt-8">
      <BriefingHeader today={today} title="🩺 개원의 정석 데일리 브리핑" logo="/hyperdoctor-icon-512.svg" />

      {sectionConfig.sections.map((section) => (
        <Fragment key={section.id}>
          {section.id === "advertisement" && <AnonymousPollCard />}
          {section.visible && sectionViews[section.id]}
        </Fragment>
      ))}

      <BriefingFooter today={today} name="개원의 정석 ver2.0" />
    </main>
  );
}
