import { extractDocPlainText } from './doc-text';

/**
 * 阅读统计与日期格式化的唯一来源，docs 与布局层都从这里取。
 * 统计前先把正文交给 lib/doc-text 压成纯文本，ESM、JSX 与代码围栏都不会被算成词数。
 */

/** 页头需要的阅读量：汉字 + 假名 + 拉丁/数字词，以及向上取整的分钟数。 */
export interface ReadingStats {
  words: number;
  minutes: number;
}

/** 文档元信息：统计结果 + 可选的更新时间、作者与 PDF 入口开关。 */
export interface ReadingMeta {
  words: number;
  minutes: number;
  updatedAt?: Date;
  updatedLabel?: string;
  author?: string;
  pdf?: boolean;
}

/** 阅读速度：汉字 300 字/分钟，假名与拉丁词按 200 计。 */
const HAN_PER_MINUTE = 300;
const KANA_PER_MINUTE = 200;
const LATIN_PER_MINUTE = 200;

const HAN = /\p{Script=Han}/gu;
/** 假名单列：日语歌词汉字少、假名多，只数汉字会把日文页压到 1 分钟。 */
const KANA = /[\p{Script=Hiragana}\p{Script=Katakana}]/gu;
/** 拉丁词：允许内部数字、连字符与撇号（`H2O`、`Wi-Fi`、`don't`）。 */
const LATIN_WORD = /\p{Script=Latin}[\p{Script=Latin}\p{M}\p{N}]*(?:['’-][\p{Script=Latin}\p{M}\p{N}]+)*/gu;
/** 独立数字词：拉丁词已整段取走，剩下的数字串各算一个词，`1998` 不会被漏掉也不会重复计。 */
const NUMBER_WORD = /\d+(?:[.,]\d+)*/gu;

function countMatches(text: string, pattern: RegExp): number {
  return text.match(pattern)?.length ?? 0;
}

/** 优先读取内容同步的结果，独立脚本或未带统计的条目才现场计算。 */
export function getReadingStats(doc: {
  id: string;
  filePath?: string;
  body?: string;
  data: { readingStats?: ReadingStats };
}): ReadingStats {
  return doc.data.readingStats ?? estimateReadingStats(doc.body ?? '', doc.filePath ?? doc.id);
}

/** 正文 → 字数与分钟数；清洗口径完全复用 doc-text，与搜索索引看到的是同一份文本。 */
export function estimateReadingStats(rawBody: string, sourcePath = ''): ReadingStats {
  return readingStatsFromText(extractDocPlainText(rawBody, sourcePath));
}

export function readingStatsFromText(plainText: string): ReadingStats {
  const text = plainText.normalize('NFC');
  const han = countMatches(text, HAN);
  const kana = countMatches(text, KANA);
  // 先整段取走拉丁词，剩下的数字才按独立数字词计，`H2O` 只算一个词。
  const latinWords = countMatches(text, LATIN_WORD) + countMatches(text.replace(LATIN_WORD, ' '), NUMBER_WORD);
  return {
    words: han + kana + latinWords,
    minutes: Math.max(1, Math.ceil(han / HAN_PER_MINUTE + kana / KANA_PER_MINUTE + latinWords / LATIN_PER_MINUTE)),
  };
}

/** 全站统一的中文长日期；固定东八区，构建机时区不影响输出。 */
const DATE_FORMAT = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'long', timeZone: 'Asia/Shanghai' });

export function formatUpdatedDate(date: Date): string {
  return DATE_FORMAT.format(date);
}
