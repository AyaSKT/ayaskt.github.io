import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { sectionOrder, semesterOrder } from './config/site';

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

const docs = defineCollection({
  loader: glob({
    pattern: '**/*.{md,mdx}',
    base: './src/content/docs',
    // id 保留扩展名（`guide/index.md`），避免 `notes.md` 与 `notes/index.md` 撞 id；
    // 对外 URL 由 lib/doc-routes 的 sourceToRoute 统一推导，这里只做路径分隔符归一。
    // 改动本文件会同时清空内容层缓存，修改插件后需要它来丢弃旧的渲染结果。
    generateId: ({ entry }) => entry.replace(/\\/g, '/'),
  }),
  schema: ({ image }) => z.object({
    title: z.string(),
    description: z.string(),
    section: z.enum(sectionOrder).default('notes'),
    // 学段只在 year3 / early 里有意义，具体组合由下面的 superRefine 校验。
    semester: z.enum(semesterOrder).optional(),
    category: z.string(),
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
    tocMaxDepth: z.number().int().min(1).max(4).optional(),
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
