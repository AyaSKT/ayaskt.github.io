import type { ComponentProps, ReactNode } from 'react'
import { MenuContent, MenuSubContent } from '@ui-sdk/react/menu'
import { GlassLayer, type GlassOptics } from '@/components/liquid-glass/glass-layer'
import { useGlassTint } from './useGlassTint'

type Props = Omit<ComponentProps<typeof MenuContent>, 'children'> & { children?: ReactNode; sub?: boolean }

const MENU_GLASS_LIGHT_TINT = 0.1
const MENU_GLASS_REST_HEIGHT = 48

const MENU_GLASS_OPTICS: GlassOptics = {
  clearBlur: 0,
  clearBlurEdge: 0,
  refraction: 0.85,
  shadowSoftness: 0.9,
  shadowOffset: 0.7,
}

/**
 * Dropdown menu glass: transparent liquid glass with hover swell and press light/flash.
 * Hosting GlassLayer directly on Content lets the engine see menuitem clicks and hover,
 * while portaling root menus to body keeps pointer events from leaking into the nav bar.
 */
export function GlassMenuPanel({ children, sub = false, sideOffset = 12, className, container, ...props }: Props) {
  const Content = sub ? MenuSubContent : MenuContent
  const tint = useGlassTint() > 0 ? MENU_GLASS_LIGHT_TINT : 0
  const portalContainer = sub ? container : (container ?? (typeof document !== 'undefined' ? document.body : undefined))
  const panelClass = className
    ? (className.includes('aya-glass-menu-panel') ? className : `aya-glass-menu-panel ${className}`)
    : 'aya-glass-menu-panel'

  return (
    <Content
      data-glass-host=""
      data-glass-skip=""
      className={panelClass}
      container={portalContainer}
      sideOffset={sideOffset}
      {...props}
    >
      <GlassLayer
        material="clear"
        tint={tint}
        blur={0}
        restHeight={MENU_GLASS_REST_HEIGHT}
        optics={MENU_GLASS_OPTICS}
        pull={false}
      />
      <div className="aya-glass-menu-items">{children}</div>
    </Content>
  )
}
