import { sidebarSections, type DocSection } from '../config/site';

interface SearchEntry {
  id: string;
  href: string;
  title: string;
  description: string;
  section: DocSection;
  category: string;
  badge: string | null;
  headings: string[];
  body: string;
}

/** 参与打分的字段及其权重顺序：标题 > 章节标题 > 摘要 > 正文 > 分类。 */
interface SearchField {
  text: string;
  weight: number;
}

interface QueryPlan {
  phrases: string[];
  words: string[];
  bigrams: string[];
  pattern: RegExp | undefined;
}

interface SegmentLike {
  segment: string;
  isWordLike?: boolean;
}

const historyKey = 'md3-docs-search-history-v2';
const maxResults = 30;
const snippetLead = 24;
const snippetLength = 150;
const phraseBonus = 320;
const wordBonus = 14;
const bigramFactor = 0.6;
/** 输入聚合窗口：足以合并快速连打，又不至于让结果明显滞后。 */
const inputDebounce = 110;
let indexRequest: Promise<SearchEntry[]> | undefined;
let searchRevision = 0;
let pendingUpdate: ReturnType<typeof setTimeout> | undefined;
let triggerElement: HTMLElement | null = null;
let closingByNavigation = false;
const boundDialogs = new WeakSet<HTMLDialogElement>();

/** 中文按词切分；运行环境不支持时退回空格切分。 */
const segmenterFactory = (Intl as unknown as {
  Segmenter?: new (locales: string, options: { granularity: 'word' }) => { segment: (input: string) => Iterable<SegmentLike> };
}).Segmenter;
const segmenter = segmenterFactory ? new segmenterFactory('zh-CN', { granularity: 'word' }) : undefined;

/**
 * 索引加载完成后一次性算好的小写归一化字段。
 * 打分时逐条按需 `normalize`，会在 220 条 × 5 个字段上把同一份 NFKC + toLowerCase
 * 重复做上百次；这里只在索引落地时算一遍，之后每次按键复用同一批字符串。
 */
interface PreparedEntry {
  titleLower: string;
  headingsLower: string;
  descriptionLower: string;
  bodyLower: string;
  categoryLower: string;
  /** 与上面同源、带权重的打分字段，顺序即权重降序。 */
  fields: SearchField[];
}

const preparedEntries = new WeakMap<SearchEntry, PreparedEntry>();

function prepareEntry(entry: SearchEntry): PreparedEntry {
  const titleLower = normalizeSearchText(entry.title);
  // 章节标题之间保留换行分隔，跨标题的短语匹配行为与改动前一致。
  const headingsLower = normalizeSearchText(entry.headings.join('\n'));
  const descriptionLower = normalizeSearchText(entry.description);
  const bodyLower = normalizeSearchText(entry.body);
  // 分类字段始终是「分类 + 徽标」的拼接，权重 3。
  const categoryLower = normalizeSearchText(`${entry.category} ${entry.badge ?? ''}`);
  return {
    titleLower,
    headingsLower,
    descriptionLower,
    bodyLower,
    categoryLower,
    fields: [
      { text: titleLower, weight: 88 },
      { text: headingsLower, weight: 44 },
      { text: descriptionLower, weight: 16 },
      { text: bodyLower, weight: 6 },
      { text: categoryLower, weight: 3 },
    ],
  };
}

function prepareIndex(entries: SearchEntry[]) {
  for (const entry of entries) preparedEntries.set(entry, prepareEntry(entry));
  return entries;
}

function loadIndex() {
  indexRequest ??= fetch(`${import.meta.env.BASE_URL.replace(/\/$/, '')}/search-index.json`).then((response) => {
    if (!response.ok) throw new Error('Search index unavailable');
    return response.json() as Promise<SearchEntry[]>;
  }).then(prepareIndex).catch((error: unknown) => {
    indexRequest = undefined;
    throw error;
  });
  return indexRequest;
}

function getHistory(): string[] {
  try {
    const history: unknown = JSON.parse(localStorage.getItem(historyKey) ?? '[]');
    return Array.isArray(history) ? history.filter((item): item is string => typeof item === 'string').slice(0, 5) : [];
  } catch {
    return [];
  }
}

function remember(query: string) {
  const term = query.trim();
  if (!term) return;
  try {
    localStorage.setItem(historyKey, JSON.stringify([
      term, ...getHistory().filter((item) => item.toLowerCase() !== term.toLowerCase()),
    ].slice(0, 5)));
  } catch {
    // 历史记录不可写时搜索仍然可用。
  }
}

/** 查询与索引统一使用 NFKC 归一化，全角字符与半角字符视为同一份文本。 */
function normalizeSearchText(value: string) {
  return value.normalize('NFKC').toLowerCase();
}

function unique(values: readonly string[]) {
  return [...new Set(values)];
}

function hasWordCharacter(value: string) {
  return /[\p{L}\p{N}]/u.test(value);
}

function queryWords(phrase: string) {
  const words: string[] = [];
  if (segmenter) {
    for (const part of segmenter.segment(phrase)) {
      if (!part.isWordLike) continue;
      const value = part.segment.trim();
      if (value && hasWordCharacter(value)) words.push(value);
    }
  }
  if (!words.length) {
    for (const part of phrase.split(/\s+/)) {
      if (part && hasWordCharacter(part)) words.push(part);
    }
  }
  return unique(words);
}

/** 连续汉字按 2 字滑窗切分，用于逐词未命中时的回退匹配。 */
function queryBigrams(phrase: string) {
  const bigrams: string[] = [];
  for (const run of phrase.match(/\p{Script=Han}{3,}/gu) ?? []) {
    for (let index = 0; index + 1 < run.length; index += 1) bigrams.push(run.slice(index, index + 2));
  }
  return unique(bigrams);
}

function buildPattern(tokens: readonly string[]) {
  const escaped = tokens.filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map((token) => token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return escaped.length ? new RegExp(escaped.join('|'), 'giu') : undefined;
}

function planQuery(value: string): QueryPlan {
  try {
    const phrase = normalizeSearchText(value).trim().replace(/\s+/g, ' ');
    const compact = phrase.replace(/\s+/g, '');
    const phrases = unique([phrase, /\p{Script=Han}/u.test(compact) ? compact : ''])
      .filter((candidate) => candidate.length >= 2);
    const words = queryWords(phrase);
    const bigrams = queryBigrams(phrase);
    const tokens = unique([...phrases, ...words]).filter(Boolean);
    return { phrases, words, bigrams, pattern: buildPattern(tokens) };
  } catch {
    return { phrases: [], words: [], bigrams: [], pattern: undefined };
  }
}

function fieldTexts(entry: SearchEntry): readonly SearchField[] {
  const prepared = preparedEntries.get(entry);
  return prepared ? prepared.fields : prepareEntry(entry).fields;
}

/** 逐词取命中的最高权重字段，累加成分数。 */
function sumBestWeights(fields: readonly SearchField[], tokens: readonly string[]) {
  let total = 0;
  let matched = 0;
  for (const token of tokens) {
    let best = 0;
    for (const field of fields) {
      if (field.weight > best && field.text.includes(token)) best = field.weight;
    }
    if (best > 0) {
      matched += 1;
      total += best;
    }
  }
  return { total, matched };
}

/** 返回 null 表示不匹配；0 表示无关键词只按分类浏览。 */
function scoreEntry(entry: SearchEntry, plan: QueryPlan) {
  if (!plan.phrases.length && !plan.words.length && !plan.bigrams.length) return 0;
  const fields = fieldTexts(entry);
  const phrase = plan.phrases.find((candidate) => fields.some((field) => field.text.includes(candidate)));
  if (phrase) {
    const { total } = sumBestWeights(fields, [phrase]);
    return phraseBonus + total * 3;
  }
  if (plan.words.length) {
    const { total, matched } = sumBestWeights(fields, plan.words);
    if (matched === plan.words.length) return total + matched * wordBonus;
  }
  if (plan.bigrams.length) {
    const { total, matched } = sumBestWeights(fields, plan.bigrams);
    if (matched >= Math.max(2, Math.ceil(plan.bigrams.length / 2))) {
      return Math.round((total + matched * 6) * bigramFactor);
    }
  }
  return null;
}

function matchPositions(value: string, pattern: RegExp | undefined) {
  if (!pattern) return [];
  return Array.from(value.matchAll(pattern), (match) => match.index ?? 0);
}

/** 摘要优先取含命中片段的描述、正文密集片段，其次章节标题。 */
function summaryFor(entry: SearchEntry, plan: QueryPlan) {
  const prepared = preparedEntries.get(entry);
  const description = entry.description.normalize('NFKC');
  // 命中位置用加载时算好的小写文本；展示仍用保留原文大小写的 NFKC 文本。
  const descriptionLower = prepared?.descriptionLower ?? description.toLowerCase();
  if (matchPositions(descriptionLower, plan.pattern).length) return description;

  const body = entry.body.normalize('NFKC');
  const positions = matchPositions(prepared?.bodyLower ?? body.toLowerCase(), plan.pattern);
  if (positions.length) {
    let best = positions[0];
    let bestCount = 0;
    let right = 0;
    for (const [left, position] of positions.entries()) {
      while (right < positions.length && positions[right] - position < 100) right += 1;
      if (right - left > bestCount) {
        best = position;
        bestCount = right - left;
      }
    }
    const start = Math.max(0, best - snippetLead);
    const end = Math.min(body.length, start + snippetLength);
    return `${start ? '…' : ''}${body.slice(start, end).trim()}${end < body.length ? '…' : ''}`;
  }

  const heading = entry.headings.find((item) => matchPositions(item.normalize('NFKC').toLowerCase(), plan.pattern).length);
  return heading ?? description;
}

/** 用文本节点与 mark 构建高亮，不拼接 HTML 字符串。 */
function appendHighlighted(parent: HTMLElement, text: string, matcher: RegExp | undefined) {
  const value = text.normalize('NFKC');
  if (!matcher) {
    parent.append(document.createTextNode(value));
    return;
  }
  let end = 0;
  for (const match of value.matchAll(matcher)) {
    const index = match.index ?? 0;
    if (index > end) parent.append(document.createTextNode(value.slice(end, index)));
    if (!match[0]) continue;
    const mark = document.createElement('mark');
    mark.textContent = match[0];
    parent.append(mark);
    end = index + match[0].length;
  }
  if (end < value.length) parent.append(document.createTextNode(value.slice(end)));
}

function selectResult(dialog: HTMLDialogElement, index: number, scroll = false) {
  const options = [...dialog.querySelectorAll<HTMLAnchorElement>('[role="option"]')];
  if (!options.length) return;
  const active = options[(index + options.length) % options.length];
  for (const option of options) option.setAttribute('aria-selected', String(option === active));
  dialog.querySelector('[data-md3-search-input]')?.setAttribute('aria-activedescendant', active.id);
  if (scroll) active.scrollIntoView({ block: 'nearest' });
}

function renderHistory(historyList: HTMLElement, status: HTMLElement) {
  const recent = getHistory();
  status.textContent = recent.length ? '最近搜索' : '输入关键词开始搜索';
  historyList.hidden = !recent.length;
  for (const term of recent) {
    const button = document.createElement('button');
    button.className = 'md3-filter-chip md3-state-layer md3-shape-morph';
    button.type = 'button';
    button.dataset.searchHistory = term;
    button.dataset.md3Ripple = '';
    button.textContent = term;
    historyList.append(button);
  }
}

async function updateResults(dialog: HTMLDialogElement) {
  const revision = ++searchRevision;
  // 立即检索（打开、换 chip、清空输入）会接管排队中的一次输入更新。
  cancelPendingUpdate();
  const input = dialog.querySelector<HTMLInputElement>('[data-md3-search-input]');
  const results = dialog.querySelector<HTMLElement>('[role="listbox"]');
  const status = dialog.querySelector<HTMLElement>('[data-md3-search-status]');
  const historyList = dialog.querySelector<HTMLElement>('[data-md3-search-history]');
  if (!input || !results || !status || !historyList) return;

  const filter = dialog.querySelector<HTMLElement>('[data-search-filter][aria-pressed="true"]')?.dataset.searchFilter;
  const plan = planQuery(input.value);
  results.hidden = true;
  results.replaceChildren();
  results.setAttribute('aria-busy', 'false');
  historyList.hidden = true;
  historyList.replaceChildren();
  input.removeAttribute('aria-activedescendant');
  input.setAttribute('aria-expanded', 'false');

  if (!input.value.trim() && !filter) {
    renderHistory(historyList, status);
    return;
  }

  status.textContent = '正在加载文档索引…';
  results.setAttribute('aria-busy', 'true');
  try {
    const entries = await loadIndex();
    if (revision !== searchRevision || !dialog.open) return;
    const matches = entries
      .filter((entry) => !filter || entry.section === filter)
      .flatMap((entry) => {
        const score = scoreEntry(entry, plan);
        return score === null ? [] : [{ entry, score }];
      })
      .sort((a, b) => b.score - a.score);

    status.textContent = matches.length ? `找到 ${matches.length} 篇文档` : '没有找到匹配的文档';
    // 只合并相邻的同类结果，保留相关度顺序、选项 id 与方向键的遍历顺序。
    let group: HTMLDivElement | undefined;
    let previousCategory: string | undefined;
    for (const [index, { entry }] of matches.slice(0, maxResults).entries()) {
      const category = `${sidebarSections[entry.section].label} · ${entry.category}`;
      if (!group || previousCategory !== category) {
        group = document.createElement('div');
        group.className = 'md3-search-group';
        group.setAttribute('role', 'group');
        const heading = document.createElement('div');
        heading.className = 'md3-search-group__title';
        heading.id = `md3-search-group-${index}`;
        heading.textContent = category;
        group.setAttribute('aria-labelledby', heading.id);
        group.append(heading);
        results.append(group);
        previousCategory = category;
      }

      const anchor = document.createElement('a');
      anchor.id = `md3-search-option-${index}`;
      anchor.className = 'md3-search-result md3-state-layer';
      anchor.setAttribute('role', 'option');
      anchor.dataset.md3Ripple = '';
      anchor.tabIndex = -1;
      anchor.href = entry.href;
      const title = document.createElement('strong');
      appendHighlighted(title, entry.title, plan.pattern);
      const summary = document.createElement('span');
      appendHighlighted(summary, summaryFor(entry, plan), plan.pattern);
      anchor.append(title, summary);
      group.append(anchor);
    }
    results.hidden = !matches.length;
    results.setAttribute('aria-busy', 'false');
    input.setAttribute('aria-expanded', String(matches.length > 0));
    selectResult(dialog, 0);
  } catch {
    results.setAttribute('aria-busy', 'false');
    if (revision === searchRevision && dialog.open) status.textContent = '搜索索引加载失败，可以重新打开搜索重试';
  }
}

/** 关闭时作废进行中的检索，并按关闭原因决定是否把焦点还给触发元素。 */
function bindDialog(dialog: HTMLDialogElement) {
  if (boundDialogs.has(dialog)) return;
  boundDialogs.add(dialog);
  dialog.addEventListener('cancel', () => {
    closingByNavigation = false;
  });
  dialog.addEventListener('close', () => {
    searchRevision += 1;
    cancelPendingUpdate();
    const restore = !closingByNavigation;
    const target = triggerElement;
    closingByNavigation = false;
    triggerElement = null;
    if (!restore || !target?.isConnected) return;
    target.focus({ preventScroll: true });
  });
}

function bindSearchDialogs() {
  for (const dialog of document.querySelectorAll<HTMLDialogElement>('[data-md3-search]')) bindDialog(dialog);
}

function openSearch(trigger?: HTMLElement) {
  const dialog = document.querySelector<HTMLDialogElement>('[data-md3-search]');
  if (!dialog || dialog.open || document.querySelector('dialog[open]')) return;
  bindDialog(dialog);
  triggerElement = trigger ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
  closingByNavigation = false;
  dialog.showModal();
  const input = dialog.querySelector<HTMLInputElement>('[data-md3-search-input]');
  input?.focus();
  input?.select();
  void updateResults(dialog);
  void loadIndex().catch(() => undefined);
}

document.addEventListener('click', (event: MouseEvent) => {
  if (!(event.target instanceof Element)) return;
  const trigger = event.target.closest<HTMLElement>('[data-md3-search-trigger]');
  if (trigger) {
    openSearch(trigger);
    return;
  }

  const dialog = event.target.closest<HTMLDialogElement>('[data-md3-search]');
  if (!dialog?.open) return;
  if (event.target === dialog) {
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
    return;
  }

  const input = dialog.querySelector<HTMLInputElement>('[data-md3-search-input]');
  const filter = event.target.closest('[data-search-filter]');
  const history = event.target.closest<HTMLElement>('[data-search-history]')?.dataset.searchHistory;
  if (filter) {
    for (const chip of dialog.querySelectorAll('[data-search-filter]')) chip.setAttribute('aria-pressed', String(chip === filter));
    input?.focus();
    void updateResults(dialog);
  } else if (input && history !== undefined) {
    input.value = history;
    input.focus();
    void updateResults(dialog);
  } else if (event.target.closest('[role="option"]')) {
    remember(input?.value ?? '');
    closingByNavigation = true;
    dialog.close();
  }
});

/** 取消排队中的输入更新：关闭对话框、立即检索、页面切换时都要调用。 */
function cancelPendingUpdate() {
  if (pendingUpdate === undefined) return;
  clearTimeout(pendingUpdate);
  pendingUpdate = undefined;
}

/** 防抖只延后检索本身；定时器回调里再核对一次 revision 与对话框状态。 */
function scheduleUpdate(dialog: HTMLDialogElement, revision: number) {
  cancelPendingUpdate();
  pendingUpdate = setTimeout(() => {
    pendingUpdate = undefined;
    if (revision !== searchRevision || !dialog.open) return;
    void updateResults(dialog);
  }, inputDebounce);
}

function updateFromInput(event: Event) {
  if (!(event.target instanceof HTMLInputElement) || !event.target.matches('[data-md3-search-input]')) return;
  const input = event.target;
  const dialog = input.closest('dialog');
  if (!dialog?.open) return;
  // 清空输入要立刻回到历史列表，不能让上一次的旧结果留在屏幕上。
  if (!input.value.trim()) {
    cancelPendingUpdate();
    void updateResults(dialog);
    return;
  }
  scheduleUpdate(dialog, searchRevision);
}

document.addEventListener('input', (event) => {
  if (!(event instanceof InputEvent && event.isComposing)) updateFromInput(event);
});
document.addEventListener('compositionend', updateFromInput);

document.addEventListener('keydown', (event: KeyboardEvent) => {
  if (event.isComposing || event.key === 'Process') return;
  const target = event.target instanceof Element ? event.target : null;
  const modifier = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k';
  const slash = event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey
    && !target?.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])');
  const dialog = document.querySelector<HTMLDialogElement>('[data-md3-search][open]');
  if (modifier || (slash && !dialog && !document.querySelector('dialog[open]'))) {
    event.preventDefault();
    if (modifier && dialog) dialog.close();
    else openSearch();
    return;
  }
  if (!dialog || !target?.matches('[data-md3-search-input]')) return;
  const options = [...dialog.querySelectorAll<HTMLAnchorElement>('[role="option"]')];
  const active = options.findIndex((option) => option.getAttribute('aria-selected') === 'true');
  if (event.key === 'Enter') {
    event.preventDefault();
    if (active >= 0) options[active].click();
  } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    selectResult(dialog, active + (event.key === 'ArrowDown' ? 1 : -1), true);
  }
});

document.addEventListener('astro:before-swap', () => {
  searchRevision += 1;
  cancelPendingUpdate();
  triggerElement = null;
  const dialog = document.querySelector<HTMLDialogElement>('[data-md3-search][open]');
  if (!dialog) return;
  closingByNavigation = true;
  dialog.close();
});

document.addEventListener('astro:page-load', bindSearchDialogs);
bindSearchDialogs();
