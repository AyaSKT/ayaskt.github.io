import type { ComponentProps, ReactNode } from 'react'
import { MenuContent, MenuSubContent } from '@ui-sdk/react/menu'
import { GlassLayer } from '@/components/liquid-glass/glass-layer'
import { useGlassTint, useNavGlassBlur } from './useGlassTint'

type Props = Omit<ComponentProps<typeof MenuContent>, 'children'> & { children?: ReactNode; sub?: boolean }

/**
 * The nav bar's own glass, as a menu panel: same tint and GPU frost blur as the bar's
 * controls, so both read as one material without synchronous layout queries.
 */
export function GlassMenuPanel({ children, sub = false, sideOffset = 8, ...props }: Props) {
  const Content = sub ? MenuSubContent : MenuContent
  const tint = useGlassTint()
  const blur = useNavGlassBlur()
  return (
    <Content data-glass-skip="" className="aya-glass-menu-panel" sideOffset={sideOffset} {...props}>
      <div data-glass-host="" className="aya-glass-menu-surface" aria-hidden="true">
        <GlassLayer material="clear" tint={tint} blur={blur} swell={false} />
      </div>
      <div className="aya-glass-menu-items">{children}</div>
    </Content>
  )
}
