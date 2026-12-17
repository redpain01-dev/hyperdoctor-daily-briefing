import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parseControl } from "../lib/ai-updates.ts";
import { hyperbriefingPollEndpoint, managedNotice, noticeImageResponse, readNotice } from "../lib/publication.ts";

const control = parseControl(JSON.parse(readFileSync(new URL("../content/control.json", import.meta.url), "utf8")));
const legacy = ["lab", "weather", "practice", "term", "updates", "news"]
  .map(key => ({ key, enabled: key !== "weather" }));

test("기존 6개 편성의 순서와 숨김을 유지하고 9개 코너를 독립적으로 조절한다", () => {
  const { sections } = parseControl({ ...control, sections: legacy });
  assert.deepEqual(sections, [
    { key: "quote", enabled: true }, ...legacy, { key: "notice", enabled: true }, { key: "poll", enabled: true },
  ]);
  const edited = sections.toReversed().map(row => ({ ...row, enabled: row.key !== "notice" }));
  assert.deepEqual(parseControl({ ...control, sections: edited }).sections, edited);
  for (const invalid of [sections.slice(1), sections.slice(0, 6), [...legacy.slice(1), legacy[1]],
    [...sections.slice(0, -1), sections[0]], [...sections.slice(1), { key: "constructor", enabled: true }]]) {
    assert.throws(() => parseControl({ ...control, sections: invalid }));
  }
});

const filename = "2026-12-17T08-19-24-264Z-img_id.webp";
const image = {
  id: "img_id", type: "image", src: "/briefing-assets/notices/hyperbriefing/" + filename,
  alt: "샘플 그림", width: 400, height: 300,
};
const notice = {
  schemaVersion: 1, title: "하이퍼 공지", enabled: false,
  blocks: [{ type: "paragraph", children: [{ text: "읽어보기", marks: [{ type: "link", href: "https://example.com/" }] }] }, image],
  cta: { label: "더 보기", url: "https://example.com/", targetId: "notice-primary-cta" },
};

function useMockRepository(t, getResponse) {
  t.mock.property(process, "env", { ...process.env, HYPERBRIEFING_STORAGE: "github" });
  return t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(options.redirect, "error");
    return getResponse(url);
  });
}

test("구조화 공지와 숨김을 우선하고 파일이 없을 때만 기존 공지를 보여 준다", async t => {
  let response = Response.json(notice);
  useMockRepository(t, url => {
    assert.match(url, /\/hyperbriefing\/content\/notice\.json$/);
    return response;
  });
  assert.deepEqual(await readNotice(control), notice);
  response = new Response(null, { status: 404 });
  assert.deepEqual(await readNotice(control), managedNotice(control));
  t.mock.method(console, "error", () => {});
  for (response of [new Response(null, { status: 500 }), new Response("{invalid"),
    Response.json({ ...notice, blocks: [{ ...image, src: "/briefing-assets/notices/clinic.webp" }] }),
    Response.json({ ...notice, cta: { ...notice.cta, url: "javascript:bad" } })]) {
    assert.equal(await readNotice(control), null);
  }
});

test("하이퍼브리핑 전용 WebP 파일만 제공한다", async t => {
  const fetch = useMockRepository(t, url => {
    assert.ok(url.endsWith("/hyperbriefing/content" + image.src));
    return new Response("RIFF0000WEBPdemo");
  });
  for (const name of ["../" + filename, "/bad.webp", "bad.png", "bad%2fpath.webp", "test.webp?other"]) {
    assert.equal((await noticeImageResponse(name)).status, 404);
  }
  assert.equal(fetch.mock.callCount(), 0);
  const response = await noticeImageResponse(filename);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "image/webp");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
});

test("서버 배포와 로컬 미리보기에서 투표 채널이 고정된다", t => {
  t.mock.property(process, "env", { ...process.env, VERCEL: "0", HYPERBRIEFING_POLL_ORIGIN: "http://127.0.0.1:3000" });
  assert.equal(hyperbriefingPollEndpoint(), "http://127.0.0.1:3000/api/public/poll?channel=hyperbriefing");
  process.env.VERCEL = "1";
  assert.equal(hyperbriefingPollEndpoint(), "https://briefing-admin.hyperdoctor.app/api/public/poll?channel=hyperbriefing");
});
