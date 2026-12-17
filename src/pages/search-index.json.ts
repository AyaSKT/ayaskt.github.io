import type { APIRoute, MarkdownHeading } from 'astro';
import { render } from 'astro:content';
import { getAllDocs, getDocHref } from '../lib/docs';
import { extractDocPlainText } from '../lib/doc-text';

export const prerender = true;

type IndexedDoc = Awaited<ReturnType<typeof getAllDocs>>[number];

/** 标题回退渲染与正文解析的并发上限：几百篇一起解析会顶满构建内存，纯串行又太慢。 */
const workerLimit = 12;

/** 更新日志正文的硬上限（结果长度严格小于该值）：旧版本明细对检索没有增量价值。 */
const changelogBodyLimit = 4000;

/** 自定义标题锚点 `{#id}` 属于写作标记，不进搜索的标题列表。 */
function cleanHeading(text: string): string {
  return text.replace(/\s*\{#[^}\n]*\}/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * 有限并发映射：同时运行的 worker 不超过 limit 个。
 * 结果按下标写回，因此输出顺序与 items 顺序严格一致。
 */
async function mapWithConcurrency<T, R>(
  items: readonly T[],
  limit: number,
  worker: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await worker(items[index]);
    }
  });
  await Promise.all(runners);
  return results;
}

/**
 * 标题优先取构建期已解析好的 `metadata.headings`；
 * 延迟渲染的 MDX 复用内容同步时提取的标题。解析失败才回退到 `render()`。
 */
async function headingTexts(doc: IndexedDoc) {
  try {
    // 内容层把 `metadata.headings` 声明成宽松结构，这里显式收窄回 MarkdownHeading[]。
    const cached = doc.rendered?.metadata?.headings;
    if (!Array.isArray(cached) && doc.data.search?.headings) return doc.data.search.headings;
    const headings: MarkdownHeading[] = Array.isArray(cached) ? cached : (await render(doc)).headings;
    return headings.map(({ text }) => cleanHeading(text)).filter((text) => text.length > 0);
  } catch (error) {
    // 降级也要留痕：否则标题集体消失时无从定位是哪篇文档失败。
    console.warn('[search-index]', doc.id, error);
    return [];
  }
}

const changelogId = 'misc/changelog.md';
const changelogCourse = 'changelog';
/** 版本标题：`## V7.2.1 - 2026-12-14`。 */
const versionHeading = /^##[ \t]+(\S.*)$/;
/** 列表、引用、表格、标题、`:::` 指令都不是摘要段落。 */
const nonSummaryLine = /^[ \t]*(?:[-*+]|\d+[.)])[ \t]|^[ \t]*(?:[#<>|]|:::+)/;

function isChangelog(doc: IndexedDoc) {
  return doc.id === changelogId || doc.data.courseId === changelogCourse;
}

/**
 * 更新日志只留每个 `## 版本` 标题加该版本的第一段摘要。
 * `###` 小节与逐条列表对搜索没有增量价值，却会把正文撑到几十万字符。
 */
function changelogSource(rawBody: string): string {
  const kept: string[] = [];
  let size = 0;
  let summary: string[] = [];
  let hasSummary = false;

  const takeSummary = () => {
    if (!summary.length) return;
    const text = summary.join(' ').replace(/\s+/g, ' ').trim();
    summary = [];
    // 标记「本版本已取到摘要」后再写回，避免同一版本的后续段落被二次收录。
    hasSummary = true;
    if (!text) return;
    kept.push(text);
    size += text.length + 1;
  };

  for (const line of rawBody.split(/\r?\n/)) {
    if (size >= changelogBodyLimit - 1) break;
    const heading = versionHeading.exec(line);
    if (heading) {
      takeSummary();
      hasSummary = false;
      const title = `## ${heading[1].trim()}`;
      kept.push(title);
      size += title.length + 1;
      continue;
    }
    // frontmatter 与文件开头的说明都不进正文：只有首个 `## ` 出现后才开始收集。
    if (!kept.length) continue;
    if (!line.trim()) {
      takeSummary();
      continue;
    }
    if (hasSummary) continue;
    if (!summary.length && nonSummaryLine.test(line)) continue;
    summary.push(line.trim());
  }
  takeSummary();
  return kept.join('\n');
}

/** 正文清洗失败时退回空字符串，保证索引始终可用。 */
function searchBody(doc: IndexedDoc) {
  const source = doc.filePath ?? doc.id;
  try {
    const rawBody = doc.body ?? '';
    if (!isChangelog(doc)) return doc.data.search?.text ?? extractDocPlainText(rawBody, source);
    const text = extractDocPlainText(changelogSource(rawBody), source);
    return text.length > changelogBodyLimit - 1 ? text.slice(0, changelogBodyLimit - 1).trimEnd() : text;
  } catch (error) {
    console.warn('[search-index]', doc.id, error);
    return '';
  }
}

export const GET: APIRoute = async () => {
  const docs = await getAllDocs();
  const entries = await mapWithConcurrency(docs, workerLimit, async (doc) => {
    const { title, titleEn, description, section, category, badge } = doc.data;
    return {
      id: doc.id,
      href: getDocHref(doc),
      title: titleEn ? `${title} ${titleEn}` : title,
      description,
      section,
      category,
      badge: badge ?? null,
      headings: await headingTexts(doc),
      body: searchBody(doc),
    };
  });
  return Response.json(entries);
};
