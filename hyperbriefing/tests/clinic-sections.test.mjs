import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import React from "react";
import * as jsx from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { createDefaultSectionConfig, parseSectionConfig } from "../../src/lib/section-config.ts";

const publishedAt = "2026-08-27T00:55:36.767Z";
const oldIds = ["daily-quote", "weather", "market", "medilog", "tax-calendar", "medical-news",
  "journal", "clinical-english", "hyper-soap", "notice", "advertisement"];
const legacy = oldIds.map(id => ({ id, visible: id !== "advertisement" && id !== "market" }));
const poll = { id: "poll", visible: true };
const parse = sections => parseSectionConfig({ schemaVersion: 1, sections, publishedAt });

test("개원의 정석 기존 11개 코너는 이동된 광고 바로 앞에 투표를 한 번만 추가한다", () => {
  for (const index of [0, 4, 10]) {
    const rows = legacy.slice(0, -1).toSpliced(index, 0, legacy.at(-1));
    const config = parse(rows);
    assert.deepEqual(config, { schemaVersion: 1, sections: rows.toSpliced(index, 0, poll), publishedAt });
    assert.deepEqual(parseSectionConfig(config), config);
    assert.equal(rows.length, 11);
  }
  assert.deepEqual(createDefaultSectionConfig().sections.slice(-3), [
    { id: "notice", visible: true }, poll, { id: "advertisement", visible: false },
  ]);
});

test("기존 투표가 있으면 임의로 보충하지 않고 중복·누락·잘못된 코너 설정을 거부한다", () => {
  for (const invalid of [
    [...legacy, poll, poll], [...legacy.slice(1), poll, poll], [poll, ...legacy.slice(1)],
    [...legacy.slice(0, -1), legacy[0]], [legacy[1], ...legacy.slice(1)],
    [...legacy, { id: "poll", visible: "true" }], [...legacy, { id: "news", visible: true }],
  ]) assert.equal(parse(invalid), null);
});

// 실제 정적 페이지의 React 렌더링을 검사하되 시세·뉴스 등 외부 조회와 카드 본문만 대체한다.
const source = readFileSync(new URL("../../src/app/section-page.tsx", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
  fileName: "section-page.tsx",
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ESNext, jsx: ts.JsxEmit.ReactJSX },
});
async function renderSections(rows) {
  const modules = {
    react: React,
    "react/jsx-runtime": jsx,
    "@/lib/section-config": { getSectionConfig: () => parse(rows) },
  };
  const exports = {};
  runInNewContext(outputText, {
    exports,
    require(name) {
      if (modules[name]) return modules[name];
      if (name.startsWith("@/lib/")) return new Proxy({}, { get: () => () => null });
      if (name.startsWith("@/components/")) return new Proxy({}, { get: (_, key) => () => key + "|" });
      throw new Error("Unexpected module " + name);
    },
  });
  const html = renderToStaticMarkup(await exports.default());
  return html.slice(html.indexOf(">") + 1, html.lastIndexOf("<")).split("|").filter(Boolean);
}

test("개원의 정석에서 투표·광고·공지를 각자 재정렬·숨김 처리하고 투표를 중복 렌더링하지 않는다", async () => {
  const previous = await renderSections(legacy);
  assert.equal(previous.filter(name => name === "AnonymousPollCard").length, 1);
  assert.deepEqual(previous.slice(-3), ["NoticeSection", "AnonymousPollCard", "BriefingFooter"]);
  const otherRows = legacy.slice(0, -2).map(({ id }) => ({ id, visible: false }));
  const ad = { id: "advertisement", visible: true };
  const notice = { id: "notice", visible: true };
  assert.deepEqual(await renderSections([poll, ad, notice, ...otherRows]),
    ["BriefingHeader", "AnonymousPollCard", "AdvertisementSection", "NoticeSection", "BriefingFooter"]);
  assert.deepEqual(await renderSections([notice, ad, { ...poll, visible: false }, ...otherRows]),
    ["BriefingHeader", "NoticeSection", "AdvertisementSection", "BriefingFooter"]);
  assert.deepEqual(await renderSections([ad, { ...notice, visible: false }, poll, ...otherRows]),
    ["BriefingHeader", "AdvertisementSection", "AnonymousPollCard", "BriefingFooter"]);
});
