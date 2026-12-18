import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { sectionOrder, semesterOrder } from './config/site';
import { extractDocText } from './lib/doc-text';
import { readingStatsFromText } from './lib/reading-meta';
import { resolveLocalImageUrl } from './plugins/remark-local-images';

/**
 * 学段只能落在对应分区：第三学年的两个学期属于 year3，
 * 第一 / 第二学年的三个学期属于 early；其他分区不允许填写 semester。
 */
const semesterSections: Record<string, readonly string[]> = {
  'year3-fall': ['year3'],
  'year3-spring': ['year3'],
  'year1-spring': ['early'],
  'year2-fall': ['early'],
  'year2-spring': ['early'],
};

const files = glob({
  pattern: ['**/*.{md,mdx}', '!**/attachments/**'],
  base: './src/content/docs',
  // id 保留扩展名，避免 `notes.md` 与 `notes/index.md` 撞 id。
  generateId: ({ entry }) => entry.replace(/\\/g, '/'),
});

const docs = defineCollection({
  loader: {
    ...files,
    load(context) {
      // glob 只写入新增和变更的文档。随条目一起缓存，首页和搜索就无需重新解析全库。
      // 调整文本提取或统计规则后，和修改 Markdown 插件一样需重新执行 astro sync --force。
      return files.load({
        ...context,
        parseData(entry) {
          // 学期校验前按实际目录确定分区，移动笔记时无需同步旧的 section。
          const section = entry.id.split('/')[0];
          if (sectionOrder.some((value) => value === section)) {
            return context.parseData({ ...entry, data: { ...entry.data, section } });
          }
          return context.parseData(entry);
        },
        store: {
          ...context.store,
          set(entry) {
            const { title: heading, inlineIndex, artwork, ...search } = extractDocText(
              entry.body ?? '', entry.filePath ?? entry.id, entry.data.title,
            );
            const readingStats = readingStatsFromText(search.text);
            const stem = entry.id.split('/').at(-1)!.replace(/\.mdx?$/i, '');
            const fallback = stem === 'index' ? entry.id.split('/').at(-2) : stem;
            const title = entry.data.title || heading || fallback || '笔记';
            const description = entry.data.description || Array.from(search.text).slice(0, 120).join('') || title;
            const data = { ...entry.data, title, description, inlineIndex, search, readingStats };
            // 正文配图在 YAML 校验后才可知。向 Astro 登记源文件和字段路径，读取时得到 ImageMetadata。
            const cover = artwork && entry.filePath && resolveLocalImageUrl(artwork.cover, entry.filePath);
            if (!artwork || !cover) return context.store.set({ ...entry, data });
            return context.store.set({
              ...entry,
              data: { ...data, artwork: { ...artwork, cover } },
              assetImports: [...(entry.assetImports ?? []), cover],
              imageImports: [...(entry.imageImports ?? []), ['artwork', 'cover']],
            });
          },
        },
      });
    },
  },
  schema: ({ image }) => z.object({
    // 在校验 YAML 后，通过 Markdown 语法树计算。
    inlineIndex: z.boolean().optional(),
    artwork: z.object({
      cover: image(), coverAlt: z.string(), note: z.string(), hideCover: z.boolean(),
    }).optional(),
    readingStats: z.object({ words: z.number(), minutes: z.number() }).optional(),
    search: z.object({ text: z.string(), headings: z.array(z.string()).optional() }).optional(),
    title: z.string().trim().default(''),
    // 课程 README 的英文课名与中文课名共用 H1，课程编号保留在 subtitle。
    titleEn: z.string().optional(),
    description: z.string().trim().default(''),
    section: z.enum(sectionOrder).default('notes'),
    // 学段只在 year3 / early 里有意义，具体组合由下面的 superRefine 校验。
    semester: z.enum(semesterOrder).optional(),
    category: z.string().trim().default(''),
    order: z.number().default(100),
    badge: z.string().optional(),
    updatedAt: z.coerce.date().optional(),
    math: z.boolean().default(false),
    draft: z.boolean().default(false),
    // 以下字段供 Phase 2/3 的页头与封面使用：docMeta/pdf 关闭后该文档不显示元信息块或 PDF 入口。
    docMeta: z.boolean().default(true),
    pdf: z.boolean().default(true),
    author: z.string().optional(),
    cover: image().optional(),
    coverAlt: z.string().optional(),
    // courseId/legacy/stub 供课程迁移，courseCode/subtitle 供文档页头，tocMaxDepth/tocExclude 裁剪目录。
    courseId: z.string().optional(),
    subtitle: z.string().optional(),
    courseCode: z.string().optional(),
    stub: z.boolean().default(false),
    legacy: z.boolean().default(false),
    tocMaxDepth: z.number().int().min(1).max(6).optional(),
    tocExclude: z.array(z.string()).optional(),
  }).superRefine((data, ctx) => {
    const semester = data.semester;
    if (!semester) return;
    const allowed = semesterSections[semester] ?? [];
    if (allowed.includes(data.section)) return;
    ctx.addIssue({
      code: 'custom',
      path: ['semester'],
      message: allowed.length
        ? `semester「${semester}」只能用于 ${allowed.join(' / ')} 分区，当前文档属于 ${data.section}。`
        : `semester「${semester}」没有对应的分区。`,
    });
  }),
});

export const collections = { docs };
