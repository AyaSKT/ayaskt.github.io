import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'
import { Menu, MenuTrigger } from '@ui-sdk/react/menu'
import { GlassButtonGroup, GlassButtonGroupItem } from '@/components/liquid-glass/glass-button-group'
import { GlassMenuGroup, GlassMenuItem, GlassMenuSub, GlassMenuSubTrigger } from '@/components/liquid-glass/glass-menu'
import { compactNavItems, type NavGroup, type NavItem, type NavLink } from '../components/nav/nav-items'
import GlassIcon from './GlassIcon'
import { GlassMenuPanel } from './GlassMenuPanel'
import { useGlassTint, useNavGlassBlur } from './useGlassTint'

interface Props {
  items: NavItem[]
  compact: boolean
  routePath: string
  navigate: (href: string) => void
}

const HOVER_CLOSE_DELAY_MS = 160
const HOVER_CLICK_GUARD_MS = 350

const itemClass = 'aya-glass-focus aya-nav-tab gap-1! px-3! text-[13px]!'
const menuItemClass = 'aya-glass-focus aya-nav-dropdown-item'

function Label({ text }: { text: string }) {
  return <span dangerouslySetInnerHTML={{ __html: text }} />
}

function selectLink(item: NavLink, navigate: Props['navigate']) {
  if (item.external) window.open(item.href, '_blank', 'noopener,noreferrer')
  else navigate(item.href)
}

interface HoverHandlers {
  onPanelEnter: (event: PointerEvent<HTMLElement>) => void
  onPanelLeave: (event: PointerEvent<HTMLElement>) => void
}

function MenuItems({
  items,
  navigate,
  hover,
}: Pick<Props, 'items' | 'navigate'> & { hover: HoverHandlers }) {
  return (
    <GlassMenuGroup>
      {items.map((item) => 'href' in item ? (
        <GlassMenuItem
          key={item.text}
          label={item.text}
          className={menuItemClass}
          data-active={item.active || undefined}
          aria-current={item.active ? 'page' : undefined}
          onSelect={() => selectLink(item, navigate)}
        >
          <Label text={item.text} />
          {item.active ? <GlassIcon name="check" className="ml-auto" /> :
            item.external && !item.noIcon && <GlassIcon name="external" className="ml-auto" />}
        </GlassMenuItem>
      ) : !item.text ? (
        <MenuItems key={item.items[0]?.text} items={item.items} navigate={navigate} hover={hover} />
      ) : (
        <GlassMenuSub key={item.text}>
          <GlassMenuSubTrigger className={menuItemClass} data-active={item.active || undefined}>
            <Label text={item.text} />
            {item.active && <GlassIcon name="check" />}
          </GlassMenuSubTrigger>
          <GlassMenuPanel sub sideOffset={8} alignOffset={-6} onPointerEnter={hover.onPanelEnter} onPointerLeave={hover.onPanelLeave}>
            <MenuItems items={item.items} navigate={navigate} hover={hover} />
          </GlassMenuPanel>
        </GlassMenuSub>
      ))}
    </GlassMenuGroup>
  )
}

interface NavDropdownProps extends Pick<Props, 'navigate'> {
  group: NavGroup
  open: boolean
  onOpenChange: (open: boolean, reason?: string) => void
  onTriggerEnter: (event: PointerEvent<HTMLElement>) => void
  onTriggerLeave: (event: PointerEvent<HTMLElement>) => void
  hover: HoverHandlers
}

function NavDropdown({
  group,
  open,
  onOpenChange,
  onTriggerEnter,
  onTriggerLeave,
  hover,
  navigate,
}: NavDropdownProps) {
  return (
    <Menu
      modal={false}
      open={open}
      onOpenChange={(next, details) => onOpenChange(next, details?.reason)}
    >
      <MenuTrigger
        render={(
          <GlassButtonGroupItem
            className={itemClass}
            data-active={group.active || undefined}
            onPointerEnter={onTriggerEnter}
            onPointerLeave={onTriggerLeave}
          >
            <Label text={group.text || '更多'} />
            <GlassIcon name="chevron" className="size-3!" />
          </GlassButtonGroupItem>
        )}
      />
      <GlassMenuPanel
        side="bottom"
        align="start"
        onPointerEnter={hover.onPanelEnter}
        onPointerLeave={hover.onPanelLeave}
      >
        <MenuItems items={group.items} navigate={navigate} hover={hover} />
      </GlassMenuPanel>
    </Menu>
  )
}

export default function NavMenuIsland({ items, compact, routePath, navigate }: Props) {
  const tint = useGlassTint()
  const blur = useNavGlassBlur()
  const visibleItems = compact ? compactNavItems(items) : items
  const [openGroup, setOpenGroup] = useState<string | null>(null)
  const closeTimer = useRef(0)
  const hoverOpened = useRef<{ group: string; at: number } | null>(null)

  const cancelClose = useCallback(() => {
    window.clearTimeout(closeTimer.current)
    closeTimer.current = 0
  }, [])

  const scheduleClose = useCallback(() => {
    window.clearTimeout(closeTimer.current)
    closeTimer.current = window.setTimeout(() => {
      closeTimer.current = 0
      hoverOpened.current = null
      setOpenGroup(null)
    }, HOVER_CLOSE_DELAY_MS)
  }, [])

  useEffect(() => {
    cancelClose()
    hoverOpened.current = null
    setOpenGroup(null)
  }, [routePath, cancelClose])

  useEffect(() => () => window.clearTimeout(closeTimer.current), [])

  const hover: HoverHandlers = {
    onPanelEnter: (event) => {
      if (event.pointerType !== 'mouse') return
      cancelClose()
    },
    onPanelLeave: (event) => {
      if (event.pointerType !== 'mouse') return
      scheduleClose()
    },
  }

  return (
    <GlassButtonGroup material="clear" tint={tint} blur={blur} size="md" className="aya-glass-clear aya-menu-anchor" aria-label="站点栏目">
      {visibleItems.map((item) => 'href' in item ? (
          <GlassButtonGroupItem key={item.text} asChild className={itemClass}>
            <a
              href={item.href}
              target={item.target ?? (item.external ? '_blank' : undefined)}
              rel={item.rel ?? (item.external ? 'noopener noreferrer' : undefined)}
              data-active={item.active || undefined}
              aria-current={item.active ? 'page' : undefined}
              onPointerEnter={(event) => {
                if (event.pointerType === 'mouse' && openGroup) scheduleClose()
              }}
            >
              <Label text={item.text} />
              {item.external && !item.noIcon && <GlassIcon name="external" />}
            </a>
          </GlassButtonGroupItem>
        ) : (
          <NavDropdown
            key={item.text}
            group={item}
            open={openGroup === item.text}
            onOpenChange={(next, reason) => {
              cancelClose()
              if (next) {
                hoverOpened.current = null
                setOpenGroup(item.text)
                return
              }
              // Clicking a trigger moments after hovering it pins the menu open instead of immediately shutting it.
              if (
                reason === 'trigger-press' &&
                hoverOpened.current?.group === item.text &&
                performance.now() - hoverOpened.current.at < HOVER_CLICK_GUARD_MS
              ) {
                hoverOpened.current = null
                return
              }
              hoverOpened.current = null
              setOpenGroup((current) => (current === item.text ? null : current))
            }}
            onTriggerEnter={(event) => {
              if (event.pointerType !== 'mouse') return
              cancelClose()
              if (openGroup !== item.text) {
                hoverOpened.current = { group: item.text, at: performance.now() }
                setOpenGroup(item.text)
              }
            }}
            onTriggerLeave={(event) => {
              if (event.pointerType !== 'mouse') return
              scheduleClose()
            }}
            hover={hover}
            navigate={navigate}
          />
        ))}
    </GlassButtonGroup>
  )
}
