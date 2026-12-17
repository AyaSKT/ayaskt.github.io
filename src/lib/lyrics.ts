/**
 * 歌词与作品标题的共享规则：读音拆分、书名号判定、外链校验都收在这里。
 *
 * - 只有纯函数，import 的 `ImageMetadata` 是纯类型（编译期擦除），
 *   因此测试脚本与构建期代码都能直接调用，不需要 astro 运行期；
 * - 页面和搜索索引共用读音解析，拆分基字不会改变可检索的原文。
 */
import type { ImageMetadata } from 'astro';

/** 统一图片来源：构建期导入的图片元数据，或公共路径 / 远程地址字符串。 */
export type ContentImageSource = ImageMetadata | string;

/** 作品标题的排版风格；auto 表示交给语言判定。 */
export type TitleStyle =
  | 'auto'
  | 'plain'
  | 'italic'
  | 'cn-book'
  | 'ja-kagi'
  | 'ja-double-kagi'
  | 'guillemet'
  | 'french-guillemet'
  | 'double-quote'
  | 'single-quote'
  | 'german-quote';

/** 假名注音的初始与可切换状态：open / show 为开，auto / hide / none 为关。 */
export type FuriganaMode = 'auto' | 'open' | 'show' | 'hide' | 'none';

/** 封面蒙层上的文字取向：auto 与 light 走深底浅字，dark 走浅底深字。 */
export type TextTone = 'auto' | 'light' | 'dark';

/** 作品标题的三个入参，卡片与封面共用同一份契约。 */
export interface WorkTitleProps {
  title: string;
  lang?: string;
  style?: TitleStyle;
}

/** 读音标注的最小单元：纯文本，或「基字 + 读音」的 ruby 片段。 */
export type RubyToken =
  | { kind: 'text'; value: string }
  | { kind: 'ruby'; base: string; reading: string };

/** 标题格式化结果：引号成对给出，`text` 已经拼好，模板里不再做字符串运算。 */
export interface FormattedWorkTitle {
  title: string;
  style: TitleStyle;
  open: string;
  close: string;
  text: string;
}

/** 汉字：读音括号前必须含汉字，`SVD(特異値分解)`、`f(x)` 才不会被误拆。 */
const HAN = /\p{Script=Han}/u;

/**
 * 歌词读音标注：`青空(あおぞら)`、`|時間(じかん)`、`｜時間(じかん)`。
 * 读音部分只允许假名、长音符与间隔符。
 */
const RUBY = /[|｜]?([^\s()（）|｜]+)[(（]([\p{Script=Hiragana}\p{Script=Katakana}\u30fc\u30fb]+)[)）]/gu;

// 无显式边界时只给词尾的连续汉字注音。保留「一ヶ月」等词里的小假名。
const HAN_SUFFIX = /[\p{Script=Han}ヶヵ〆]*\p{Script=Han}$/u;

/** 与语言主标签对应的默认标题风格；表外语言一律落到 auto。 */
const LANG_TITLE_STYLE: Readonly<Record<string, TitleStyle>> = {
  zh: 'cn-book',
  ja: 'ja-kagi',
  fr: 'french-guillemet',
  de: 'german-quote',
  ru: 'guillemet',
  uk: 'guillemet',
  bg: 'guillemet',
  sr: 'guillemet',
  es: 'guillemet',
  it: 'guillemet',
  pt: 'guillemet',
  en: 'italic',
};

/** `Record` 的键必须是具体风格，auto 由调用方先归一化成 plain。 */
type ConcreteTitleStyle = Exclude<TitleStyle, 'auto'>;

/** 引号对：plain 与 italic 不套引号；法式引号内侧是 U+00A0，避免书名号被折行拆开。 */
const QUOTE_PAIRS: Readonly<Record<ConcreteTitleStyle, { open: string; close: string }>> = {
  plain: { open: '', close: '' },
  italic: { open: '', close: '' },
  'cn-book': { open: '《', close: '》' },
  'ja-kagi': { open: '「', close: '」' },
  'ja-double-kagi': { open: '『', close: '』' },
  guillemet: { open: '« ', close: ' »' },
  'french-guillemet': { open: '«\u00A0', close: '\u00A0»' },
  'double-quote': { open: '“', close: '”' },
  'single-quote': { open: '‘', close: '’' },
  'german-quote': { open: '„', close: '“' },
};

/** 追加纯文本片段：相邻文本合并，空片段丢弃。 */
function pushText(tokens: RubyToken[], value: string): void {
  if (!value) return;
  const last = tokens[tokens.length - 1];
  if (last?.kind === 'text') {
    tokens[tokens.length - 1] = { kind: 'text', value: last.value + value };
    return;
  }
  tokens.push({ kind: 'text', value });
}

/**
 * 把 `漢字(かな)` 形式的歌词拆成 token 序列。
 *
 * - 只有「读音全为假名」且「基字含汉字」时才切开，其余括号原样留在文本里；
 * - 前导竖线（`|` 或 `｜`）显式声明基字边界，竖线本身不进入 token；
 * - 全部 token 的 base / value 拼接后，等于原文去掉被消费的竖线，渲染不丢字。
 */
export function parseRubyShorthand(text: string): RubyToken[] {
  const tokens: RubyToken[] = [];
  if (typeof text !== 'string' || !text) return tokens;
  // 每次调用新建正则：避免共享 lastIndex 让并发调用互相干扰。
  const pattern = new RegExp(RUBY.source, RUBY.flags);
  let cursor = 0;
  for (const match of text.matchAll(pattern)) {
    const [whole, candidate, reading] = match;
    if (!whole || !candidate || !reading || !HAN.test(candidate)) continue;
    const index = match.index ?? 0;
    if (index > cursor) pushText(tokens, text.slice(cursor, index));
    // 「の下(した)」中的「の」应能在窄屏单独换行。显式标注和以送假名结尾的词保留原边界。
    const explicit = whole.startsWith('|') || whole.startsWith('｜');
    const base = explicit ? candidate : HAN_SUFFIX.exec(candidate)?.[0] ?? candidate;
    pushText(tokens, candidate.slice(0, candidate.length - base.length));
    tokens.push({ kind: 'ruby', base, reading });
    cursor = index + whole.length;
  }
  if (cursor < text.length) pushText(tokens, text.slice(cursor));
  return tokens;
}

/**
 * 取歌词的可见文字：ruby 只留基字，纯文本原样。
 * 与 `lib/doc-text` 的 stripRuby 行为一致，正文索引与页面渲染因此读的是同一份字。
 */
export function rubyBaseText(text: string): string {
  return parseRubyShorthand(text)
    .map((token) => (token.kind === 'ruby' ? token.base : token.value))
    .join('');
}

/** 按语言主标签挑默认标题风格：`zh-Hant` 取 `zh`，未知语言返回 auto。 */
export function resolveTitleStyle(lang?: string): TitleStyle {
  if (typeof lang !== 'string') return 'auto';
  const primary = lang.trim().toLowerCase().split(/[-_]/)[0] ?? '';
  return LANG_TITLE_STYLE[primary] ?? 'auto';
}

/** auto 没有具体引号，归一化成 plain；作者写错的风格同样退回 plain，不让标题消失。 */
function quotePair(style: TitleStyle): { open: string; close: string } {
  if (style === 'auto') return QUOTE_PAIRS.plain;
  return QUOTE_PAIRS[style] ?? QUOTE_PAIRS.plain;
}

/**
 * 组装带书名号的标题。
 *
 * 显式 style 优先于语言判定；两者都没有结果时落到 plain。
 * 标题为空串或全空白时返回空引号，模板据此整块跳过标题，绝不渲染空的「」。
 */
export function formatWorkTitle(input: WorkTitleProps): FormattedWorkTitle {
  const raw = typeof input?.title === 'string' ? input.title.trim() : '';
  const requested = input?.style && input.style !== 'auto' ? input.style : resolveTitleStyle(input?.lang);
  const style: TitleStyle = requested === 'auto' ? 'plain' : requested;
  const { open, close } = quotePair(style);
  if (!raw) return { title: '', style, open: '', close: '', text: '' };
  return { title: raw, style, open, close, text: `${open}${raw}${close}` };
}

/**
 * 只放行绝对 http(s) 地址。
 * 空串、相对路径、`javascript:`、`data:` 与解析失败一律返回 undefined，
 * 调用方据此整条跳过外链，不给无效链接留位置。
 */
export function sanitizeHttpUrl(url?: string): string | undefined {
  if (typeof url !== 'string') return undefined;
  const raw = url.trim();
  if (!raw) return undefined;
  try {
    const { protocol } = new URL(raw);
    if (protocol !== 'http:' && protocol !== 'https:') return undefined;
    return raw;
  } catch {
    return undefined;
  }
}
