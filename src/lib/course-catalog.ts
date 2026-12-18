import { sectionOrder, sidebarSections } from '../config/site';
import { courses as presets, type CourseNode, type CourseSpec } from '../data/courses';
import type { DocWithRoute } from './docs';
import { docHref, sourceToRoute } from './doc-routes';

const collator = new Intl.Collator('zh-CN', { numeric: true });
const dir = (id: string) => id.slice(0, id.lastIndexOf('/'));
const isLanding = (id: string) => /(?:^|\/)index\.mdx?$/i.test(id);

/**
 * 旧站的中文短标题和章节分组作为编辑信息保留。只认当前存在的文件，
 * 新文件进入同目录的分组，新子目录按实际层级展开。全过程不修改预设。
 */
export function courseChildren(course: CourseSpec, docs: readonly DocWithRoute[]): CourseNode[] {
  const byId = new Map(docs.map(doc => [doc.id, doc]));
  const claimed = new Set([course.landingId]);
  const root = dir(course.landingId);
  const folders = new Map<string, CourseNode[]>();
  function copy(nodes: readonly CourseNode[]): CourseNode[] {
    const result: CourseNode[] = [];
    for (const node of nodes) {
      if (node.kind === 'group') {
        result.push({ ...node, children: copy(node.children) });
      } else {
        const folder = dir(node.id);
        if (folder !== root && !folders.has(folder)) folders.set(folder, result);
        if (!byId.has(node.id) || claimed.has(node.id)) continue;
        claimed.add(node.id);
        result.push(node);
      }
    }
    return result;
  }
  const tree = copy(course.children);
  const overview = tree.find(node => node.kind === 'group' && (node.label.endsWith('课程总览') || node.label === course.title));
  folders.set(root, overview?.kind === 'group' ? overview.children : tree);
  function folderNodes(folder: string): CourseNode[] {
    const existing = folders.get(folder);
    if (existing) return existing;
    const children: CourseNode[] = [];
    folderNodes(dir(folder)).push({ kind: 'group', id: folder, label: folder.split('/').at(-1)!, children });
    folders.set(folder, children);
    return children;
  }
  const additions = docs.filter(doc => !claimed.has(doc.id))
    .sort((a, b) => a.data.order - b.data.order || collator.compare(a.id, b.id));
  for (const doc of additions) {
    const siblings = folderNodes(dir(doc.id));
    const index = siblings.findIndex(node => node.kind === 'doc' && byId.get(node.id)!.data.order > doc.data.order);
    siblings.splice(index < 0 ? siblings.length : index, 0, { kind: 'doc', id: doc.id });
  }
  return tree;
}

/** 没有 index 文件的新课程也有可访问的首页，且不会在笔记目录内写回任何文件。 */
function virtualLanding(course: CourseSpec): DocWithRoute {
  const { landingId: id, section, semester, title, category } = course;
  const route = sourceToRoute(id);
  return {
    id, route, href: docHref(route), collection: 'docs', generated: true,
    data: {
      section, semester, category, title, courseId: course.id, description: title + '的课程笔记',
      order: 0, docMeta: false, pdf: false, legacy: false, stub: false, draft: false, math: false,
      search: { text: '', headings: [] },
    },
  };
}

/** 所有入口共用同一批已发布文档和课程。学年下的第一级目录即课程。 */
export function buildLibrary(entries: readonly DocWithRoute[], dates: ReadonlyMap<string, Date> = new Map()) {
  const docs = entries.filter(doc => !doc.data.draft).map(doc => ({ ...doc, data: { ...doc.data } }));
  const byFolder = new Map<string, DocWithRoute[]>();
  const known = new Map(presets.filter(course => isLanding(course.landingId)).map(course => [dir(course.landingId), course]));
  const used = new Set(presets.map(course => course.id));
  const courses: CourseSpec[] = [];
  for (const doc of docs) {
    const { data, id } = doc;
    const [section, folder, child] = id.split('/');
    if (!isLanding(id)) data.updatedAt ??= dates.get(id);
    if (child && (section === 'year4' || section === 'year3' || section === 'early' || (section === 'misc' && folder === 'golden-songs'))) {
      const key = section + '/' + folder;
      const bucket = byFolder.get(key) ?? [];
      bucket.push(doc);
      byFolder.set(key, bucket);
    } else {
      if (data.section === 'notes') data.courseId = undefined;
      data.category ||= section === 'notes' && child ? folder : sidebarSections[data.section].label;
    }
  }

  for (const [path, bucket] of byFolder) {
    const preset = known.get(path);
    const [section, folder] = path.split('/') as [CourseSpec['section'], string];
    const landing = bucket.find(doc => isLanding(doc.id) && dir(doc.id) === path);
    const title = landing?.data.title || folder;
    const spec: CourseSpec = preset ?? {
      id: used.has(folder) ? path : folder, section, title, category: landing?.data.category || title,
      shortName: landing?.data.courseCode || folder.toUpperCase(),
      landingId: path + '/index.md', order: landing?.data.order ?? 100,
      semester: landing?.data.semester ?? bucket.find(doc => doc.data.semester)?.data.semester,
      children: [],
    };
    used.add(spec.id);
    const course = { ...spec, landingId: landing?.id ?? (path + '/index.md') };
    for (const doc of bucket) {
      const { data, id } = doc;
      doc.courseTitle = course.title;
      data.courseId = course.id;
      data.section = course.section;
      data.semester = course.semester;
      data.category ||= course.category;
      if (id.startsWith(path + '/legacy/')) data.legacy = true;
    }
    if (!landing) docs.push(virtualLanding(course));
    course.children = courseChildren(course, bucket);
    courses.push(course);
  }
  // 更新日志等单页入口不以文件夹为单位。
  for (const spec of presets) {
    if (!isLanding(spec.landingId) && docs.some(doc => doc.id === spec.landingId)) courses.push(spec);
  }
  courses.sort((a, b) => sectionOrder.indexOf(a.section) - sectionOrder.indexOf(b.section)
    || a.order - b.order || collator.compare(a.title, b.title));
  return { docs, courses };
}
