import { koreanDate, type Control } from "../lib/ai-updates";
import { readUpdates } from "../lib/publication";
import { WeeklyUpdates } from "./weekly-updates";

export async function UpdatesCard({ today, control }: { today: string; control: Control }) {
  const result = await readUpdates(today, control);
  if (!result) return <p role="status" className="mb-5 rounded-2xl bg-white p-5 text-sm text-slate-600">AI 업데이트를 읽지 못했습니다. 잠시 후 다시 확인해 주세요.</p>;
  const { updates, start, unavailable, checkedAt } = result;
  const last = new Date(checkedAt);
  const kstTime = new Date(last.getTime() + 9 * 3600000).toISOString().slice(11, 16);
  return (
    <section aria-labelledby="updates-heading" className="mb-5 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <h2 id="updates-heading" className="text-sm font-semibold text-slate-700">🔔 AI 업데이트 소식</h2>
        <span className="text-xs font-medium text-teal-800">최근 7일 · {updates.length}건</span>
      </div>
      <p className="mt-1 text-xs text-slate-500">
        발표일 {start.slice(5).replace("-", ".")} ~ {today.slice(5).replace("-", ".")} · <time dateTime={checkedAt}>{koreanDate(last).slice(5).replace("-", ".")} {kstTime} 확인</time>
      </p>
      {updates.length > 0 ? (
        <WeeklyUpdates key={checkedAt} items={updates} />
      ) : (
        <p className="mt-4 text-sm text-slate-600">최근 7일에 확인된 공식 발표가 없습니다.</p>
      )}
      {unavailable.length > 0 && (
        <p className="mt-2 text-xs leading-relaxed text-slate-500">
          {unavailable.join(" · ")} 발표 일부를 확인하지 못했습니다. 확인한 항목만 표시합니다.
        </p>
      )}
    </section>
  );
}
