import assert from 'node:assert/strict';
import { test } from 'node:test';
import { wsnGroups } from '../src/data/wsn';
import { buildLibrary } from '../src/lib/course-catalog';
import { managedCourseGroups, resolveCourseGroups } from '../src/lib/course-index';
import { buildCourseNavigation } from '../src/lib/course-navigation';
import { docHref, sourceToRoute } from '../src/lib/doc-routes';
import { extractDocText } from '../src/lib/doc-text';
import type { DocWithRoute } from '../src/lib/docs';
import { splitCourse } from '../src/lib/home-library';
import { buildNavRailMenu, resolveActiveNavItem } from '../src/lib/nav-rail';
import { buildTimeline } from '../src/lib/timeline';

function note(id: string, data: Partial<DocWithRoute['data']> = {}): DocWithRoute {
  const route = sourceToRoute(id);
  return {
    id, route, href: docHref(route), collection: 'docs',
    data: {
      title: id, description: '', category: '', section: 'notes', order: 100, math: false,
      docMeta: true, pdf: true, draft: false, legacy: false, stub: false, ...data,
    },
  };
}

test('课程目录由实际文件决定，手写短标题、卡片与新讲义共存，撤稿不会留下空链接', () => {
  const landing = note('year4/cc/index.mdx');
  const first = note('year4/cc/lecture-1.md', { title: 'Introduction', order: 2 });
  const probe = note('year4/cc/lecture-7.md', { title: '卷积码', titleEn: 'Convolutional Codes' });
  const other = note('year4/cc/lecture-10.md');
  const listed = [{ title: '基础概念', items: [
    { id: first.id, title: '编码理论导论', subtitle: 'Introduction' },
    { id: 'year4/cc/lecture-2.md', title: '已删除' },
  ] }];
  const sources = [landing, other, probe, first];
  const { docs, courses } = buildLibrary(sources);
  const { pages } = buildCourseNavigation(docs, courses);
  const page = pages.get(probe.id)!;
  assert.equal(page.prev?.id, first.id);
  assert.equal(page.next?.id, other.id);
  assert.equal(page.tree[0].children[0].label, '1 编码理论导论');
  const groups = managedCourseGroups(courses[0], docs, listed);
  const cards = resolveCourseGroups(docs, { groups }).flatMap(g => g.items);
  assert.deepEqual(cards.map(item => item.id), [first.id, probe.id, other.id]);
  assert.equal(cards[0].title, '编码理论导论');
  assert.equal(cards[1].subtitle, 'Convolutional Codes');
  assert.equal(cards[1].code, 'Lecture 07');
  const next = buildLibrary([landing, note(first.id, { draft: true })]);
  assert.deepEqual(managedCourseGroups(next.courses[0], next.docs, listed), []);
  assert.equal(buildCourseNavigation(next.docs, next.courses).pages.get(landing.id)?.next, undefined);
  assert.equal(probe.data.courseId, undefined);
});

test('同目录的新讲义继承课程学期、章节与卡片分组，order 可以插入旧课纲中间', () => {
  const a = note('year3/cps/part-1/cps-lecture-1-introduction.md', { order: 2 });
  const b = note('year3/cps/part-1/cps-lecture-2-review-of-signals-and-systems.md', { order: 3 });
  const review = note('year3/cps/part-1/exercise.md', { order: 2.5, category: '习题' });
  const dates = new Map([[review.id, new Date('2027-01-01')]]);
  const { docs, courses } = buildLibrary([a, b, review], dates);
  const { data } = docs.find(doc => doc.id === review.id)!;
  assert.equal(data.courseId, 'cps');
  assert.equal(data.section, 'year3');
  assert.equal(data.semester, 'year3-fall');
  const page = buildCourseNavigation(docs, courses).pages.get(review.id)!;
  assert.match(page.breadcrumb[3].label, /信号/);
  assert.equal(page.prev?.id, a.id);
  assert.equal(page.next?.id, b.id);
  const groups = managedCourseGroups(courses[0], docs, [{ title: '基础', items: [{ id: a.id }] }]);
  assert.deepEqual(groups.map(g => g.items.map(item => item.id)), [[a.id, review.id, b.id]]);
  const entries = buildTimeline(docs, { title: '', kicker: '', sections: ['year3'] });
  assert.equal(entries[0].course, '通信原理与系统 CPS');
});

test('WSN 书架和学年菜单带缩写，侧栏按首页主题分 Part，跨组翻页且保留新增讲义', () => {
  const landing = note('year4/wsn/index.mdx', { title: '无线传感器网络' });
  const lectures = wsnGroups.flatMap(group => group.items.map(item => note(item.id)));
  const extra = note('year4/wsn/review.md');
  const { docs, courses } = buildLibrary([extra, ...lectures.reverse(), landing]);
  const course = courses[0];
  assert.deepEqual(splitCourse(course.title), { name: '无线传感器网络', code: 'WSN' });
  const panel = buildNavRailMenu(docs, courses).items.find(item => item.id === 'year4');
  assert.ok(panel?.kind === 'group');
  assert.equal(panel.links[0].title, '无线传感器网络 WSN');

  const { pages } = buildCourseNavigation(docs, courses);
  const sidebar = pages.get(landing.id)!.tree[0].children;
  const cards = managedCourseGroups(course, docs, wsnGroups);
  for (const [index, { part, title }] of wsnGroups.entries()) {
    assert.equal(sidebar[index].label, `Part ${part} ${title}`);
    assert.deepEqual(sidebar[index].children.map(node => node.id), cards[index].items.map(item => item.id));
  }
  assert.equal(pages.get('year4/wsn/lecture-7.md')?.next?.id, 'year4/wsn/lecture-9.md');
  assert.equal(pages.get('year4/wsn/lecture-13.md')?.prev?.id, 'year4/wsn/lecture-12.md');
  assert.equal(sidebar.at(-1)?.id, extra.id);
  assert.equal(cards.at(-1)?.items[0].id, extra.id);
});

test('新课程零配置生成首页，中文路径高亮、同名子目录、复合讲次和纯草稿目录', () => {
  const a = note('year3/天线/docs/复习/lecture-1-2.md');
  const b = note('year3/天线/实验/复习/lecture-1-3.md');
  const { courses, docs } = buildLibrary([a, b, note('year3/another/intro.md', { draft: true })]);
  assert.equal(courses.length, 1);
  const landing = docs.find(doc => doc.generated)!;
  assert.equal(landing.href, '/docs/year3/天线');
  assert.equal(a.href, '/docs/year3/天线/docs/复习/lecture-1-2');
  const menu = buildNavRailMenu(docs, courses);
  assert.equal(resolveActiveNavItem(encodeURI(a.href), menu)?.matchedHref, landing.href);
  const groups = managedCourseGroups(courses[0], docs);
  assert.deepEqual(Object.fromEntries(groups.map(g => [g.title, g.items.map(item => item.code)])), {
    'docs · 复习': ['Lecture 01-2'],
    '实验 · 复习': ['Lecture 01-3'],
  });
  const custom = buildLibrary([a, note(landing.id, { title: '天线原理', semester: 'year3-spring' })]);
  assert.equal(custom.courses[0].title, '天线原理');
  assert.equal(custom.docs.some(doc => doc.generated), false);
});

test('独立笔记按目录分类，未写日期时使用传入的文件时间，显式日期优先', () => {
  const a = note('notes/信号/one.md');
  const b = note('notes/two.md', { category: '电路', updatedAt: new Date('2020-01-10') });
  const time = new Date('2026-12-16T16:00:00Z');
  const { docs } = buildLibrary([a, b], new Map([[a.id, time], [b.id, time]]));
  assert.deepEqual(docs.map(doc => doc.data.category), ['信号', '电路']);
  assert.equal(docs[0].data.updatedAt, time);
  assert.equal(docs[1].data.updatedAt, b.data.updatedAt);
});

test('标题与内嵌课程索引按语法提取，代码示例不会触发，显式标题保留不同的首章', () => {
  const input = '# **第七讲** {#first}\n\n## 码率\n\n正文';
  const result = extractDocText(input, 'a.md');
  assert.equal(result.title, '第七讲');
  assert.deepEqual(result.headings, ['码率']);
  assert.deepEqual(extractDocText(input, 'a.md', '课程复习').headings, ['第七讲', '码率']);
  assert.equal(extractDocText('<CourseIndex />', 'a.mdx').inlineIndex, true);
  const code = extractDocText('```mdx\n# 示例\n<CourseIndex />\n```', 'a.mdx');
  assert.equal(code.inlineIndex, false);
  assert.equal(code.title, undefined);
});
