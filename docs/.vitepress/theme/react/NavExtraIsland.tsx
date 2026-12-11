import type { DefaultTheme } from 'vitepress/theme'
import { Menu, MenuTrigger } from '@ui-sdk/react/menu'
import { GlassButtonGroup, GlassButtonGroupItem } from '@/components/liquid-glass/glass-button-group'
import { GlassMenuItem } from '@/components/liquid-glass/glass-menu'
import GlassIcon from './GlassIcon'
import { GlassMenuPanel } from './GlassMenuPanel'
import { SocialIcon, socialLabel } from './SocialLinksIsland'
import { useGlassTint, useNavGlassBlur } from './useGlassTint'

export default function NavExtraIsland({ links }: { links: DefaultTheme.SocialLink[] }) {
  const tint = useGlassTint()
  const blur = useNavGlassBlur()
  return (
    <Menu>
      <GlassButtonGroup material="clear" tint={tint} blur={blur} size="md" className="aya-glass-clear aya-menu-anchor w-10 border-0! p-0!" aria-label="更多选项">
        <MenuTrigger
          render={(
            <GlassButtonGroupItem className="aya-glass-focus h-10! w-10 px-0!" aria-label="社交链接" title="社交链接">
              <GlassIcon name="more" />
            </GlassButtonGroupItem>
          )}
        />
      </GlassButtonGroup>
      <GlassMenuPanel side="bottom" align="end">
        {links.map((link) => (
          <GlassMenuItem
            key={link.link}
            className="aya-glass-focus aya-nav-social-link"
            label={socialLabel(link)}
            onSelect={() => window.open(link.link, '_blank', 'noopener,noreferrer')}
          >
            <SocialIcon icon={link.icon} />
            <span>{socialLabel(link)}</span>
            <GlassIcon name="external" className="ml-auto" />
          </GlassMenuItem>
        ))}
      </GlassMenuPanel>
    </Menu>
  )
}
