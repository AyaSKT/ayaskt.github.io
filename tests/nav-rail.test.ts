import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  buildNavRailMenu,
  resolveActiveNavItem,
  type NavRailDocLike,
  type NavRailGroupId,
  type NavRailGroupPanel,
  type NavRailMenuData,
} from '../src/lib/nav-rail';

interface DocInput {
  route: string;
  section: NavRailDocLike['data']['section'];
  title: string;
  category?: string;
  order?: number;
  semester?: string;
  draft?: boolean;
}

/** 与 DocWithRoute 结构一致的测试文档；只填导航需要的字段。 */
function doc({
  route,
  section,
  title,
  category = '未分类',
  order = 100,
  semester,
  draft = false,
}: DocInput): NavRailDocLike {
  return {
    id: `${route}.md`,
    route,
    href: `/docs/${route}`,
    data: { section, title, category, order, semester, draft },
  };
}

function panel(menu: NavRailMenuData, id: NavRailGroupId): NavRailGroupPanel {
  const item = menu.items.find(
    (candidate): candidate is NavRailGroupPanel => candidate.kind === 'group' && candidate.id === id,
  );
  assert.ok(item, `缺少 ${id} 分组`);
  return item;
}

/** 面板内的全部链接，平铺与分组一并展开。 */
function panelLinks(group: NavRailGroupPanel) {
  return [...group.links, ...group.sections.flatMap((section) => section.links)];
}

test('一级菜单固定 7 项，直达与分组判别、顺序与文案都确定', () => {
  const menu = buildNavRailMenu([]);

  assert.deepEqual(menu.items.map((item) => item.id), [
    'home', 'timeline', 'year4', 'year3', 'early', 'misc', 'lab',
  ]);
  assert.deepEqual(menu.items.map((item) => item.kind), [
    'link', 'link', 'group', 'group', 'group', 'group', 'link',
  ]);
  assert.deepEqual(menu.items.map((item) => item.label), [
    '首页', '时间线', '第四年', '第三年', '早期', '杂项', '实验室',
  ]);
  assert.deepEqual(menu.items.map((item) => item.href), [
    '/', '/timeline', '/docs/year4', '/docs/year3', '/docs/early', '/docs/misc', '/lab',
  ]);

  // 没有内容时分组面板仍然存在：各组给出占位文案，杂项保留两个固定入口。
  const year3 = panel(menu, 'year3');
  assert.deepEqual(year3.sections.map((section) => section.label), ['第三学年秋', '第三学年春']);
  assert.deepEqual(year3.sections.map((section) => section.prompt), ['CPS · IT · AIML', '其余课程笔记']);
  assert.deepEqual(year3.sections.map((section) => section.links.length), [0, 0]);
  assert.ok(year3.sections.every((section) => section.emptyText === '暂无已迁移笔记'));
  assert.equal(year3.count, 0);

  const early = panel(menu, 'early');
  assert.deepEqual(early.sections.map((section) => section.label), ['第一学年春', '第二学年秋', '第二学年春']);
  assert.deepEqual(early.sections.map((section) => section.prompt), ['MS', 'CAD', 'EP']);

  const misc = panel(menu, 'misc');
  assert.deepEqual(misc.links.map((link) => link.title), ['金曲', '更新日志']);
  assert.deepEqual(misc.links.map((link) => link.href), ['/docs/misc/golden-songs', '/docs/misc/changelog']);
});

test('第四学年平铺全部已发布文档，按 order、中文自然序标题与链接排序', () => {
  const menu = buildNavRailMenu([
    doc({ route: 'year4', section: 'year4', title: '第四学年', order: 0 }),
    doc({ route: 'year4/algorithms', section: 'year4', title: '算法设计', order: 2 }),
    doc({ route: 'year4/chapter-10', section: 'year4', title: '第 10 章', order: 1 }),
    doc({ route: 'year4/chapter-2', section: 'year4', title: '第 2 章', order: 1 }),
    doc({ route: 'year4/draft', section: 'year4', title: '未完成的草稿', order: 3, draft: true }),
    doc({ route: 'year4/tie-b', section: 'year4', title: '同名', order: 4 }),
    doc({ route: 'year4/tie-a', section: 'year4', title: '同名', order: 4 }),
  ]);

  const year4 = panel(menu, 'year4');
  assert.deepEqual(year4.links.map((link) => link.title), [
    '第 2 章', '第 10 章', '算法设计', '同名', '同名',
  ]);
  assert.deepEqual(year4.links.map((link) => link.href), [
    '/docs/year4/chapter-2',
    '/docs/year4/chapter-10',
    '/docs/year4/algorithms',
    '/docs/year4/tie-a',
    '/docs/year4/tie-b',
  ]);
  assert.equal(year4.count, 5);
  // 分区落地页与草稿都不出现在面板里。
  assert.ok(year4.links.every((link) => link.href !== '/docs/year4'));
  assert.ok(year4.links.every((link) => link.title !== '未完成的草稿'));
});

test('第三学年按显式学期与 CPS / IT / AIML 词边界分秋春，其余进春季', () => {
  const menu = buildNavRailMenu([
    doc({ route: 'year3/it-fundamentals', section: 'year3', title: '计算机基础', category: '通识', order: 0 }),
    doc({ route: 'year3/it-tools', section: 'year3', title: 'IT 工具链', category: '工程', order: 1 }),
    doc({ route: 'year3/aiml', section: 'year3', title: '机器学习入门', category: 'AIML', order: 2 }),
    doc({ route: 'year3/cps-intro', section: 'year3', title: 'CPS 导论', category: 'CPS 基础', order: 3 }),
    doc({ route: 'year3/digital-media', section: 'year3', title: '数字媒体', category: 'Digital Media', order: 4 }),
    doc({ route: 'year3/spring-explicit', section: 'year3', title: '春季课程', category: 'CPS', semester: 'year3-spring', order: 5 }),
    doc({ route: 'year3/unit-2', section: 'year3', title: '单元二', category: '通识', order: 6 }),
    doc({ route: 'year3/fall-explicit', section: 'year3', title: '秋季课程', category: '无关键词', semester: 'year3-fall', order: 7 }),
    doc({ route: 'year3/cps-draft', section: 'year3', title: 'CPS 草稿', category: 'CPS', order: 8, draft: true }),
  ]);

  const [fall, spring] = panel(menu, 'year3').sections;
  assert.deepEqual(fall.links.map((link) => link.title), [
    '计算机基础', 'IT 工具链', '机器学习入门', 'CPS 导论', '秋季课程',
  ]);
  // digital / unit 里的 it 不构成词边界；显式 year3-spring 覆盖 CPS 关键词。
  assert.deepEqual(spring.links.map((link) => link.title), [
    '数字媒体', '春季课程', '单元二',
  ]);
  assert.equal(panel(menu, 'year3').count, 8);
});

test('课程缩写区分大小写：小写英文词不误判，中文紧邻仍命中，路由词元不区分大小写', () => {
  const menu = buildNavRailMenu([
    doc({ route: 'year3/chapter-one', section: 'year3', title: 'Use it carefully', category: '通识', order: 0 }),
    doc({ route: 'year3/chapter-two', section: 'year3', title: 'CPS笔记', category: '通识', order: 1 }),
    doc({ route: 'year3/CPS-Review', section: 'year3', title: '复习', category: '通识', order: 2 }),
    doc({ route: 'early/chapter-three', section: 'early', title: 'ms office tips', category: '通识', order: 3 }),
    doc({ route: 'early/MS-Office', section: 'early', title: '办公套件', category: '通识', order: 4 }),
  ]);

  const [fall, spring] = panel(menu, 'year3').sections;
  // 小写 it 只是英文措辞：留在春季，不再被当成 IT 课程。
  assert.deepEqual(spring.links.map((link) => link.title), ['Use it carefully']);
  // 汉字紧邻 CPS 仍是词边界；路由词元按大小写不敏感的精确比对。
  assert.deepEqual(fall.links.map((link) => link.title), ['CPS笔记', '复习']);

  // 小写 ms 同样不命中，只有路由里的 MS 词元归到第一学年春。
  assert.deepEqual(panel(menu, 'early').sections.map((section) => section.links.map((link) => link.title)), [
    ['办公套件'], [], [], ['ms office tips'],
  ]);
});

test('早期笔记按 MS / CAD / EP 归类，显式学期优先，未命中的进其他早期笔记', () => {
  const menu = buildNavRailMenu([
    doc({ route: 'early', section: 'early', title: '早期笔记', order: 0 }),
    doc({ route: 'early/algebra', section: 'early', title: '线性代数', category: '数学', semester: 'year1-spring', order: 1 }),
    doc({ route: 'early/ms-project', section: 'early', title: 'MS 项目管理', category: '管理学', order: 2 }),
    doc({ route: 'early/cad-drawing', section: 'early', title: '工程制图', category: 'CAD 基础', order: 3 }),
    doc({ route: 'early/ep-lab', section: 'early', title: '电子实验', category: '实验', order: 4 }),
    doc({ route: 'early/ms-explicit', section: 'early', title: '统计推断', category: 'CAD', semester: 'year1-spring', order: 5 }),
    doc({ route: 'early/untagged', section: 'early', title: '读书笔记', category: '通识', order: 6 }),
    doc({ route: 'early/cad-draft', section: 'early', title: 'CAD 草稿', category: 'CAD', draft: true }),
  ]);

  const sections = panel(menu, 'early').sections;
  assert.deepEqual(sections.map((section) => section.id), [
    'year1-spring', 'year2-fall', 'year2-spring', 'early-others',
  ]);
  assert.deepEqual(sections[0].links.map((link) => link.title), ['线性代数', 'MS 项目管理', '统计推断']);
  assert.deepEqual(sections[1].links.map((link) => link.title), ['工程制图']);
  assert.deepEqual(sections[2].links.map((link) => link.title), ['电子实验']);
  assert.deepEqual(sections[3].links.map((link) => link.title), ['读书笔记']);
  assert.equal(panel(menu, 'early').count, 6);
});

test('杂项固定金曲与更新日志在前，其余文档按 order 追加且不重复', () => {
  const menu = buildNavRailMenu([
    doc({ route: 'misc', section: 'misc', title: '杂项', category: '分区导览', order: 0 }),
    doc({ route: 'misc/golden-songs', section: 'misc', title: '金曲', order: 1 }),
    doc({ route: 'misc/changelog', section: 'misc', title: '更新日志', order: 2 }),
    doc({ route: 'misc/tools', section: 'misc', title: '工具', order: 2 }),
    doc({ route: 'misc/reading-list', section: 'misc', title: '书单', order: 3 }),
    doc({ route: 'misc/draft', section: 'misc', title: '草稿', order: 4, draft: true }),
  ]);

  const misc = panel(menu, 'misc');
  assert.deepEqual(misc.links.map((link) => link.title), ['金曲', '更新日志', '工具', '书单']);
  assert.equal(misc.count, 4);
  assert.equal(new Set(misc.links.map((link) => link.href)).size, misc.links.length);
});

test('草稿与分区落地页在所有面板中都被过滤', () => {
  const menu = buildNavRailMenu([
    doc({ route: 'year4', section: 'year4', title: '第四学年' }),
    doc({ route: 'year3', section: 'year3', title: '第三学年', category: 'CPS' }),
    doc({ route: 'early', section: 'early', title: '早期笔记', category: 'MS' }),
    doc({ route: 'misc', section: 'misc', title: '杂项' }),
    doc({ route: 'year4/draft', section: 'year4', title: '草稿', draft: true }),
    doc({ route: 'year3/draft', section: 'year3', title: '草稿', category: 'CPS', draft: true }),
    doc({ route: 'early/draft', section: 'early', title: '草稿', category: 'MS', draft: true }),
    doc({ route: 'misc/draft', section: 'misc', title: '草稿', draft: true }),
  ]);

  for (const id of ['year4', 'year3', 'early'] as const) {
    assert.equal(panelLinks(panel(menu, id)).length, 0, `${id} 不应有链接`);
  }
  assert.deepEqual(panel(menu, 'misc').links.map((link) => link.title), ['金曲', '更新日志']);
});

test('全量 href 覆盖一级项、面板链接与两个固定杂项入口且无重复', () => {
  const menu = buildNavRailMenu([
    doc({ route: 'year4/algorithms', section: 'year4', title: '算法设计' }),
    doc({ route: 'misc/golden-songs', section: 'misc', title: '金曲' }),
  ]);

  assert.equal(new Set(menu.hrefs).size, menu.hrefs.length);
  for (const href of [
    '/', '/timeline', '/lab',
    '/docs/year4', '/docs/year3', '/docs/early', '/docs/misc',
    '/docs/year4/algorithms', '/docs/misc/golden-songs', '/docs/misc/changelog',
  ]) {
    assert.ok(menu.hrefs.includes(href), `缺少链接 ${href}`);
  }
});

test('resolveActiveNavItem 命中直达页、面板链接、分区前缀与空结果', () => {
  const menu = buildNavRailMenu([
    doc({ route: 'year4/algorithms', section: 'year4', title: '算法设计' }),
    doc({ route: 'year3/cps-intro', section: 'year3', title: 'CPS 导论', category: 'CPS' }),
    doc({ route: 'misc/golden-songs', section: 'misc', title: '金曲' }),
  ]);

  assert.deepEqual(resolveActiveNavItem('/', menu), { id: 'home', href: '/', pageHref: '/' });
  assert.deepEqual(resolveActiveNavItem('/timeline', menu), { id: 'timeline', href: '/timeline', pageHref: '/timeline' });
  assert.deepEqual(resolveActiveNavItem('/timeline/', menu), { id: 'timeline', href: '/timeline', pageHref: '/timeline' });
  assert.deepEqual(resolveActiveNavItem('/lab', menu), { id: 'lab', href: '/lab', pageHref: '/lab' });

  assert.deepEqual(resolveActiveNavItem('/docs/year4/algorithms', menu), {
    id: 'year4', href: '/docs/year4', pageHref: '/docs/year4/algorithms',
  });
  assert.deepEqual(resolveActiveNavItem('/docs/misc/golden-songs', menu), {
    id: 'misc', href: '/docs/misc', pageHref: '/docs/misc/golden-songs',
  });
  assert.deepEqual(resolveActiveNavItem('/docs/misc/golden-songs/', menu), {
    id: 'misc', href: '/docs/misc', pageHref: '/docs/misc/golden-songs',
  });
  // 面板里没有列出的深链仍按分区前缀归属到一级分组。
  assert.deepEqual(resolveActiveNavItem('/docs/year3/spring/lesson-1', menu), {
    id: 'year3', href: '/docs/year3', pageHref: '/docs/year3/spring/lesson-1',
  });
  assert.deepEqual(resolveActiveNavItem('/docs/early/ms-101', menu), {
    id: 'early', href: '/docs/early', pageHref: '/docs/early/ms-101',
  });
  // 分区落地页本身也属于该分组。
  assert.deepEqual(resolveActiveNavItem('/docs/year3', menu), {
    id: 'year3', href: '/docs/year3', pageHref: '/docs/year3',
  });

  assert.equal(resolveActiveNavItem('/docs/guide', menu), null);
  assert.equal(resolveActiveNavItem('/lab/experiment', menu), null);
  assert.equal(resolveActiveNavItem('/unknown', menu), null);
});
