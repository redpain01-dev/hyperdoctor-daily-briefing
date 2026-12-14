import { open, readFile, rename, unlink } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { koreanDate, mergeDaily, parseDigest, sevenDayWindow } from "../lib/ai-updates.ts";
import { collectCandidates } from "../lib/collect-releases.ts";

const target = fileURLToPath(new URL("../content/digest.json", import.meta.url));
const temp = target + ".writing";
const readJson = async file => JSON.parse((await readFile(file, "utf8")).replace(/^\uFEFF/, ""));
const load = async () => parseDigest(await readJson(target));
const command = process.argv[2];
const today = koreanDate(new Date());

async function update(file) {
  const incoming = await readJson(file);
  if (command === "check") return mergeDaily(await load(), incoming, new Date());
  const handle = await open(temp, "wx");
  try {
    const next = mergeDaily(await load(), incoming, new Date());
    await handle.writeFile(JSON.stringify(next, null, 2) + "\n", "utf8");
    await handle.sync();
    await handle.close();
    await rename(temp, target);
    return next;
  } catch (error) {
    await handle.close().catch(() => {});
    await unlink(temp).catch(() => {});
    throw error;
  }
}

if (command === "collect") {
  const previous = await load();
  const { start } = sevenDayWindow(today);
  const collected = await collectCandidates(start, today);
  console.log(JSON.stringify({
    date: today, start, base: previous.checkedAt, unavailable: collected.unavailable,
    candidates: collected.items,
    existing: previous.items.filter(i => i.date >= start).map(({ id, product, date, headline }) => ({ id, product, date, headline })),
  }, null, 2));
} else if ((command === "check" || command === "apply") && process.argv[3]) {
  const next = await update(process.argv[3]);
  console.log(JSON.stringify({ command, today, checkedAt: next.checkedAt, items: next.items.length, unavailable: next.unavailable }));
} else {
  throw new Error("collect 또는 check <JSON 경로>, apply <JSON 경로>를 지정하세요.");
}
