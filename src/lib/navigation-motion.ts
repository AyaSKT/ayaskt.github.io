/** 课程和分区来自静态页面，不能靠 URL 层数判断（旧课纲、中文路径、嵌套讲义）。 */
export interface MotionPage {
  rail: number;
  section?: string;
  course?: string;
  courseOrder: number;
  docOrder: number;
}

export type MotionSource = 'rail' | 'search' | 'content';
export type MotionKind = 'lesson' | 'course' | 'rail' | 'detail' | 'article' | 'search';

export function navigationMotion(from: MotionPage, to: MotionPage, source: MotionSource, back: boolean) {
  const result = (kind: MotionKind, delta = 0) => ({ kind, reverse: delta ? delta < 0 : back });
  if (from.course && to.course && from.section !== 'misc' && to.section !== 'misc') {
    if (from.course === to.course) return result('lesson', to.docOrder - from.docOrder);
    return result('course', to.courseOrder - from.courseOrder);
  }
  if (source === 'search') return result('search');
  // 从书架/时间线打开笔记，返回时按相反方向合上。
  if (source !== 'rail' && Boolean(from.section) !== Boolean(to.section)) {
    return result('detail', to.section ? 1 : -1);
  }
  if (source === 'rail' || from.rail !== to.rail || from.section !== to.section) {
    return result('rail', to.rail - from.rail);
  }
  return result('article', to.docOrder - from.docOrder);
}
