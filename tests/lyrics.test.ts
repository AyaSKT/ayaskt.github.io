import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  formatWorkTitle,
  parseRubyShorthand,
  resolveTitleStyle,
  rubyBaseText,
  sanitizeHttpUrl,
  type TitleStyle,
} from '../src/lib/lyrics';

/** token 拼接后应当等于原文去掉被消费的竖线，渲染不丢字。 */
function joined(text: string): string {
  return parseRubyShorthand(text)
    .map((token) => (token.kind === 'ruby' ? token.base : token.value))
    .join('');
}

test('汉字读音拆成 ruby token，其余文本原样保留', () => {
  assert.deepEqual(parseRubyShorthand('青空(あおぞら)の向こう'), [
    { kind: 'ruby', base: '青空', reading: 'あおぞら' },
    { kind: 'text', value: 'の向こう' },
  ]);
});

test('隐式注音只合并末尾汉字，前面的假名与标点仍可换行', () => {
  assert.deepEqual(parseRubyShorthand('寒空(さむぞら)の下(した)で、どこか期待（きたい）'), [
    { kind: 'ruby', base: '寒空', reading: 'さむぞら' },
    { kind: 'text', value: 'の' },
    { kind: 'ruby', base: '下', reading: 'した' },
    { kind: 'text', value: 'で、どこか' },
    { kind: 'ruby', base: '期待', reading: 'きたい' },
  ]);
});

test('显式混写、词尾送假名和小假名计量词保留完整基字', () => {
  for (const [source, base, reading] of [
    ['|心の声(こころのこえ)', '心の声', 'こころのこえ'],
    ['｜取り戻す（とりもどす）', '取り戻す', 'とりもどす'],
    ['話す(はなす)', '話す', 'はなす'],
    ['一ヶ月(いっかげつ)', '一ヶ月', 'いっかげつ'],
    ['日々(ひび)', '日々', 'ひび'],
  ]) {
    assert.deepEqual(parseRubyShorthand(source), [{ kind: 'ruby', base, reading }]);
    assert.equal(rubyBaseText(source), base);
  }
});

test('半角与全角竖线都声明基字边界，自身不进入 token', () => {
  for (const source of ['|時間(じかん)に', '｜時間(じかん)に']) {
    assert.deepEqual(parseRubyShorthand(source), [
      { kind: 'ruby', base: '時間', reading: 'じかん' },
      { kind: 'text', value: 'に' },
    ]);
  }
});

test('括号前没有汉字或读音不是假名时保留括号原文', () => {
  for (const source of ['SVD(特異値分解)', 'f(x)', 'コーヒー(こーひー)', 'GPS (Global)']) {
    assert.deepEqual(parseRubyShorthand(source), [{ kind: 'text', value: source }]);
    assert.equal(rubyBaseText(source), source);
  }
});

test('多段读音与竖线相邻时拼接结果不丢字', () => {
  const source = '夜(よる)の|窓(まど)から';
  assert.equal(joined(source), '夜の窓から');
  assert.equal(rubyBaseText(source), '夜の窓から');

  const piped = '|漢字(かんじ)と|時間(じかん)';
  assert.equal(joined(piped), '漢字と時間');
  assert.equal(parseRubyShorthand(piped).length, 3);
});

test('rubyBaseText 与正文索引使用同一份剥离口径', () => {
  assert.equal(rubyBaseText('青空(あおぞら)の向こう'), '青空の向こう');
  assert.equal(rubyBaseText('まだ|言(い)えない'), 'まだ言えない');
  assert.equal(rubyBaseText(''), '');
});

test('resolveTitleStyle 覆盖全部语言映射', () => {
  const cases: [string | undefined, TitleStyle][] = [
    ['zh', 'cn-book'],
    ['zh-Hant', 'cn-book'],
    ['ZH', 'cn-book'],
    ['ja', 'ja-kagi'],
    ['ja-JP', 'ja-kagi'],
    ['fr', 'french-guillemet'],
    ['de', 'german-quote'],
    ['ru', 'guillemet'],
    ['uk', 'guillemet'],
    ['bg', 'guillemet'],
    ['sr', 'guillemet'],
    ['es', 'guillemet'],
    ['it', 'guillemet'],
    ['pt', 'guillemet'],
    ['en', 'italic'],
    ['ko', 'auto'],
    [undefined, 'auto'],
    ['', 'auto'],
  ];
  for (const [lang, expected] of cases) {
    assert.equal(resolveTitleStyle(lang), expected, `语言 ${String(lang)} 的风格不对`);
  }
});

test('11 种标题风格各自给出正确的引号对', () => {
  const cases: [TitleStyle, string][] = [
    ['plain', '夜行'],
    ['italic', '夜行'],
    ['cn-book', '《夜行》'],
    ['ja-kagi', '「夜行」'],
    ['ja-double-kagi', '『夜行』'],
    ['guillemet', '« 夜行 »'],
    ['french-guillemet', '«\u00A0夜行\u00A0»'],
    ['double-quote', '“夜行”'],
    ['single-quote', '‘夜行’'],
    ['german-quote', '„夜行“'],
  ];
  for (const [style, expected] of cases) {
    const formatted = formatWorkTitle({ title: '夜行', style });
    assert.equal(formatted.style, style);
    assert.equal(formatted.text, expected, `风格 ${style} 的引号不对`);
  }

  // 第 11 种是 auto：没有语言线索时落到 plain，不套任何引号。
  const auto = formatWorkTitle({ title: '夜行', style: 'auto' });
  assert.equal(auto.style, 'plain');
  assert.equal(auto.text, '夜行');
});

test('显式风格优先于语言判定，空标题不产出空书名号', () => {
  const explicit = formatWorkTitle({ title: '夜行', lang: 'ja', style: 'guillemet' });
  assert.equal(explicit.style, 'guillemet');
  assert.equal(explicit.text, '« 夜行 »');

  const byLang = formatWorkTitle({ title: '夜行', lang: 'zh' });
  assert.equal(byLang.text, '《夜行》');

  for (const title of ['', '   ']) {
    const empty = formatWorkTitle({ title, lang: 'zh' });
    assert.equal(empty.open, '');
    assert.equal(empty.close, '');
    assert.equal(empty.text, '');
  }
});

test('sanitizeHttpUrl 只放行 http 与 https', () => {
  assert.equal(sanitizeHttpUrl('https://music.163.com/song?id=1'), 'https://music.163.com/song?id=1');
  assert.equal(sanitizeHttpUrl('  http://example.com/a  '), 'http://example.com/a');

  for (const blocked of ['javascript:alert(1)', 'JavaScript:alert(1)', 'data:text/html,<b>x</b>', '/relative', 'example.com', '', undefined]) {
    assert.equal(sanitizeHttpUrl(blocked), undefined, `应当被拦下：${String(blocked)}`);
  }
});
