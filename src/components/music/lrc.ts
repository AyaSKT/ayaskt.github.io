/**
 * LRC 歌词的解析与对齐：纯函数、不触碰任何浏览器 API，
 * 播放器组件与 node:test 共用同一份口径。
 */

/** 一行歌词；time 是秒，translation 由译文轨合并而来。 */
export interface LyricEntry {
  time: number;
  text: string;
  translation?: string;
}

/** 时间戳：分:秒，小数位数决定精度（.x 100ms、.xx 10ms、.xxx 1ms）。 */
const TIMESTAMP = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;

/** 元标签整行丢弃，否则 [ti:歌名] 会被当成第一句歌词。 */
const METADATA = /^\[(ti|ar|al|by|offset|length|re|ve|au|tool|version|kana):/i;

/** 译文与原文允许的抖动，兼顾不同接口对毫秒的舍入口径。 */
const TRANSLATION_TOLERANCE_MS = 50;

/** 把「分 + 秒 + 小数」归一成毫秒，避免浮点时间直接参与比较排序。 */
function toMilliseconds(minutes: string, seconds: string, fraction?: string): number {
  const fractionMs = fraction === undefined ? 0 : Math.round(Number(fraction) * 10 ** (3 - fraction.length));
  return Number(minutes) * 60_000 + Number(seconds) * 1000 + fractionMs;
}

/**
 * 解析 LRC 文本：支持单行多时间戳，按毫秒稳定排序，空行与元标签不产出条目。
 */
export function parseTimedLyrics(raw: string): LyricEntry[] {
  const parsed: { entry: LyricEntry; milliseconds: number; order: number }[] = [];
  const lines = raw.split(/\r?\n/);

  for (const [order, line] of lines.entries()) {
    const trimmed = line.trim();
    if (trimmed === '' || METADATA.test(trimmed)) continue;

    const stamps: number[] = [];
    const text = trimmed
      .replace(TIMESTAMP, (_match, minutes: string, seconds: string, fraction?: string) => {
        stamps.push(toMilliseconds(minutes, seconds, fraction));
        return '';
      })
      .trim();

    if (stamps.length === 0 || text === '') continue;
    for (const milliseconds of stamps) {
      parsed.push({ entry: { time: milliseconds / 1000, text }, milliseconds, order });
    }
  }

  // 显式带 order 兜底：同一毫秒永远保留原始出现顺序。
  parsed.sort((a, b) => a.milliseconds - b.milliseconds || a.order - b.order);
  return parsed.map(({ entry }) => entry);
}

/** 排序后的毫秒键里找最近一条，超过容差就算没对齐。 */
function nearestTranslation(
  keys: readonly number[],
  translations: ReadonlyMap<number, string>,
  milliseconds: number,
): string | undefined {
  let low = 0;
  let high = keys.length - 1;

  while (low <= high) {
    const middle = (low + high) >> 1;
    const key = keys[middle];
    if (key === milliseconds) return translations.get(key);
    if (key < milliseconds) low = middle + 1;
    else high = middle - 1;
  }

  // 此时 low 是第一个大于目标的键，high 是最后一个小于目标的键。
  let best: number | undefined;
  let bestDistance = TRANSLATION_TOLERANCE_MS + 1;
  if (high >= 0) {
    const before = keys[high];
    const distance = milliseconds - before;
    if (distance <= TRANSLATION_TOLERANCE_MS) {
      best = before;
      bestDistance = distance;
    }
  }
  if (low < keys.length) {
    const after = keys[low];
    const distance = after - milliseconds;
    if (distance <= TRANSLATION_TOLERANCE_MS && distance < bestDistance) best = after;
  }

  return best === undefined ? undefined : translations.get(best);
}

/**
 * 按毫秒时间戳把译文贴回原文：行数、顺序完全跟随原文，
 * 没有匹配上的行保持原样（不产出空 translation）。
 */
export function mergeTimedLyrics(original: readonly LyricEntry[], translated: readonly LyricEntry[]): LyricEntry[] {
  const translations = new Map<number, string>();
  for (const entry of translated) {
    const text = entry.text.trim();
    const milliseconds = Math.round(entry.time * 1000);
    // 同一毫秒只认译文轨里第一条，重复行不互相覆盖。
    if (text !== '' && !translations.has(milliseconds)) translations.set(milliseconds, text);
  }

  const keys = [...translations.keys()].sort((a, b) => a - b);
  return original.map((entry) => {
    const match = nearestTranslation(keys, translations, Math.round(entry.time * 1000));
    return match === undefined ? entry : { ...entry, translation: match };
  });
}

/**
 * 二分查找当前高亮的歌词行：返回最后一个 time <= seconds 的下标；
 * 空数组或还没唱到第一行时返回 -1。
 */
export function findActiveLyric(entries: readonly LyricEntry[], seconds: number): number {
  let low = 0;
  let high = entries.length - 1;
  let active = -1;

  while (low <= high) {
    const middle = (low + high) >> 1;
    if (entries[middle].time <= seconds) {
      active = middle;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }

  return active;
}
