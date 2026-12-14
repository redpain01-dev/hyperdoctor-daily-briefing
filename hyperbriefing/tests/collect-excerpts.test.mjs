import assert from "node:assert/strict";
import test from "node:test";
import { collectCandidates } from "../lib/collect-releases.ts";

const app = "https://blog.google/innovation-and-ai/products/gemini-app/";
const claude = "https://claude.com/changelog";
const studio = "https://aistudio.google.com/docs/changelog";
const feed = body => '<rss version="2.0"><channel>' + body + '</channel></rss>';
const post = (title, link) => "<item><title>" + title + "</title><link>" + link +
  "</link><pubDate>Mon, 14 Dec 2026 01:00:00 GMT</pubDate><description><![CDATA[<img src='example'>RSS summary]]></description></item>";
const article = (slug, day = 14) => '<article><span>Dec ' + day + ', 2026</span><h2><a href="/changelog/' + slug +
  '">' + slug + '</a></h2><p>List summary</p></article>';

test("ChatGPT 제목별 본문과 공식 상세 글만 연결하고 스크립트·메뉴·외부 URL을 제외한다", async t => {
  t.mock.method(Date, "now", () => Date.parse("2026-12-14T11:00:00Z"));
  const urls = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    urls.push(url);
    assert.equal(init.redirect, "error");
    if (url.startsWith("https://help.openai.com/")) return new Response(
      "<h1>December 14, 2026</h1><nav><h2>Menu</h2></nav><h2>Video</h2>" +
      "<p>New <a>tool</a> &amp; audio</p><script><h2>Hidden</h2></script><p>Plan&#x27;s limits.</p>" +
      "<h2>Caption</h2><p>" + "more ".repeat(350) + "</p><h1>December 7, 2026</h1><h2>Old</h2>"
    );
    if (url === claude) return new Response(article("ide") + article("old", 7) + article("../escape"));
    if (url === claude + "/ide") return new Response(
      "<article><p>Editor detail</p><aside>Related</aside></article><article>Unrelated</article>");
    if (url === app + "rss/") return new Response(feed(
      post("App", app + "new/") + post("Bad host", "https://blog.google.example.org/") +
      post("Bad path", app + "../../fake/") + post("Bad redirect", app + "move/")));
    if (url === app + "new/") return new Response(
      "<uni-article-paragraph><p>Gemini detail</p><ul><li>List</li></ul></uni-article-paragraph><footer>Next</footer>");
    if (url === app + "move/") return Response.redirect("https://elsewhere.example.com/content");
    throw new Error("Unexpected URL");
  });
  const result = await collectCandidates("2026-12-08", "2026-12-14");
  assert.deepEqual(result.unavailable, []);
  assert.equal(urls.length, 6);
  assert.equal(result.items.length, 5);
  const [video, caption, editor, google, fallback] = result.items;
  assert.equal(video.excerpt, "New tool & audio Plan's limits.");
  assert.equal(caption.excerpt.length, 1300);
  assert.equal(editor.excerpt, "List summary Editor detail");
  assert.equal(google.excerpt, "Gemini detail List");
  assert.equal(fallback.excerpt, "RSS summary");
});

test("AI Studio 선택 수집에서 날짜 아래 기능을 분리하고 들여쓴 세부 설명을 보존한다", async t => {
  t.mock.method(globalThis, "fetch", async url => {
    if (url !== studio) throw new Error("Unavailable");
    return new Response([
      '## December 10, 2026  {% id="12-10-2026" %}', "",
      "*   **New voice**: Announced [voice support](/docs/voice).", "    *   For small teams.",
      "*   **API change**: Service updated.", "",
      "## December 1, 2026", "*   **Earlier feature**: old",
    ].join("\r\n"));
  });
  const result = await collectCandidates("2026-12-08", "2026-12-14", { includeApi: true });
  assert.deepEqual(result.unavailable, ["ChatGPT", "Claude"]);
  assert.deepEqual(result.items.map(item => item.headline), ["New voice", "API change"]);
  assert.equal(result.items[0].excerpt, "Announced voice support. For small teams.");
  assert.equal(result.items[1].source, studio + "#12-10-2026");
  assert.equal(result.items[1].date, "2026-12-10");
});

test("Claude 상세 요청 수를 제한하고 페이지 장애에도 목록 요약을 유지한다", async t => {
  let details = 0;
  t.mock.method(globalThis, "fetch", async url => {
    if (url === claude) return new Response(Array.from({ length: 15 }, (_, i) => article("issue-" + i)).join(""));
    if (url.startsWith(claude + "/")) details++;
    throw new Error("Unavailable");
  });
  const result = await collectCandidates("2026-12-08", "2026-12-14");
  assert.equal(details, 8);
  assert.equal(result.items.length, 15);
  assert.ok(result.items.every(item => item.excerpt === "List summary"));
});
