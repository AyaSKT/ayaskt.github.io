import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { CourseSpec } from '../src/data/courses';
import { buildCourseNavigation } from '../src/lib/course-navigation';
import type { DocTreeSource } from '../src/lib/doc-tree';
import {
  buildNavRailMenu,
  resolveActiveNavItem,
  type NavRailDocLike,
  type NavRailGroupId,
  type NavRailGroupPanel,
  type NavRailMenuData,
} from '../src/lib/nav-rail';

/** 建树与建导航都要的字段合在一起：同一份样本喂给两个入口。 */
type FixtureDoc = DocTreeSource & NavRailDocLike;

interface DocInput {
  id: string;
  route: string;
  title: string;
  section: string;
  description?: string;
  category?: string;
  order?: number;
  courseId?: string;
  legacy?: boolean;
  stub?: boolean;
  draft?: boolean;
}

function makeDoc(input: DocInput): FixtureDoc {
  return {
    id: input.id,
    route: input.route,
    href: `/docs/${input.route}`,
    data: {
      title: input.title,
      description: input.description ?? `${input.title}的摘要`,
      section: input.section,
      category: input.category ?? '未分类',
      order: input.order ?? 100,
      courseId: input.courseId,
      legacy: input.legacy,
      stub: input.stub,
      draft: input.draft ?? false,
    },
  };
}

function external(id: string, title: string, href: string) {
  return { id, title, href, category: 'DT5EDU 镜像' };
}

/** 13 门课的骨架：第四学年 3 门、第三学年 7 门、早期 3 门（各带一条 DT5EDU 外链）。 */
function catalog(): CourseSpec[] {
  return [
    {
      id: 'mc',
      section: 'year4',
      title: '材料力学',
      shortName: 'MC',
      category: '力学',
      landingId: 'year4/mc/index.md',
      order: 1,
      children: [],
    },
    {
      id: 'adc',
      section: 'year4',
      title: '模拟与数字电路',
      shortName: 'ADC',
      category: '电路',
      landingId: 'year4/adc/index.md',
      order: 2,
      children: [],
    },
    {
      id: 'cc',
      section: 'year4',
      title: '控制论',
      shortName: 'CC',
      category: '控制',
      landingId: 'year4/cc/index.md',
      order: 3,
      children: [],
    },
    {
      id: 'cps',
      section: 'year3',
      semester: 'year3-fall',
      title: '计算机程序与系统',
      shortName: 'CPS',
      category: 'CPS',
      landingId: 'year3/cps/index.md',
      order: 1,
      children: [],
    },
    {
      id: 'it',
      section: 'year3',
      semester: 'year3-fall',
      title: '信息技术',
      shortName: 'IT',
      category: 'IT',
      landingId: 'year3/it/index.md',
      order: 2,
      children: [],
    },
    {
      id: 'aiml',
      section: 'year3',
      semester: 'year3-fall',
      title: '人工智能与机器学习',
      shortName: 'AIML',
      category: 'AIML',
      landingId: 'year3/aiml/index.md',
      order: 3,
      children: [],
    },
    {
      id: 'dsp',
      section: 'year3',
      semester: 'year3-spring',
      title: '数字信号处理',
      shortName: 'DSP',
      category: 'DSP',
      landingId: 'year3/dsp/index.md',
      order: 4,
      children: [],
    },
    {
      id: 'emft',
      section: 'year3',
      semester: 'year3-spring',
      title: '电磁场理论',
      shortName: 'EMFT',
      category: 'EMFT',
      landingId: 'year3/emft/index.md',
      order: 5,
      children: [],
    },
    {
      id: 'ccd',
      section: 'year3',
      semester: 'year3-spring',
      title: '连续与离散控制',
      shortName: 'CCD',
      category: 'CCD',
      landingId: 'year3/ccd/index.md',
      order: 6,
      children: [],
    },
    {
      id: 'epmf',
      section: 'year3',
      semester: 'year3-spring',
      title: '工程物理与磁场',
      shortName: 'EPM&F',
      category: 'EPM&F',
      landingId: 'year3/epmf/index.md',
      order: 7,
      children: [],
    },
    {
      id: 'ms',
      section: 'early',
      semester: 'year1-spring',
      title: '管理学',
      shortName: 'MS',
      category: '管理学',
      landingId: 'early/ms/index.md',
      order: 1,
      externalLinks: [external('ms-dt5edu', '管理学 · DT5EDU', 'https://dt5edu.example/ms')],
      children: [],
    },
    {
      id: 'cad',
      section: 'early',
      semester: 'year2-fall',
      title: '工程制图',
      shortName: 'CAD',
      category: '工程制图',
      landingId: 'early/cad/index.md',
      order: 2,
      externalLinks: [external('cad-dt5edu', '工程制图 · DT5EDU', 'https://dt5edu.example/cad')],
      children: [],
    },
    {
      id: 'ep',
      section: 'early',
      semester: 'year2-spring',
      title: '电工物理',
      shortName: 'EP',
      category: '电工物理',
      landingId: 'early/ep/index.md',
      order: 3,
      externalLinks: [external('ep-dt5edu', '电工物理 · DT5EDU', 'https://dt5edu.example/ep')],
      children: [],
    },
  ];
}

function panel(menu: NavRailMenuData, id: NavRailGroupId): NavRailGroupPanel {
  const item = menu.items.find(
    (candidate): candidate is NavRailGroupPanel => candidate.kind === 'group' && candidate.id === id,
  );
  assert.ok(item, `缺少 ${id} 分组`);
  return item;
}

test('课程模式的一级菜单仍是 7 项，四个面板按课程计数并给出单位', () => {
  const menu = buildNavRailMenu([], catalog());

  assert.deepEqual(menu.items.map((item) => item.id), [
    'home', 'timeline', 'year4', 'year3', 'early', 'misc', 'lab',
  ]);

  // 第四学年：平铺 3 门课，单位是「门课程」。
  const year4 = panel(menu, 'year4');
  assert.deepEqual(year4.links.map((link) => link.title), ['材料力学', '模拟与数字电路', '控制论']);
  assert.deepEqual(year4.links.map((link) => link.scope), [
    '/docs/year4/mc', '/docs/year4/adc', '/docs/year4/cc',
  ]);
  assert.equal(year4.count, 3);
  assert.equal(year4.unitLabel, '门课程');

  // 第三学年：秋 3 门、春 4 门，学期标题下不再重复列出课程简称。
  const year3 = panel(menu, 'year3');
  assert.deepEqual(year3.sections.map((section) => section.label), ['第三学年秋', '第三学年春']);
  assert.ok(year3.sections.every((section) => !('prompt' in section)));
  assert.deepEqual(year3.sections.map((section) => section.links.length), [3, 4]);
  assert.equal(year3.count, 7);
  assert.equal(year3.unitLabel, '门课程');

  // 早期：三门课各带一条外链，单位是「项」。
  const early = panel(menu, 'early');
  assert.deepEqual(early.sections.map((section) => section.label), ['第一学年春', '第二学年秋', '第二学年春']);
  assert.ok(early.sections.every((section) => !('prompt' in section)));
  assert.equal(early.count, 6);
  assert.equal(early.unitLabel, '项');

  // 杂项：不再平铺 7 首单曲，只留金曲与更新日志。
  const misc = panel(menu, 'misc');
  assert.deepEqual(misc.links.map((link) => link.title), ['金曲', '更新日志']);
  assert.deepEqual(misc.links.map((link) => link.href), ['/docs/misc/golden-songs', '/docs/misc/changelog']);
  assert.equal(misc.count, 2);
  assert.equal(misc.unitLabel, '项');
});

test('课程入口的笔记数只算非首页、非 legacy、非 stub 的讲义', () => {
  const docs = [
    makeDoc({ id: 'year4/mc/index.md', route: 'year4/mc', title: '材料力学', section: 'year4', courseId: 'mc' }),
    makeDoc({ id: 'year4/mc/lecture-1.md', route: 'year4/mc/lecture-1', title: '第一讲', section: 'year4', courseId: 'mc' }),
    makeDoc({
      id: 'year4/mc/legacy/old.md', route: 'year4/mc/legacy/old', title: '旧笔记', section: 'year4', courseId: 'mc', legacy: true,
    }),
    makeDoc({ id: 'year4/mc/stub.md', route: 'year4/mc/stub', title: '占位', section: 'year4', courseId: 'mc', stub: true }),
    makeDoc({ id: 'misc/golden-songs/index.md', route: 'misc/golden-songs', title: '金曲', section: 'misc' }),
    makeDoc({ id: 'misc/golden-songs/song-1.md', route: 'misc/golden-songs/song-1', title: '第一首', section: 'misc' }),
    makeDoc({ id: 'misc/golden-songs/song-2.md', route: 'misc/golden-songs/song-2', title: '第二首', section: 'misc' }),
  ];

  const menu = buildNavRailMenu(docs, catalog());
  const [mc, adc] = panel(menu, 'year4').links;
  assert.equal(mc.noteCount, 1);
  assert.equal(mc.category, '1 篇笔记');
  // 没有已迁移讲义的课程退回课程分类，不再显示 0 篇笔记。
  assert.equal(adc.noteCount, 0);
  assert.equal(adc.category, '电路');

  const songs = panel(menu, 'misc').links[0];
  assert.equal(songs.noteCount, 2);
  assert.equal(songs.category, '2 首');
  assert.equal(songs.scope, '/docs/misc/golden-songs');
});

test('早期课程的 DT5EDU 外链紧跟所属课程并标记 external', () => {
  const early = panel(buildNavRailMenu([], catalog()), 'early');
  const [spring1, fall2, spring2] = early.sections;

  assert.deepEqual(spring1.links.map((link) => link.title), ['管理学', '管理学 · DT5EDU']);
  assert.deepEqual(spring1.links.map((link) => link.external), [undefined, true]);
  assert.deepEqual(spring1.links.map((link) => link.href), ['/docs/early/ms', 'https://dt5edu.example/ms']);
  assert.equal(spring1.links[0].scope, '/docs/early/ms');

  // 外链没有 scope：站内高亮只认课程首页。
  assert.equal(spring1.links[1].scope, undefined);
  assert.equal(fall2.links[1].href, 'https://dt5edu.example/cad');
  assert.equal(spring2.links[1].href, 'https://dt5edu.example/ep');
  // 全量 href 里外链也各占一条，不重复。
  const menu = buildNavRailMenu([], catalog());
  assert.equal(new Set(menu.hrefs).size, menu.hrefs.length);
  assert.ok(menu.hrefs.includes('https://dt5edu.example/ms'));
});

test('最长作用域前缀按完整路径段匹配，不误命中 it-tools', () => {
  const docs = [
    makeDoc({ id: 'year3/ccd/index.md', route: 'year3/ccd', title: '连续与离散控制', section: 'year3' }),
    makeDoc({ id: 'year3/it/index.md', route: 'year3/it', title: '信息技术', section: 'year3' }),
    makeDoc({ id: 'year3/it-tools.md', route: 'year3/it-tools', title: 'IT 工具链', section: 'year3' }),
  ];
  const menu = buildNavRailMenu(docs, catalog());

  const deep = resolveActiveNavItem('/docs/year3/ccd/part-2/lecture-8', menu);
  assert.ok(deep);
  assert.equal(deep.id, 'year3');
  assert.equal(deep.href, '/docs/year3');
  assert.equal(deep.matchedHref, '/docs/year3/ccd');
  assert.equal(deep.pageHref, '/docs/year3/ccd/part-2/lecture-8');

  // 课程首页自己：命中项与当前页重合。
  const landing = resolveActiveNavItem('/docs/year3/it', menu);
  assert.equal(landing?.matchedHref, '/docs/year3/it');
  assert.equal(landing?.pageHref, '/docs/year3/it');

  // 段边界：/docs/year3/it-tools 不能被 /docs/year3/it 吃掉，只能落到分区兜底。
  const sibling = resolveActiveNavItem('/docs/year3/it-tools', menu);
  assert.equal(sibling?.id, 'year3');
  assert.notEqual(sibling?.matchedHref, '/docs/year3/it');
  assert.equal(sibling?.pageHref, '/docs/year3/it-tools');
  // 分区落地页本身就是 /docs/year3 的作用域。
  assert.equal(resolveActiveNavItem('/docs/year3', menu)?.matchedHref, '/docs/year3');

  // 杂项的作用域同样生效。
  assert.equal(resolveActiveNavItem('/docs/misc/golden-songs/song-3', menu)?.matchedHref, '/docs/misc/golden-songs');
  // 直达项不受作用域匹配影响。
  assert.equal(resolveActiveNavItem('/timeline', menu)?.id, 'timeline');
});

test('buildCourseNavigation 按课程切片，保留分组与显式顺序，前后篇不越界', () => {
  const docs = [
    makeDoc({ id: 'year4/index.md', route: 'year4', title: '第四学年', section: 'year4', order: 0 }),
    makeDoc({ id: 'year4/mc/index.md', route: 'year4/mc', title: '材料力学', section: 'year4', order: 0 }),
    makeDoc({ id: 'year4/mc/lecture-1.md', route: 'year4/mc/lecture-1', title: '第一讲', section: 'year4', order: 1 }),
    makeDoc({ id: 'year4/mc/lecture-2.md', route: 'year4/mc/lecture-2', title: '第二讲', section: 'year4', order: 2 }),
    makeDoc({ id: 'year4/mc/lecture-3.md', route: 'year4/mc/lecture-3', title: '第三讲', section: 'year4', order: 3 }),
    makeDoc({ id: 'year4/adc/index.md', route: 'year4/adc', title: '模拟与数字电路', section: 'year4', order: 1 }),
    makeDoc({ id: 'year4/adc/lecture-1.md', route: 'year4/adc/lecture-1', title: '电路第一讲', section: 'year4', order: 1 }),
    makeDoc({ id: 'guide/index.md', route: 'guide', title: '指南', section: 'guide', order: 0 }),
    makeDoc({ id: 'guide/architecture.md', route: 'guide/architecture', title: '架构', section: 'guide', order: 1 }),
    makeDoc({ id: 'misc/changelog.md', route: 'misc/changelog', title: '更新日志', section: 'misc', order: 2 }),
  ];
  const courses = catalog().slice(0, 2);
  courses[0] = {
    ...courses[0],
    children: [
      {
        kind: 'group',
        id: 'part-1',
        label: '第一部分',
        children: [
          { kind: 'doc', id: 'year4/mc/lecture-1.md' },
          { kind: 'doc', id: 'year4/mc/lecture-2.md', label: '第二讲（重命名）' },
        ],
      },
      { kind: 'group', id: 'part-2', label: '第二部分', children: [{ kind: 'doc', id: 'year4/mc/lecture-3.md' }] },
    ],
  };

  const nav = buildCourseNavigation(docs, courses);

  // 课程树：根是课程首页，分组节点用虚拟 id，children 严格按 courses.ts 的顺序。
  const [root] = nav.trees.get('mc') ?? [];
  assert.ok(root);
  assert.equal(root.id, 'year4/mc/index.md');
  assert.equal(root.href, '/docs/year4/mc');
  assert.deepEqual(root.children.map((node) => node.id), ['group:mc:part-1', 'group:mc:part-2']);
  assert.deepEqual(root.children[0].children.map((node) => node.id), ['year4/mc/lecture-1.md', 'year4/mc/lecture-2.md']);
  assert.equal(root.children[0].children[1].label, '第二讲（重命名）');
  assert.equal(root.children[0].children[1].href, '/docs/year4/mc/lecture-2');
  // 切片只含本课程：另一门课的讲义不在树里。
  assert.ok(!JSON.stringify(root).includes('/docs/year4/adc'));

  // 面包屑：分区 → 课程 → 分组 → 讲义，最后一项是当前页且不带链接。
  const lecture2 = nav.pages.get('year4/mc/lecture-2.md');
  assert.ok(lecture2);
  assert.deepEqual(lecture2.breadcrumb.map((item) => item.label), ['第四学年', '材料力学', '第一部分', '第二讲（重命名）']);
  assert.deepEqual(lecture2.breadcrumb.map((item) => item.href), ['/docs/year4', '/docs/year4/mc', undefined, undefined]);

  // 课程首页的面包屑只到课程自己。
  const landing = nav.pages.get('year4/mc/index.md');
  assert.deepEqual(landing?.breadcrumb.map((item) => item.label), ['第四学年', '材料力学']);
  assert.deepEqual(landing?.breadcrumb.map((item) => item.href), ['/docs/year4', undefined]);

  // 前后篇按树的 DFS：课程首页在前，最后一讲之后不再有下一篇。
  assert.equal(landing?.prev, undefined);
  assert.equal(landing?.next?.id, 'year4/mc/lecture-1.md');
  assert.equal(nav.pages.get('year4/mc/lecture-1.md')?.prev?.id, 'year4/mc/index.md');
  assert.equal(nav.pages.get('year4/mc/lecture-2.md')?.next?.id, 'year4/mc/lecture-3.md');
  assert.equal(nav.pages.get('year4/mc/lecture-3.md')?.next, undefined);
});

test('课程总览下的分组直接挂在课程下，占位页不进入侧栏和前后篇', () => {
  const course = catalog()[0];
  const docs = [
    makeDoc({ id: course.landingId, route: 'year4/mc', title: course.title, section: 'year4' }),
    makeDoc({ id: 'a', route: 'year4/mc/a', title: '第一讲', section: 'year4' }),
    makeDoc({ id: 'b', route: 'year4/mc/b', title: '待补', section: 'year4', stub: true }),
  ];
  course.children = [
    {
      kind: 'group', id: 'overview', label: '材料力学 课程总览',
      children: [{ kind: 'group', id: 'part', label: '第一部分', children: [{ kind: 'doc', id: 'a' }] }],
    },
    { kind: 'group', id: 'other', label: '其他', children: [{ kind: 'doc', id: 'b' }] },
  ];
  const { pages, fallbackIds } = buildCourseNavigation(docs, [course]);
  const lecture = pages.get('a');
  assert.deepEqual(lecture?.tree[0].children.map((child) => child.label), ['第一部分']);
  assert.deepEqual(lecture?.breadcrumb.map((part) => part.label), ['第四学年', course.title, '第一部分', '第一讲']);
  assert.equal(lecture?.prev?.id, course.landingId);
  assert.equal(lecture?.next, undefined);
  assert.deepEqual(pages.get('b')?.tree, lecture?.tree);
  assert.deepEqual(fallbackIds, []);
});

test('未归属课程的文档回退到分区树，示范页不与迁移课程混排', () => {
  const docs = [
    makeDoc({ id: 'year4/mc/index.md', route: 'year4/mc', title: '材料力学', section: 'year4', order: 0 }),
    makeDoc({ id: 'year4/mc/lecture-1.md', route: 'year4/mc/lecture-1', title: '第一讲', section: 'year4', order: 1 }),
    makeDoc({ id: 'guide/index.md', route: 'guide', title: '指南', section: 'guide', order: 0 }),
    makeDoc({ id: 'guide/architecture.md', route: 'guide/architecture', title: '架构', section: 'guide', order: 1 }),
    makeDoc({ id: 'notes/index.md', route: 'notes', title: '笔记', section: 'notes', order: 0 }),
    makeDoc({ id: 'misc/changelog.md', route: 'misc/changelog', title: '更新日志', section: 'misc', order: 2 }),
  ];
  const courses = catalog()
    .filter((course) => course.id === 'mc')
    .map((course): CourseSpec => ({
      ...course,
      children: [{ kind: 'doc', id: 'year4/mc/lecture-1.md' }],
    }));
  const nav = buildCourseNavigation(docs, courses);

  // 回退集合只有真正没归属的文档：指南、笔记、更新日志。
  assert.deepEqual(nav.fallbackIds.sort(), ['guide/architecture.md', 'guide/index.md', 'misc/changelog.md', 'notes/index.md']);

  const architecture = nav.pages.get('guide/architecture.md');
  assert.ok(architecture);
  // 回退树只含示范页所在的分区，课程讲义一个都不混进来。
  assert.deepEqual(architecture.tree.map((node) => node.id), ['section:misc', 'guide/index.md', 'notes/index.md']);
  const serialized = JSON.stringify(architecture.tree);
  assert.ok(!serialized.includes('/docs/year4/mc'));
  assert.ok(!serialized.includes('year3/ccd'));
  assert.deepEqual(architecture.breadcrumb.map((item) => item.label), ['指南', '架构']);
  assert.deepEqual(architecture.breadcrumb.map((item) => item.href), ['/docs/guide', undefined]);
  assert.equal(architecture.prev?.id, 'guide/index.md');
  assert.equal(architecture.next?.id, 'notes/index.md');

  // 课程内页面拿到的树是单课程切片，不是整站树。
  const lecture = nav.pages.get('year4/mc/lecture-1.md');
  assert.equal(lecture?.tree.length, 1);
  assert.equal(lecture?.tree[0].id, 'year4/mc/index.md');

  // 课程为空时全部文档走分区树，且每篇都有导航数据。
  const plain = buildCourseNavigation(docs);
  assert.equal(plain.trees.size, 0);
  assert.equal(plain.fallbackIds.length, docs.length);
  assert.equal(plain.pages.size, docs.length);
});
