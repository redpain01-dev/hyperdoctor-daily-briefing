import assert from "node:assert/strict";
import test from "node:test";
import { kvBytesPerToken, kvGiB, lessons } from "../lib/local-llm.ts";

test("GQA의 KV 헤드 수를 적용하고 입력 길이와 독립 요청 수를 곱한다", () => {
  assert.equal(kvBytesPerToken, 144 * 1024);
  assert.equal(kvGiB(4096, 1), 0.5625);
  assert.equal(kvGiB(4096, 2), kvGiB(8192, 1));
  assert.equal(kvGiB(8192, 1), 1.125);
  assert.equal(kvGiB(32768, 4), 18);
});

test("요일별 주제에 근거와 재현 방법, 해석을 함께 싣는다", () => {
  assert.equal(lessons.length, 7);
  assert.equal(new Set(lessons.map(item => item.topic)).size, 7);
  for (const lesson of lessons) {
    assert.ok(lesson.question && lesson.concept && lesson.experiment && lesson.interpretation);
    assert.ok(lesson.references.length > 0);
    for (const [label, url] of lesson.references) {
      assert.ok(label);
      assert.equal(new URL(url).protocol, "https:");
    }
  }
});
