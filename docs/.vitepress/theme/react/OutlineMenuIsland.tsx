import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Menu, MenuTrigger } from '@ui-sdk/react/menu'
import { GlassButtonGroup, GlassButtonGroupItem } from '@/components/liquid-glass/glass-button-group'
import { GlassMenuGroup, GlassMenuItem, GlassMenuLabel } from '@/components/liquid-glass/glass-menu'
import GlassIcon from './GlassIcon'
import { GlassMenuPanel } from './GlassMenuPanel'
import { useGlassTint, useNavGlassBlur } from './useGlassTint'

export interface OutlineEntry {
  title: string
  link: string
  level: number
}

interface Props {
  items: OutlineEntry[]
  label: string
  routePath: string
  activeLink: () => string | null
  onJump: (link: string) => void
}

export default function OutlineMenuIsland({ items, label, routePath, activeLink, onJump }: Props) {
  const tint = useGlassTint()
  const blur = useNavGlassBlur()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState<string | null>(null)
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => setOpen(false), [routePath])
  useEffect(() => {
    if (!open) return
    const frame = requestAnimationFrame(() => {
      list.current?.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' })
    })
    return () => cancelAnimationFrame(frame)
  }, [open])
  const topLevel = Math.min(...items.map((item) => item.level))

  return (
    <Menu
      open={open}
      onOpenChange={(next) => {
        if (next) setActive(activeLink())
        setOpen(next)
      }}
    >
      <GlassButtonGroup material="clear" tint={tint} blur={blur} size="md" className="aya-glass-clear aya-menu-anchor w-10 border-0! p-0!" aria-label={label}>
        <MenuTrigger
          render={(
            <GlassButtonGroupItem className="aya-glass-focus h-10! w-10 px-0!" aria-label={label} title={label}>
              <GlassIcon name="outline" />
            </GlassButtonGroupItem>
          )}
        />
      </GlassButtonGroup>
      <GlassMenuPanel side="bottom" align="end" className="aya-glass-menu-panel aya-outline-menu">
        <GlassMenuGroup>
          <GlassMenuLabel>{label}</GlassMenuLabel>
          <div ref={list} className="aya-outline-menu-list">
            {items.map((item) => (
              <GlassMenuItem
                key={item.link}
                label={item.title}
                className="aya-glass-focus aya-nav-dropdown-item aya-outline-menu-item"
                style={{ '--outline-depth': item.level - topLevel } as CSSProperties}
                data-depth={item.level - topLevel}
                data-active={item.link === active || undefined}
                aria-current={item.link === active ? 'location' : undefined}
                onSelect={() => onJump(item.link)}
              >
                <span>{item.title}</span>
              </GlassMenuItem>
            ))}
          </div>
        </GlassMenuGroup>
      </GlassMenuPanel>
    </Menu>
  )
}
