import assert from "node:assert/strict";
import test from "node:test";
import { getWeeklyWeather } from "../../src/lib/weather.ts";

test("한국 자정 직후의 요일과 결측일을 실제 날짜로 구분한다", async (t) => {
  const originalKey = process.env.KMA_SERVICE_KEY;
  delete process.env.KMA_SERVICE_KEY;
  t.after(() => {
    if (originalKey !== undefined) process.env.KMA_SERVICE_KEY = originalKey;
  });
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-12-13T15:01:00Z") });
  const requested = [];
  const dates = ["2026-12-13", "2026-12-14", "2026-12-15", "2026-12-16"];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const params = new URL(url).searchParams;
    assert.equal(params.get("start_date"), "2026-12-14");
    assert.equal(params.get("end_date"), "2026-12-20");
    requested.push(options.cache);
    return Response.json({ daily: { time: dates } });
  });
  assert.deepEqual((await getWeeklyWeather()).map(day => day.label), ["오늘", "내일", "수"]);
  dates.splice(1, 1);
  assert.deepEqual((await getWeeklyWeather("no-store")).map(day => day.label), ["내일", "수"]);
  assert.deepEqual(requested, ["force-cache", "no-store"]);
});
