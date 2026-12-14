import assert from "node:assert/strict";
import test from "node:test";
import { getPracticeArchive, getDailyPractice } from "../lib/practice.ts";
import { dailyTermIndex, terms } from "../lib/glossary.ts";

test("처음부터 실습 전체를 제공하되 미래 편성에 과거 날짜를 붙이지 않는다", () => {
  const today = new Date("2026-12-14T10:00:00Z");
  const archive = getPracticeArchive(today);
  assert.equal(new Set(archive.map(p => p.id)).size, 32);
  assert.ok(archive.find(item => item.id === "appointment-proposal" && item.prompt.includes("근무표")));
  assert.equal(archive[0].date, "2026-12-14");
  assert.equal(archive[0].id, getDailyPractice(today).id);
  assert.ok(archive.slice(1).every(p => !p.date));
  assert.ok(archive.every(p => /^[a-z-]+$/.test(p.id)));
});

test("18일이 지나도 예문별로 최근 날짜와 고정 저장 ID를 유지한다", () => {
  const archive = getPracticeArchive(new Date("2027-01-01T00:00:00Z")).filter(item => item.date);
  assert.equal(archive.length, 18);
  assert.equal(archive[0].date, "2027-01-01");
  assert.equal(archive[0].id, getDailyPractice(new Date("2026-12-14")).id);
  assert.equal(archive.at(-1).date, "2026-12-15");
  for (const item of archive) assert.equal(item.prompt, getDailyPractice(new Date(item.date)).prompt);
});

test("용어는 한국 날짜에 맞춰 매일 바뀌며 예시와 출처가 있다", () => {
  const order = Array.from({ length: 14 }, (_, i) => dailyTermIndex(new Date(Date.UTC(2026, 11, 14 + i))));
  assert.equal(new Set(order).size, 14);
  assert.equal(dailyTermIndex(new Date("2026-12-14T23:59:59Z")), 0);
  for (const i of order) {
    assert.ok(terms[i].definition && terms[i].example);
    assert.equal(new URL(terms[i].source).protocol, "https:");
  }
});
