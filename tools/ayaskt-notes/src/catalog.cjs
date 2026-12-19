'use strict';

// 预览和插入共用一份内容。只有 field 和 selected 会产生制表位，
// 其余文字（包括 TeX 的 $、反斜杠和 MDX 的花括号）都按字面插入。
const catalog = [];
const field = value => ({ value });
const selected = value => ({ value, selected: true });
const escape = text => text.replace(/[\\$}]/g, '\\$&');

function snippet(...parts) {
  let body = '';
  let example = '';
  let index = 0;
  for (const part of parts) {
    if (typeof part === 'string') {
      example += part;
      body += escape(part);
    } else {
      example += part.value;
      const value = escape(part.value);
      const initial = part.selected ? '${TM_SELECTED_TEXT:' + value + '}' : value;
      body += '${' + (++index) + ':' + initial + '}';
    }
  }
  return { body: body + '$0', example };
}

function group(name, defaults = {}) {
  return (id, label, description, source, options) => {
    catalog.push({ id, group: name, label, description, prefix: id, ...source, ...defaults, ...options });
  };
}

function sampleBody(item) {
  return item.example;
}

const academic = group('学术容器');
const problem = '求二进制码字 $1011$ 与 $1000$ 的汉明距离。';
const answer = '两码字的第 3 位和第 4 位不同，故汉明距离为 $2$。';
academic('definition', '定义', '用选区作定义正文，方括号内可写术语和行内公式。',
  snippet(':::definition[', field('汉明距离 Hamming Distance'), ']\n',
    selected('两个等长码字的汉明距离为对应位置上符号不同的个数。'), '\n:::'));
academic('exercise', '题目与解答', '先写题号和题干，再写默认折叠的解答。',
  snippet(':::stem[', field('L7-E1'), ']\n', selected(problem), '\n:::\n\n:::solution\n', field(answer), '\n:::'));
academic('stem', '题干', '给题目添加编号，选区作为已知条件和求解目标。',
  snippet(':::stem[', field('L7-E1'), ']\n', selected(problem), '\n:::'));
academic('solution', '折叠解答', '紧接题干插入，站点打印时自动展开。',
  snippet(':::solution\n', selected(answer), '\n:::'));
academic('nested', '题内解答', '四冒号题干嵌套三冒号解答。',
  snippet('::::stem[', field('L7-E1'), ']\n', selected(problem), '\n\n:::solution\n', field(answer), '\n:::\n::::'));
academic('options', '选择题选项', '带 A、B、C、D 编号的自适应选项列表。',
  snippet('<ol class="example-options" type="A">\n  <li>', field('0'), '</li>\n  <li>', field('1'),
    '</li>\n  <li>', field('2'), '</li>\n  <li>', field('3'), '</li>\n</ol>'));
academic('theorem', '定理', '填写定理名和成立条件。',
  snippet(':::theorem[', field('抽屉原理'), ']\n', selected('将 $n+1$ 个物品放入 $n$ 个抽屉，至少有一个抽屉放了两个或更多物品。'), '\n:::'));
academic('proof', '证明', '把选区作为定理的证明。',
  snippet(':::proof\n', selected('若每个抽屉至多放一个物品，则总数至多为 $n$，与已知条件矛盾。'), '\n:::'));
academic('details', '折叠推导', 'VitePress 空格容器，单击标题展开正文。',
  snippet('::: details ', field('展开推导'), '\n', selected('将 $(x+y)^2$ 展开，得 $x^2+2xy+y^2$。'), '\n:::'));

const math = group('数学公式');
const inline = { inline: true };
math('math', '行内公式', '用单个美元符号包裹选区，支持站点 KaTeX 宏。',
  snippet('$', selected('x(t)'), '$'), inline);
math('equation', '独立公式', '两行 $$ 之间写一条公式。',
  snippet('$$\n', selected('R=\\frac{k}{n}'), '\n$$'));
math('aligned', '多行对齐', '用 aligned 按等号对齐，示例使用站点宏 \\Var 和 \\E。',
  snippet('$$\n\\begin{aligned}\n', selected('\\Var(X) &= \\E[(X-\\mu)^2]'), ' \\\\\n        &= ',
    field('\\E[X^2]-\\mu^2'), '\n\\end{aligned}\n$$'));
math('cases', '分段函数', '用 cases 并列写出各段取值和条件。',
  snippet('$$\n', field('u[n]'), '=\\begin{cases}\n', field('1'), ', & ', field('n \\ge 0'),
    ' \\\\\n', field('0'), ', & ', field('n < 0'), '\n\\end{cases}\n$$'));
math('matrix', '矩阵', '用 bmatrix 排版方括号矩阵，列间写 &。',
  snippet('$$\n\\begin{bmatrix}\n', selected('1 & 0'), ' \\\\\n', field('0 & 1'), '\n\\end{bmatrix}\n$$'));
math('boxed', '结果加框', '用 \\boxed 强调正文中的关键结论。',
  snippet('$$\n\\boxed{', selected('\\Gamma=\\frac{\\eta_2-\\eta_1}{\\eta_2+\\eta_1}'), '}\n$$'));
math('tag', '编号公式', '用 \\tag 指定公式编号。',
  snippet('$$\n', selected('P=UI'), ' \\tag{', field('1'), '}\n$$'));
math('unit', '数值与单位', '变量与数值后留细空格，单位用正体。',
  snippet('$', selected('E=3'), '\\,\\mathrm{', field('V/m'), '}$'), inline);
math('transform', '变换对', '在双向箭头上方注明变换类型。',
  snippet('$', selected('g[n]'), ' \\xleftrightarrow{\\mathrm{', field('DTFT'), '}} ', field('G(e^{j\\omega})'), '$'), inline);

const callout = group('提示容器');
const alert = group('GitHub 提示块');
for (const [type, label, title, text] of [
  ['tip', '提示', '简化计算', '先判断信号的奇偶性，再计算积分。'],
  ['note', '注记', '补充背景', '本节采用归一化角频率 $\\omega=2\\pi f/f_s$。'],
  ['info', '信息', '记号约定', '下标 $s$ 表示采样。'],
  ['important', '重要', '关键结论', '时域卷积对应频域相乘。'],
  ['warning', '警告', '易错点', '频率与角频率相差一个因子 $2\\pi$。'],
  ['caution', '注意', '适用范围', '此处假设系统为线性时不变系统。'],
  ['danger', '危险', '无效操作', '分母为零时不能直接约分。'],
]) {
  callout(type, label, title + '。用选区填充正文，支持多段内容。',
    snippet(':::' + type + '[', field(title), ']\n', selected(text), '\n:::'));
  if (type !== 'info' && type !== 'danger') {
    const marker = '[!' + type.toUpperCase() + ']';
    alert('alert' + type, label + ' ' + marker, '单行引用式提示，续行时在行首加 >。',
      snippet('> ' + marker + ' ', field(title), '\n> ', selected(text)));
  }
}

const diagrams = group('图表与导图');
diagrams('mermaid', 'Mermaid 流程图', '横向信号链，选区可直接作为 Mermaid 源码。',
  snippet('```mermaid\n', selected('flowchart LR\n  A[信源] --> B[编码器] --> C[信道] --> D[译码器]'), '\n```'));
diagrams('sequence', 'Mermaid 时序图', '显示发送、接收和确认的顺序。',
  snippet('```mermaid\nsequenceDiagram\n  发送端->>接收端: ', field('数据帧'), '\n  接收端-->>发送端: ', field('确认帧'), '\n```'));
diagrams('mindmap', '思维导图', '用 Markdown 标题组织 Markmap 节点，节点内支持行内公式。',
  snippet('```mindmap ', field('信道编码'), '\n', selected('# 信道编码\n## 线性分组码\n### 码率 $R=k/n$\n## 卷积码\n### 网格图'), '\n```'));

const code = group('代码示例');
code('code', '带标题的代码块', '依次填写语言、标题和代码。可直接包裹选区。',
  snippet('```', field('python'), ' title="', field('采样参数'), '"\n', selected('N = 64\nfs = 1000  # Hz'), '\n```'));
code('codegroup', '代码组', '用选项卡切换代码和 Mermaid 图，组内只放围栏。',
  snippet(':::code-group\n```', field('python'), ' title="', field('实现'), '"\n', selected('y = x * 2'),
    '\n```\n```mermaid title="', field('流程'), '"\n', field('flowchart LR\n  A[输入] --> B[乘以 2] --> C[输出]'), '\n```\n:::'));
code('numbers', '行号与范围高亮', '设置起始行号、文件名和高亮范围，支持 1,3-5 写法。',
  snippet('```', field('ts'), ':line-numbers=', field('10'), ' [', field('rate.ts'), '] {', field('2-3'),
    '}\n', selected('const n = 7\nconst k = 4\nconst rate = k / n'), '\n```'));
code('diff', '代码增删与焦点', '用 Shiki 行尾标记突出新增、删除和焦点行。',
  snippet('```ts\n', field('const n = 7'), ' // [!code --]\n', field('const n = 8'),
    ' // [!code ++]\n', field('const k = 4'), ' // [!code highlight]\n', field('const rate = k / n'), ' // [!code focus]\n```'));
code('diagnostic', '代码错误与警告', '用 Shiki 标记错误和需留意的行。',
  snippet('```ts\n', field('const n = 0'), ' // [!code warning]\n', field('const rate = 4 / n'), ' // [!code error]\n```'));

const mdx = group('MDX 组件', { mdxOnly: true });
mdx('lyriccard', '歌词卡片', 'LyricCard 支持中日英标题、译文及假名注音。',
  snippet('<LyricCard title="', field('夕暮れ'), '" artist="', field('示例作者'), '" lang="ja" furigana="auto">\n',
    '  <LyricLine original="', field('川面(かわも)に｜夕日(ゆうひ)が映る'), '" translation="', field('夕阳映在河面上。'), '" />\n</LyricCard>'));
mdx('lyricline', '原文与译文', 'LyricLine 可插入歌词卡片或封面中，漢字(かな) 标记读音。',
  snippet('<LyricLine original="', field('風(かぜ)が吹く'), '" translation="', field('风吹过。'), '" />'));
mdx('lyriccover', '封面歌词', 'LyricCover 使用站内图片路径，悬停或聚焦封面展开歌词。',
  snippet('<LyricCover image="', field('/fluted-glass/mist.webp'), '" imageAlt="', field('薄雾'), '"\n  title="',
    field('朝霧'), '" artist="', field('示例作者'), '" lang="ja">\n  <LyricLine original="', field('霧(きり)が晴れる'),
    '" translation="', field('雾散了。'), '" />\n</LyricCover>'));
mdx('songcard', '歌曲播放器', 'SongCard 填写网易云 songId 后可播放，或改用 audioUrl。',
  snippet('<SongCard\n  title="', field('夜行'), '"\n  artist="', field('示例作者'), '"\n  songId="',
    field(''), '"\n  lyricPreview="', field('晚风穿过空旷的车站'), '"\n/>'));
mdx('courseindex', '自动课程索引', 'CourseIndex 按 section 汇总笔记，课程首页默认已有索引。',
  snippet('<CourseIndex section="', field('notes'), '" />'));
mdx('coursegroups', '手动分组索引', 'CourseIndex 按文档 id 编排，路径相对 src/content/docs 且保留扩展名。',
  snippet('<CourseIndex groups={[\n  {\n    title: "', field('先修笔记'), '",\n    items: [{ id: "',
    field('syntax/markdown-guide.md'), '" }],\n  },\n]} />'));
mdx('mdxmindmap', '思维导图组件', 'MindMap 用 source 传入多行 Markdown 标题。',
  snippet('<MindMap title="', field('复习顺序'), '" source={`', field('# 复习顺序\n## 线性代数\n## 信号与系统'), '`} />'));
mdx('confetti', '彩带动画', 'Confetti 设定粒子数量、扩散角度和起点高度比例。',
  snippet('<Confetti particleCount={', field('100'), '} spread={', field('170'), '} originY={', field('0.6'), '} />'));

const writing = group('笔记结构');
writing('frontmatter', '笔记文件头', '在首行填写可选的 YAML 元信息。正文从二级标题开始。',
  snippet('---\ntitle: "', field('7 卷积码'), '"\ntitleEn: "', field('Convolutional Codes'), '"\ndescription: "',
    field('从移位寄存器出发，构造卷积码的状态图与网格图。'), '"\ntocMaxDepth: ', field('3'), '\n---\n\n'));
writing('heading', '章节与固定锚点', '二级标题后加 {#id}，改标题后仍可用原锚点引用。',
  snippet('## ', field('7-2'), ' ', selected('网格图'), ' ', field('Trellis Diagram'), ' {#', field('trellis'), '}'));
writing('subheading', '小节', '带编号和双语术语的三级标题。',
  snippet('### ', field('7-2-1'), ' ', selected('状态转移'), ' ', field('State Transition')));
writing('term', '双语术语', '首次出现的中英文术语一起加粗。',
  snippet('**', selected('波矢'), ' ', field('Wave Vector'), '**'), inline);
writing('table', '公式对照表', '三列表格，数学竖线用 \\mid 或 \\lvert 和 \\rvert。',
  snippet('| ', field('内容'), ' | ', field('公式'), ' | ', field('条件'), ' |\n| --- | --- | --- |\n| ',
    field('码率'), ' | ', selected('$R=k/n$'), ' | ', field('每组输入 $k$ 位、输出 $n$ 位'), ' |'));
writing('link', '文字链接', '选区作为链接文字，站内相对路径保留 .md 或 .mdx。',
  snippet('[', selected('语法手册'), '](', field('/docs/syntax/markdown-guide'), ')'), inline);
writing('image', '图片引用', '先写图中要读出的关系，再替换为附件相对路径。',
  snippet('![', selected('示例封面'), '](', field('/syntax/attachments/demo-cover.png'), ')'));
writing('task', '检查清单', '用 GFM 复选框标记进度。',
  snippet('- [ ] ', selected('核对公式和单位'), '\n- [ ] ', field('检查图片和链接')));

module.exports = { catalog, sampleBody };
