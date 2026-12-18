import assert from 'node:assert/strict';
import { test } from 'node:test';
import { extractDocPlainText, extractDocText } from '../src/lib/doc-text';

function mdx(source: string): string {
  return extractDocPlainText(source, 'src/content/docs/syntax/sample.mdx');
}

test('MDX 从正文语法树提取检索标题，保留展示标点并排除代码和锚点', () => {
  const source = "## 欧姆定律 Ohm's Law {#ohm}\n\n### **推导**\n\n```md\n## 代码示例\n```\n";
  const { text, headings } = extractDocText(source, 'sample.mdx');
  assert.deepEqual(headings, ['欧姆定律 Ohm’s Law', '推导']);
  assert.ok(text.includes("Ohm's Law"));
  assert.ok(!text.includes('#ohm'));
});

test('JSX 只提取白名单里的字符串属性', () => {
  const text = mdx([
    '<SongCard',
    '  title="夜曲"',
    '  artist="周杰伦"',
    '  album="十一月的萧邦"',
    '  lyricPreview="一群嗜血的蚂蚁"',
    '  translationPreview="译文预览"',
    '  coverAlt="专辑封面"',
    '  hidden="不该进索引"',
    '/>',
    '',
  ].join('\n'));

  for (const value of ['夜曲', '周杰伦', '十一月的萧邦', '一群嗜血的蚂蚁', '译文预览', '专辑封面']) {
    assert.ok(text.includes(value), `缺少白名单属性文本：${value}`);
  }
  assert.ok(!text.includes('不该进索引'), '白名单外的属性泄漏进了索引');
});

test('表达式属性不求值，也不会进入索引', () => {
  const text = mdx('<MindMap title="总览" source={{ root: "不该出现" }} nodes={1 + 1} />\n');
  assert.ok(text.includes('总览'));
  assert.ok(!text.includes('不该出现'));
  assert.ok(!text.includes('root'));
});

test('LyricLine 的 original 剥离 Ruby 读音', () => {
  const text = mdx('<LyricLine original="青空(あおぞら)の向こう" translation="天空的彼方" />\n');

  assert.ok(text.includes('青空の向こう'));
  assert.ok(!text.includes('あおぞら'));
  assert.ok(text.includes('天空的彼方'));
});

test('竖线写法的 Ruby 同样只保留汉字', () => {
  const vertical = mdx('<LyricLine original="|時間(じかん)が止まる" />\n');
  const fullWidth = mdx('<LyricLine original="｜時間(じかん)が止まる" />\n');

  assert.ok(vertical.includes('時間が止まる'));
  assert.ok(!vertical.includes('じかん'));
  assert.ok(fullWidth.includes('時間が止まる'));
  assert.ok(!fullWidth.includes('じかん'));
});

test('子节点已有 slot="translation" 时跳过 translation 属性防重复', () => {
  const text = mdx([
    '<LyricLine original="時間" translation="属性译文">',
    '  <span slot="translation">子元素译文</span>',
    '</LyricLine>',
    '',
  ].join('\n'));

  assert.ok(text.includes('時間'));
  assert.ok(text.includes('子元素译文'));
  assert.ok(!text.includes('属性译文'));
});

test('课程首页从独立配图和第一张歌词卡提取题记，专辑图与示例不参与', () => {
  const body = [
    "import album from './album.jpg';",
    '',
    '```mdx',
    '![示例](./example.jpg)',
    '<CourseIndex hideCover={false} />',
    '```',
    '',
    '<LyricCard title="题记" albumCover={album}>',
    '  <LyricLine original="原文" translation="第一句，" />',
    '  <LyricLine translation="旧译文"><span slot="translation">第二句。</span></LyricLine>',
    '</LyricCard>',
    '',
    '<CourseIndex hideCover groups={[]} />',
    '',
    '行内 ![小图](./inline.png)',
    '',
    '![远程图片](https://example.com/remote.jpg)',
    '',
    '![配图](./attachments/index/cover.jpg)',
    '',
    '![另一张图](./attachments/index/other.jpg)',
  ].join('\n');
  const result = extractDocText(body, 'year4/example/index.mdx');
  assert.deepEqual(result.artwork, {
    cover: './attachments/index/cover.jpg', coverAlt: '配图', note: '第一句，第二句。', hideCover: true,
  });
  assert.equal(result.inlineIndex, true);
  assert.doesNotMatch(result.text, /album\.jpg|cover\.jpg|旧译文/);
  assert.equal(extractDocText(body, 'year4/example/lecture.mdx').artwork, undefined);
});

test('首页题记无译文时保留原文基字，缺少配图或歌词时不生成替代封面', () => {
  const card = '<LyricCard albumCover={album}>\n  <LyricLine original="青空(あおぞら)" />\n</LyricCard>';
  const image = '![天空](./sky.jpg)';
  const read = (body: string) => extractDocText(body, 'index.mdx').artwork;
  assert.equal(read(card), undefined);
  assert.equal(read(image), undefined);
  assert.equal(read(card.replace('"青空(あおぞら)"', '{expression}') + '\n\n' + image), undefined);
  const pair = [card, image].join('\n\n');
  assert.equal(read(pair)?.note, '青空');
  assert.equal(read(pair + '\n\n<CourseIndex hideCover={true} />')?.hideCover, true);
  assert.equal(read(pair + '\n\n<CourseIndex hideCover={false} />')?.hideCover, false);
});

test('空白 MDX 返回空串，不跌落正则兜底泄漏源码', () => {
  const text = mdx([
    "import Layout from '../layouts/Demo.astro';",
    '',
    "export const meta = { title: '示例' };",
    '',
  ].join('\n'));

  assert.equal(text, '');
  assert.ok(!text.includes('import'));
  assert.ok(!text.includes('export'));
});

test('mindmap 代码块的标题从 info string 里补回正文', () => {
  const source = [
    '```mindmap CPS 复习总览',
    'mindmap',
    '  root((CPS))',
    '```',
    '',
  ].join('\n');
  const text = mdx(source);

  assert.ok(text.includes('CPS 复习总览'));
  assert.ok(text.includes('root((CPS))'));
});

test('AST 路径不剥离正文里的 ::: 围栏文本', () => {
  const source = [
    '```text',
    ':::definition',
    '正文',
    ':::',
    '```',
    '',
  ].join('\n');
  const text = mdx(source);

  assert.ok(text.includes(':::definition'), '代码块里的 ::: 被误删');
});

test('普通 Markdown 的标题、链接与公式都进入索引', () => {
  const text = extractDocPlainText([
    '## 谱定理',
    '',
    '见 [文档](./guide.md)，公式 $H(X)$ 与图片 ![封面](./cover.png)。',
    '',
  ].join('\n'), 'src/content/docs/notes/sample.md');

  assert.ok(text.includes('谱定理'));
  assert.ok(text.includes('文档'));
  assert.ok(text.includes('H(X)'));
  assert.ok(text.includes('封面'));
});
