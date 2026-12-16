import { useState } from 'react';

import { GlassActionButton } from '@/components/liquid-glass/glass-action-button';
import { GlassButtonGroup, GlassButtonGroupItem, GlassButtonGroupSeparator } from '@/components/liquid-glass/glass-button-group';
import { Checkbox } from '@/components/liquid-glass/controls/Checkbox';
import { RangeSlider } from '@/components/liquid-glass/controls/RangeSlider';
import { Switch } from '@/components/liquid-glass/controls/Switch';
import {
  GlassDialog, GlassDialogClose, GlassDialogContent, GlassDialogDescription,
  GlassDialogFooter, GlassDialogTitle, GlassDialogTrigger,
} from '@/components/liquid-glass/glass-dialog';
import {
  GlassDropdownMenu, GlassDropdownMenuContent, GlassDropdownMenuItem, GlassDropdownMenuTrigger,
} from '@/components/liquid-glass/glass-dropdown-menu';
import {
  GlassPopover, GlassPopoverClose, GlassPopoverContent, GlassPopoverDescription,
  GlassPopoverTitle, GlassPopoverTrigger,
} from '@/components/liquid-glass/glass-popover';
import { Md3GlassButton } from '@/components/md3-glass/Md3GlassButton';
import { Md3Icon } from '@/components/md3-glass/Md3Icon';
import { useMonetTheme } from '@/components/md3-glass/useMonetTheme';
import type { IconName } from '@/lib/icons';
import { getThemeBridge } from '@/lib/theme-bridge';
import { readMd3Theme } from '@/lib/theme-prefs';

/**
 * 全局 Snackbar 由 `showMd3Toast` 触发，但 `@/scripts/motion` 在模块顶层读 `matchMedia`
 * 并直接挂 document 监听，静态导入会破坏 `/lab` 的 SSR 预渲染；因此只在浏览器里按需加载
 * （页面已有同一份模块，这里拿到的是缓存实例）。
 */
function notify(message: string): void {
  void import('@/scripts/motion').then(({ showMd3Toast }) => showMd3Toast(message));
}

/** 玻璃胶囊的莫奈配色：面板层 / 次级容器 / 三级容器 / 主容器各一档。 */
const quietChip = 'bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface)]';
const tonalChip = 'bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]';
const tertiaryChip = 'bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-on-tertiary-container)]';
const primaryChip = 'bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)]';

/** 五档按钮角色：静态层级全部落在语义令牌上，玻璃只承担交互物理层。 */
const BUTTON_ROLES = [
  { label: '主要操作', look: primaryChip, toast: 'Filled 按钮：主流程已开始' },
  { label: '次要操作', look: tonalChip, toast: 'Tonal 按钮：已加入稍后阅读' },
  { label: '表面操作', look: quietChip, toast: 'Surface 按钮：已创建副本' },
  {
    label: '抬升操作',
    look: 'bg-[var(--md-sys-color-surface-container-low)] text-[var(--md-sys-color-on-surface)] shadow-md',
    toast: 'Elevated 按钮：已置顶这条内容',
  },
  {
    label: '文本操作',
    look: 'bg-[var(--md-sys-color-surface-container)] text-[var(--md-sys-color-primary)]',
    toast: 'Text 按钮：链接已复制',
  },
];

const SPLIT_MENU = [
  { label: '保存为草稿', toast: '已保存为草稿' },
  { label: '定时发布', toast: '已安排在明早 9:00 发布' },
  { label: '复制分享链接', toast: '分享链接已复制' },
];

const FILTER_CHIPS = ['动效', '无障碍', '色彩', '排版'];

interface ChipDemo {
  label: string;
  icon: IconName;
  toast: string;
}

const ASSIST_CHIPS: ChipDemo[] = [
  { label: '添加标签', icon: 'tag', toast: '标签面板已打开' },
  { label: '复制链接', icon: 'content_copy', toast: '链接已复制到剪贴板' },
  { label: '安排时间', icon: 'schedule', toast: '日程面板已打开' },
];

const SUGGESTION_CHIPS: ChipDemo[] = [
  { label: '总结要点', icon: 'lightbulb', toast: '已生成三条要点' },
  { label: '生成目录', icon: 'article', toast: '目录已插入文首' },
  { label: '改写语气', icon: 'tune', toast: '语气已调整为简洁' },
];

interface ToggleDemo {
  name: string;
  label: string;
  description: string;
  checked: boolean;
}

const SWITCHES: ToggleDemo[] = [
  { name: 'motion', label: '动效预览', description: '页面过渡使用弹簧曲线', checked: true },
  { name: 'sound', label: '声音反馈', description: '保存时播放轻提示音', checked: false },
  { name: 'sync', label: '自动同步', description: '离开页面后上传草稿', checked: false },
];

const CHECKBOXES: ToggleDemo[] = [
  { name: 'tone', label: '保留莫奈色调层级', description: '卡片与按钮只由语义表面色阶分层', checked: true },
  { name: 'bounce', label: '启用拖拽弹性回弹', description: '松手后玻璃按弹簧曲线归位', checked: true },
];

interface CardDemo {
  kind: 'elevated' | 'surface' | 'filled';
  title: string;
  body: string;
  icon: IconName;
  toast: string;
}

const CARDS: CardDemo[] = [
  {
    kind: 'elevated',
    title: 'Elevated Card',
    body: '低一档的表面色阶加一级柔和外投影，靠 elevation 浮起而不是描边。',
    icon: 'auto_awesome',
    toast: 'Elevated 卡片：已打开任务详情',
  },
  {
    kind: 'surface',
    title: 'Surface Tonal Card',
    body: '中间偏深的 Surface 色阶做低饱和基底，不画线也能读出层级。',
    icon: 'schedule',
    toast: 'Surface 卡片：已打开日程详情',
  },
  {
    kind: 'filled',
    title: 'Filled Card',
    body: '最高表面色阶强调分组，不需要阴影也能分层。',
    icon: 'tag',
    toast: 'Filled 卡片：已打开标签详情',
  },
];

/** 控件的首屏初值：与数据表同源，避免默认值散落两处。 */
function initialFlags(items: readonly ToggleDemo[]): Record<string, boolean> {
  return items.reduce<Record<string, boolean>>((all, item) => ({ ...all, [item.name]: item.checked }), {});
}

/**
 * `/lab` 的组件画廊核心展示岛：外观全部是静态莫奈 MD3 Expressive（零装饰描边、
 * 只靠语义 Tonal 表面与色阶分层），交互与物理全部交给官方 liquid-glass 组件。
 */
export function GlassLabGallery() {
  const { mode, primary } = useMonetTheme();
  const [filters, setFilters] = useState<string[]>([]);
  const [switches, setSwitches] = useState<Record<string, boolean>>(() => initialFlags(SWITCHES));
  const [checks, setChecks] = useState<Record<string, boolean>>(() => initialFlags(CHECKBOXES));
  const [lastSwitch, setLastSwitch] = useState('无');
  const [radius, setRadius] = useState(20);

  const toggleFilter = (label: string) => {
    setFilters((current) => (current.includes(label) ? current.filter((item) => item !== label) : [...current, label]));
  };

  const changeSwitch = (item: ToggleDemo, checked: boolean) => {
    setSwitches((current) => ({ ...current, [item.name]: checked }));
    setLastSwitch(`${item.label} 已${checked ? '开启' : '关闭'}`);
  };

  const filterSummary = filters.length > 0
    ? `筛选条件：${filters.join(' · ')}（${filters.length}/${FILTER_CHIPS.length}）`
    : '筛选条件：全部示例';
  const switchSummary = `开关状态：${SWITCHES.map(({ name, label }) => `${label} ${switches[name] ? '开' : '关'}`).join(' / ')}`;

  /** 异步液滴的真实任务：重放当前莫奈偏好的整份语义令牌。 */
  async function resyncTokens() {
    await getThemeBridge()?.apply(readMd3Theme());
    notify('已重新同步当前莫奈语义令牌');
  }

  return (
    <div className="lab-gallery__body">
      <section className="lab-gallery__sector" aria-labelledby="lab-gallery-buttons">
        <h3 className="lab-gallery__title" id="lab-gallery-buttons">按钮家族</h3>
        <p className="lab-gallery__note">五档强调从实心递减到纯文本，全部零描边：层级由语义令牌与 Tonal 表面承担，玻璃只负责按压、拉伸与融合的物理层。</p>

        <div className="flex flex-wrap items-center gap-2.5">
          {BUTTON_ROLES.map((role) => (
            <Md3GlassButton key={role.label} size="md" className={role.look} onClick={() => notify(role.toast)}>
              {role.label}
            </Md3GlassButton>
          ))}
        </div>
        <p className="lab-gallery__caption">静态保持莫奈层级，按住可拖拽拉伸，拉近相邻按钮可触发液态融合。</p>

        <div className="lab-gallery__group">
          <h4 className="lab-gallery__heading">Split Button</h4>
          <p className="lab-gallery__note">主操作与菜单同处一块玻璃：列表从这块玻璃里长出来，选中项交给 Snackbar 回报。</p>
          <div className="lab-gallery__row">
            <GlassDropdownMenu>
              <GlassButtonGroup material="tinted" size="md" aria-label="发布操作" className={`${primaryChip} self-start w-fit`}>
                <GlassButtonGroupItem onClick={() => notify('已发布到主页')}>发布</GlassButtonGroupItem>
                <GlassButtonGroupSeparator />
                <GlassDropdownMenuTrigger asChild>
                  <GlassButtonGroupItem aria-label="更多发布选项">
                    <Md3Icon name="expand_more" />
                  </GlassButtonGroupItem>
                </GlassDropdownMenuTrigger>
              </GlassButtonGroup>
              <GlassDropdownMenuContent aria-label="更多发布选项">
                {SPLIT_MENU.map((item) => (
                  <GlassDropdownMenuItem key={item.label} onSelect={() => notify(item.toast)}>{item.label}</GlassDropdownMenuItem>
                ))}
              </GlassDropdownMenuContent>
            </GlassDropdownMenu>
          </div>
        </div>

        <div className="lab-gallery__group">
          <h4 className="lab-gallery__heading">异步液滴与气泡</h4>
          <p className="lab-gallery__note">液滴会随真实异步任务融进按钮，完成后带回对勾；气泡本身是一块会呼吸的玻璃说明层。</p>
          <div className="flex flex-wrap items-center gap-2.5">
            <GlassActionButton
              material="tinted"
              size="md"
              className={tertiaryChip}
              pendingLabel="同步配色中"
              successLabel="已同步"
              resetAfter={2200}
              onAction={resyncTokens}
            >
              同步配色
            </GlassActionButton>
            <GlassPopover>
              {/* 触发器自带 bg-white/60 与 text-neutral-900（同在 utilities 层），
                  必须加 `!` 才能让莫奈表面色与文字色落地；它是官方 GlassPopoverTrigger，
                  不参与 Md3GlassButton 迁移，也没有 size prop（固定 h-12），
                  这一行要与 40px 的液滴按钮齐平，所以只在这枚触发器上覆写成 h-10。 */}
              <GlassPopoverTrigger className="!h-10 !bg-[var(--md-sys-color-surface-container-high)] !text-[var(--md-sys-color-on-surface)]">设计原则</GlassPopoverTrigger>
              <GlassPopoverContent>
                <GlassPopoverTitle>静态外观与交互物理层</GlassPopoverTitle>
                <GlassPopoverDescription>
                  版面本身始终是一张静态的莫奈 MD3 Expressive 版面：层级、色阶与圆角只由语义令牌承担，零装饰描边。按住、拖拽、融合与弹出这些物理行为全部由官方 liquid-glass 组件负责，两层各管一件事，互不覆盖。
                </GlassPopoverDescription>
                <GlassPopoverClose variant="solid">明白了</GlassPopoverClose>
              </GlassPopoverContent>
            </GlassPopover>
          </div>
        </div>
      </section>

      <section className="lab-gallery__sector" aria-labelledby="lab-gallery-chips">
        <h3 className="lab-gallery__title" id="lab-gallery-chips">芯片组</h3>
        <p className="lab-gallery__note">Filter 记录可叠加的筛选条件，Assist 提供快捷动作，Suggestion 给出下一步建议；三者同为 sm 玻璃胶囊，只换表面色阶。</p>

        <div className="lab-gallery__group">
          <span className="lab-gallery__caption">Filter Chips</span>
          <div className="lab-gallery__row gap-2" role="group" aria-label="筛选条件">
            {FILTER_CHIPS.map((label) => {
              const active = filters.includes(label);
              return (
                <Md3GlassButton
                  key={label}
                  size="sm"
                  aria-pressed={active}
                  icon={active ? <Md3Icon name="check" /> : undefined}
                  iconPosition="start"
                  className={active ? tonalChip : quietChip}
                  onClick={() => toggleFilter(label)}
                >
                  {label}
                </Md3GlassButton>
              );
            })}
          </div>
          <p className="lab-gallery__filter-summary" aria-live="polite">{filterSummary}</p>
        </div>

        <div className="lab-gallery__group">
          <span className="lab-gallery__caption">Assist Chips</span>
          <div className="lab-gallery__row gap-2">
            {ASSIST_CHIPS.map((chip) => (
              <Md3GlassButton
                key={chip.label}
                size="sm"
                icon={<Md3Icon name={chip.icon} />}
                iconPosition="start"
                className={quietChip}
                onClick={() => notify(chip.toast)}
              >
                {chip.label}
              </Md3GlassButton>
            ))}
          </div>
        </div>

        <div className="lab-gallery__group">
          <span className="lab-gallery__caption">Suggestion Chips</span>
          <div className="lab-gallery__row gap-2">
            {SUGGESTION_CHIPS.map((chip) => (
              <Md3GlassButton
                key={chip.label}
                size="sm"
                icon={<Md3Icon name={chip.icon} />}
                iconPosition="start"
                className={tertiaryChip}
                onClick={() => notify(chip.toast)}
              >
                {chip.label}
              </Md3GlassButton>
            ))}
          </div>
        </div>
      </section>

      <section className="lab-gallery__sector" aria-labelledby="lab-gallery-controls">
        <h3 className="lab-gallery__title" id="lab-gallery-controls">莫奈动态着色表单控件</h3>
        <p className="lab-gallery__note">开关、复选框与滑块都由官方玻璃控件绘制；轨道、填充与开启底色直接取当前莫奈 primary，明暗跟着页面走。</p>

        <div className="lab-gallery__group">
          <span className="lab-gallery__caption">Switch</span>
          <div className="lab-gallery__switches">
            {SWITCHES.map((item) => (
              <div key={item.name} className="lab-gallery__switch-row">
                <Switch
                  checked={Boolean(switches[item.name])}
                  onChange={(checked) => changeSwitch(item, checked)}
                  label={item.label}
                  description={item.description}
                  theme={mode}
                  color={primary}
                  size="md"
                  name={item.name}
                />
              </div>
            ))}
          </div>
          <p className="lab-gallery__summary">{switchSummary}</p>
          <p className="lab-gallery__live" aria-live="polite">最近一次变更：{lastSwitch}</p>
        </div>

        <div className="lab-gallery__group">
          <span className="lab-gallery__caption">Checkbox</span>
          <div className="lab-gallery__checks">
            {CHECKBOXES.map((item) => (
              <Checkbox
                key={item.name}
                checked={Boolean(checks[item.name])}
                onChange={(checked) => setChecks((current) => ({ ...current, [item.name]: checked }))}
                label={item.label}
                description={item.description}
                theme={mode}
                color={primary}
                size="md"
                name={item.name}
              />
            ))}
          </div>
        </div>

        <div className="lab-gallery__group">
          <span className="lab-gallery__caption">RangeSlider</span>
          <div className="lab-gallery__slider-row">
            <RangeSlider
              value={radius}
              onChange={setRadius}
              min={0}
              max={36}
              step={2}
              label="表面圆角预览"
              theme={mode}
              color={primary}
              size="md"
              showValue={false}
            />
            <span className="lab-gallery__value" aria-hidden="true">{radius}px</span>
          </div>
          <div
            className="lab-gallery__preview bg-[var(--md-sys-color-surface-container-high)]"
            style={{ borderRadius: `${radius}px` }}
            aria-hidden="true"
          />
        </div>
      </section>

      <section className="lab-gallery__sector lab-gallery__sector--wide" aria-labelledby="lab-gallery-cards">
        <h3 className="lab-gallery__title" id="lab-gallery-cards">三层 Tonal 卡片</h3>
        <p className="lab-gallery__note">同一份内容放在 Elevated / Surface Tonal / Filled 三层纯色调表面上，圆角 24px，不带任何描边；层级只靠色阶与一级 elevation 读出。</p>
        <div className="lab-gallery__cards">
          {CARDS.map((card) => (
            <button
              key={card.title}
              className={`lab-gallery__card lab-gallery__card--${card.kind} md3-state-layer`}
              type="button"
              data-md3-ripple
              onClick={() => notify(card.toast)}
            >
              <span className="lab-gallery__card-head">
                <Md3Icon name={card.icon} size={20} />
                <span className="lab-gallery__card-title">{card.title}</span>
              </span>
              <span className="lab-gallery__card-body">{card.body}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="lab-gallery__sector lab-gallery__sector--wide" aria-labelledby="lab-gallery-feedback">
        <h3 className="lab-gallery__title" id="lab-gallery-feedback">反馈与液态玻璃确认弹窗</h3>
        <p className="lab-gallery__note">确认题走模态 alert dialog：焦点进入窗内、Esc 取消、点外部不关闭；确认结果由全局 Snackbar 回报。</p>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* asChild 要求唯一子元素：触发器里直接给 Md3GlassButton（不是 Fragment），玻璃才挂得上。 */}
          <GlassDialog alert>
            <GlassDialogTrigger asChild>
              <Md3GlassButton size="md" className={primaryChip}>打开确认弹窗</Md3GlassButton>
            </GlassDialogTrigger>
            <GlassDialogContent>
              <GlassDialogTitle>删除这份草稿？</GlassDialogTitle>
              <GlassDialogDescription>草稿会移到回收站，30 天内可以恢复。已发布的内容不受影响。</GlassDialogDescription>
              <GlassDialogFooter>
                <GlassDialogClose>取消</GlassDialogClose>
                <GlassDialogClose variant="solid" onClick={() => notify('草稿已删除，可在回收站恢复')}>删除草稿</GlassDialogClose>
              </GlassDialogFooter>
            </GlassDialogContent>
          </GlassDialog>

          <Md3GlassButton size="md" className={tonalChip} onClick={() => notify('Snackbar 演示：消息已发送')}>
            触发 Snackbar
          </Md3GlassButton>
        </div>
      </section>
    </div>
  );
}

export default GlassLabGallery;
