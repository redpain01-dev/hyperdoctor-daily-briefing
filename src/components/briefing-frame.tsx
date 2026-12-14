import Image from "next/image";

const WEEKDAY_KR = ["일", "월", "화", "수", "목", "금", "토"];

function formatToday(d: Date) {
  return `${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 (${WEEKDAY_KR[d.getUTCDay()]})`;
}

const byline = "정성웅 · 서울W내과 대표원장 · 『개원의 정석』 저자";

export function BriefingHeader({ today, title, logo }: { today: Date; title: string; logo: string }) {
  return (
    <header className="mb-6 text-center">
      <a
        href="https://hyperdoctor.app/"
        aria-label="Hyperdoctor 전체 도구 홈"
        className="mb-3 inline-flex items-center gap-2 rounded-xl text-sm font-bold text-[#2E7D6E] outline-none ring-offset-4 focus-visible:ring-2 focus-visible:ring-[#2E7D6E]"
      >
        <Image
          src={logo}
          alt=""
          aria-hidden="true"
          width={48}
          height={48}
          preload
        />
        <span>Hyperdoctor</span>
      </a>
      <p className="text-sm text-slate-500">{formatToday(today)}</p>
      <h1 className="mt-1 text-xl font-bold text-slate-900">{title}</h1>
      <p className="mt-1 text-xs text-slate-400">{byline}</p>
    </header>
  );
}

export function BriefingFooter({ today, name }: { today: Date; name: string }) {
  return (
    <footer className="text-center text-[11px] leading-relaxed text-slate-500">
      <p>{byline}</p>
      <p className="mt-1">© {today.getUTCFullYear()} {name}</p>
      <a
        href="https://hyperdoctor.app/"
        className="mt-2 inline-block font-semibold text-[#2E7D6E] underline-offset-4 hover:underline focus-visible:underline"
      >
        Hyperdoctor 전체 도구
      </a>
    </footer>
  );
}
