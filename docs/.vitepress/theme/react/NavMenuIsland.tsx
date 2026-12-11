import { useEffect, useState } from 'react'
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

const itemClass = 'aya-glass-focus aya-nav-tab gap-1! px-3! text-[13px]!'
const menuItemClass = 'aya-glass-focus aya-nav-dropdown-item'

function Label({ text }: { text: string }) {
  return <span dangerouslySetInnerHTML={{ __html: text }} />
}

function selectLink(item: NavLink, navigate: Props['navigate']) {
  if (item.external) window.open(item.href, '_blank', 'noopener,noreferrer')
  else navigate(item.href)
}

function MenuItems({ items, navigate }: Pick<Props, 'items' | 'navigate'>) {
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
        <MenuItems key={item.items[0]?.text} items={item.items} navigate={navigate} />
      ) : (
        <GlassMenuSub key={item.text}>
          <GlassMenuSubTrigger className={menuItemClass} data-active={item.active || undefined}>
            <Label text={item.text} />
            {item.active && <GlassIcon name="check" />}
          </GlassMenuSubTrigger>
          <GlassMenuPanel sub sideOffset={8} alignOffset={-6}>
            <MenuItems items={item.items} navigate={navigate} />
          </GlassMenuPanel>
        </GlassMenuSub>
      ))}
    </GlassMenuGroup>
  )
}

function NavDropdown({ group, routePath, navigate }: { group: NavGroup } & Pick<Props, 'routePath' | 'navigate'>) {
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [routePath])

  return (
    <Menu open={open} onOpenChange={setOpen}>
      <MenuTrigger
        render={(
          <GlassButtonGroupItem className={itemClass} data-active={group.active || undefined}>
            <Label text={group.text || '更多'} />
            <GlassIcon name="chevron" className="size-3!" />
          </GlassButtonGroupItem>
        )}
      />
      <GlassMenuPanel side="bottom" align="start">
        <MenuItems items={group.items} navigate={navigate} />
      </GlassMenuPanel>
    </Menu>
  )
}

export default function NavMenuIsland({ items, compact, routePath, navigate }: Props) {
  const tint = useGlassTint()
  const blur = useNavGlassBlur()
  const visibleItems = compact ? compactNavItems(items) : items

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
            >
              <Label text={item.text} />
              {item.external && !item.noIcon && <GlassIcon name="external" />}
            </a>
          </GlassButtonGroupItem>
        ) : (
          <NavDropdown key={item.text} group={item} routePath={routePath} navigate={navigate} />
        ))}
    </GlassButtonGroup>
  )
}
