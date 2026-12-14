import assert from "node:assert/strict";
import test from "node:test";
import { getDailyPractice } from "../lib/practice.ts";

test("실습은 한국 날짜가 넘어갈 때 바뀌며 발행 첫날과 전날에도 선택할 수 있다", () => {
  // kstNow와 같은 방식으로 현지 날짜를 UTC 필드에 담는다.
  const before = new Date("2026-12-13T23:59:59.999Z");
  const start = new Date("2026-12-14T00:00:00.000Z");
  const end = new Date("2026-12-14T23:59:59.999Z");
  const after = new Date("2026-12-15T00:00:00.000Z");
  assert.match(getDailyPractice(start).title, /외래 메모/);
  assert.deepEqual(getDailyPractice(start), getDailyPractice(end));
  assert.notEqual(getDailyPractice(before).title, getDailyPractice(start).title);
  assert.notEqual(getDailyPractice(after).title, getDailyPractice(end).title);
});

test("18일 동안 네 분야의 서로 다른 실무 과제와 빈 양식, 검토 기준을 제공한다", () => {
  const issues = Array.from({ length: 18 }, (_, i) =>
    getDailyPractice(new Date(Date.UTC(2026, 11, 14 + i))),
  );
  assert.equal(new Set(issues.map((item) => item.title)).size, 18);
  assert.equal(new Set(issues.map((item) => item.prompt)).size, 18);
  assert.equal(new Set(issues.map((item) => item.topic)).size, 4);
  for (const { prompt, instruction, check, minutes, situation, sample, output, template } of issues) {
    assert.equal(template.split("{{input}}").length, 2);
    assert.equal(prompt, template.replace("{{input}}", sample));
    assert.ok(situation.length >= 25 && sample.length >= 25 && output.length >= 25);
    assert.ok(!prompt.includes("{{input}}"));
    assert.ok(prompt.trim() && instruction.trim() && check.trim() && minutes > 0);
  }
});
