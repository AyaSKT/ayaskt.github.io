'use strict';

const path = require('node:path');

// 只读取 remark-mdx 生成的 ESTree。图片 import 只记下原路径，后续与正文图片共用访问限制。
function literal(node, images) {
  if (!node) return;
  if (node.type === 'Literal' && ['string', 'number', 'boolean'].includes(typeof node.value)) return node.value;
  if (node.type === 'TemplateLiteral' && !node.expressions.length) return node.quasis[0].value.cooked;
  if (node.type === 'Identifier') return images.get(node.name);
  if (node.type === 'ArrayExpression') {
    const values = node.elements.map(item => literal(item, images));
    if (!values.includes(undefined)) return values;
  }
  if (node.type === 'ObjectExpression') {
    const result = Object.create(null);
    for (const prop of node.properties) {
      if (prop.type !== 'Property' || prop.kind !== 'init' || prop.computed || prop.method) return;
      const value = literal(prop.value, images);
      if (value === undefined) return;
      result[prop.key.name ?? prop.key.value] = value;
    }
    return result;
  }
}

function propsOf(node, images, warn) {
  const props = Object.create(null);
  for (const attr of node.attributes) {
    if (attr.type !== 'mdxJsxAttribute') {
      warn(attr, '静态预览跳过了展开属性。');
      continue;
    }
    const value = attr.value === null ? true : typeof attr.value === 'string' ? attr.value
      : literal(attr.value.data?.estree?.body[0]?.expression, images);
    if (value === undefined || (typeof value === 'object' && !['groups', 'excludeIds'].includes(attr.name))) {
      warn(attr, `静态预览无法读取 ${node.name} 的 ${attr.name}，请使用字面量。`);
    } else props[attr.name] = value;
  }
  return props;
}

// 不拼接 HTML。普通子节点和 Markdown 插槽仍交给后续的站点插件处理。
function tag(hName, className, children, attrs = {}) {
  const hProperties = className ? { ...attrs, className: [className] } : attrs;
  return { type: 'previewElement', data: { hName, hProperties }, children: children.filter(Boolean).map(
    child => typeof child === 'string' ? { type: 'text', value: child } : child,
  ) };
}
const div = (name, children, attrs) => tag('div', name, children, attrs);
const string = value => typeof value === 'string' ? value : '';
function image(url, alt, className) {
  if (!string(url) || /^(?:[a-z][\w+.-]*:|\/\/)/i.test(url.trim()) && !/^https?:\/\//i.test(url)) return;
  return { type: 'image', url, alt: string(alt), data: { hProperties: className ? { className: [className] } : {} } };
}

function lyricLine(props, children, lyrics) {
  const tokens = lyrics.parseRubyShorthand(props.original).map(token => token.kind === 'text' ? token.value
    : tag('ruby', '', [token.base, tag('rt', '', [token.reading])]));
  const content = children.flatMap(child => child.type === 'paragraph' ? child.children : [child]);
  const translations = content.filter(child => child.translationSlot);
  const original = [...tokens, ...content.filter(child => !child.translationSlot)];
  if (!translations.length && string(props.translation)) translations.push(props.translation);
  return div('md3-lyric-line', [
    original.length && div('md3-lyric-line__original', original),
    translations.length && div('md3-lyric-line__translation', translations, { lang: string(props.translationLang) || 'zh-CN' }),
  ]);
}

function lyricCard(props, children, lyrics, isCover) {
  const title = lyrics.formatWorkTitle(props);
  const album = !isCover && image(props.albumCover, props.albumCoverAlt, 'md3-lyric-card__cover');
  const card = div('md3-lyric-card', [
    album && div('lyric-card-top-rail', [div('lyric-card-album-cover-frame', [album])]),
    div('lyric-card-body', children),
    div('lyric-card-footer', [div('lyric-card-header', [
      tag('span', 'lyric-card-title', [title.text], { dataTitleStyle: title.style }),
      tag('span', 'lyric-card-artist', [string(props.artist)]),
    ])]),
  ], { dataFurigana: ['hide', 'none'].includes(props.furigana) ? 'off' : 'on' });
  const cover = isCover && image(props.image, props.imageAlt, 'md3-lyric-cover__image');
  if (!cover) return card;
  return div('md3-lyric-cover', [div('md3-lyric-cover__frame', [
    cover, div('md3-lyric-cover__glass', []), div('md3-lyric-cover__content', [card]),
  ], { tabIndex: 0 })], { dataTextTone: string(props.textTone) || 'auto' });
}

function songCard(props, children, lyrics) {
  const firstLine = value => string(value).replace(/^(?:\[[^\]]*\])+/, '').split('\n')[0];
  const title = lyrics.formatWorkTitle(props).text || '未命名歌曲';
  const subtitle = [props.artist, props.album, props.songId && `ID ${props.songId}`].filter(Boolean).join(' · ');
  return div('notes-song', [
    div('notes-song-info', [
      image(props.cover, props.coverAlt, 'md3-song-card__cover') || tag('span', 'notes-music', ['♫']),
      div('', [tag('strong', '', [title]), tag('small', '', [subtitle]),
        div('', [string(props.lyricPreview) || firstLine(props.lyrics)]),
        tag('small', '', [string(props.translationPreview) || firstLine(props.translatedLyrics)]),
      ]),
    ]), ...children,
  ]);
}

// 文件头封面相对每篇讲义解析。手写分组内的 cover 则已相对当前文档。
async function indexLibrary(index, file, buildLibrary) {
  const entries = await index();
  const docs = entries.filter(doc => !doc.draft && !doc.data.draft).map(doc => {
    const cover = string(doc.data.cover);
    if (!cover || /^(?:[a-z][\w+.-]*:|\/)/i.test(cover)) return doc;
    const source = path.resolve(path.dirname(doc.file), cover);
    const relative = path.relative(path.dirname(file.path), source).split(path.sep).join('/');
    return { ...doc, data: { ...doc.data, cover: relative } };
  });
  return buildLibrary ? buildLibrary(docs) : { docs, courses: [] };
}

function courseGroups({ docs, courses }, props, file, courseIndex) {
  const current = docs.find(doc => doc.file === file.path);
  const course = courses.find(item => item.landingId === current?.id);
  if (course) props.groups = courseIndex.managedCourseGroups(course, docs, props.groups);
  const groups = courseIndex.resolveCourseGroups(docs, props, current?.href);
  if (!groups.length) return [{ type: 'text', value: '这里还没有已发布的笔记。' }];
  return groups.map(group => div('notes-course', [
    tag('strong', '', [string(group.title)]), tag('small', '', [string(group.description)]),
    div('notes-course-grid', group.items.map(item => tag('a', '', [
      image(item.cover, item.title, 'md3-course-index__cover'),
      tag('small', '', [string(item.code) || String(item.number).padStart(2, '0')]),
      tag('strong', '', [string(item.title)]), tag('small', '', [string(item.subtitle)]),
      string(item.preview),
    ], { href: item.href }))),
  ]));
}

async function projectComponents(tree, file, { lyrics, warn, index, courseIndex, buildLibrary }) {
  const images = new Map();
  for (const child of tree.children) {
    if (child.type !== 'mdxjsEsm') continue;
    for (const item of child.data?.estree?.body ?? []) {
      if (item.type !== 'ImportDeclaration' || !/\.(?:png|jpe?g|gif|avif|webp|svg)$/i.test(item.source.value)) continue;
      const name = item.specifiers.find(spec => spec.type === 'ImportDefaultSpecifier')?.local.name;
      if (name) images.set(name, item.source.value);
    }
  }

  const indexes = [];
  function project(node) {
    if (node.type === 'mdxjsEsm') return;
    if (node.type === 'mdxFlowExpression' || node.type === 'mdxTextExpression') {
      const expr = node.data?.estree?.body[0]?.expression;
      if (!expr) return;
      const value = literal(expr, images);
      if (typeof value === 'string' || typeof value === 'number') return { type: 'text', value: String(value) };
      warn(node, '静态预览跳过了 JavaScript 表达式。');
      return tag('code', '', ['{…}']);
    }
    if (node.children) node.children = node.children.map(project).filter(Boolean);
    if (node.type !== 'mdxJsxFlowElement' && node.type !== 'mdxJsxTextElement') return node;
    const { name, children } = node;
    const props = propsOf(node, images, warn);
    let out;
    switch (name) {
      case 'LyricLine': out = lyricLine(props, children, lyrics); break;
      case 'LyricCard': case 'LyricCover': out = lyricCard(props, children, lyrics, name === 'LyricCover'); break;
      case 'SongCard': out = songCard(props, children, lyrics); break;
      case 'CourseIndex':
        out = tag('nav', 'notes-index', []);
        if (node.attributes.some(attr => attr.name === 'groups') && !Array.isArray(props.groups)) {
          out = tag('code', '', ['CourseIndex 需要静态分组数组']);
        } else indexes.push({ node, props, out });
        break;
      case 'MindMap':
        if (string(props.source)) out = { type: 'code', lang: 'mindmap', value: props.source, meta: string(props.title) };
        else {
          warn(node, 'MindMap 需要非空的 source 字符串。');
          out = tag('code', '', ['MindMap · 缺少导图内容']);
        }
        break;
      case 'Confetti':
        out = tag('button', 'notes-confetti', [`播放彩带 · ${props.particleCount ?? 100} 粒`], {
          type: 'button', dataConfetti: '', dataParticleCount: props.particleCount ?? 100,
          dataSpread: props.spread ?? 170, dataOriginY: props.originY ?? 0.6,
        });
        break;
      case 'ExpressiveSwitch':
        out = tag('button', 'notes-switch', [tag('span', '', [string(props.label), tag('small', '', [string(props.description)])])],
          { type: 'button', role: 'switch', ariaChecked: String(!!props.checked), disabled: !!props.disabled });
        break;
      case 'img': out = image(props.src, props.alt); break;
      case 'ol': case 'ul': case 'li': case 'div': {
        const style = props.class ?? props.className;
        const marker = name === 'ol' && /^[AaIi1]$/.test(props.type) ? { type: props.type } : {};
        out = tag(name, /^example-options?$/.test(style) ? style : '', children, marker);
        break;
      }
      case 'a': {
        const href = string(props.href);
        const url = lyrics.sanitizeHttpUrl(href) || (/^(?:#|\.{1,2}\/|\/(?!\/))/.test(href) && href);
        out = url ? { type: 'link', url, children } : tag('span', '', children);
        break;
      }
      default:
        if (/^(?:span|strong|em|i|b|s|sub|sup|del|u|mark|ruby|rt|rp|kbd|code|br|hr|p|details|summary|figure|figcaption)$/.test(name)) {
          out = tag(name, '', children);
        } else {
          if (name) warn(node, `静态预览未加载组件 ${name}，仅显示其内容。`);
          out = tag(node.type === 'mdxJsxFlowElement' ? 'div' : 'span', '', [name && tag('code', '', [`<${name}>`]), ...children]);
        }
    }
    if (out) {
      out.position = node.position;
      if (props.slot === 'translation') out.translationSlot = true;
    }
    return out;
  }
  project(tree);
  if (!indexes.length) return;
  const library = indexLibrary(index, file, buildLibrary);
  for (const { node, props, out } of indexes) {
    try {
      out.children = courseGroups(await library, props, file, courseIndex);
    } catch (error) {
      warn(node, error.message);
      out.children = [{ type: 'text', value: error.message }];
    }
  }
}

module.exports = { projectComponents };
