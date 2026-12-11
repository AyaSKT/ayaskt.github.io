import { useLayoutEffect, useRef } from 'react'
import type { DefaultTheme } from 'vitepress/theme'
import { GlassButtonGroup, GlassButtonGroupItem } from '@/components/liquid-glass/glass-button-group'
import { useGlassTint, useNavGlassBlur } from './useGlassTint'

export function socialLabel({ ariaLabel, icon, link }: DefaultTheme.SocialLink) {
  return ariaLabel || (typeof icon === 'string' ? icon : link)
}

function MaskIcon({ icon }: { icon: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  // vp-icons.css 只在生产构建里提供 --icon；缺失时与 VPSocialLink 一样改用 iconify 在线图标。
  useLayoutEffect(() => {
    const el = ref.current
    if (el && getComputedStyle(el).maskImage === 'none' && getComputedStyle(el).webkitMaskImage === 'none') {
      el.style.setProperty('--icon', `url("https://api.iconify.design/simple-icons/${encodeURIComponent(icon)}.svg")`)
    }
  }, [icon])
  return <span ref={ref} aria-hidden="true" className={`vpi-social-${icon} aya-nav-social-icon`} />
}

export function SocialIcon({ icon }: Pick<DefaultTheme.SocialLink, 'icon'>) {
  return typeof icon === 'string' ? (
    <MaskIcon icon={icon} />
  ) : (
    <span aria-hidden="true" className="aya-nav-social-svg" dangerouslySetInnerHTML={{ __html: icon.svg }} />
  )
}

export default function SocialLinksIsland({ links }: { links: DefaultTheme.SocialLink[] }) {
  const tint = useGlassTint()
  const blur = useNavGlassBlur()
  return (
    <GlassButtonGroup material="clear" tint={tint} blur={blur} size="md" className="aya-glass-clear border-0!" aria-label="社交链接">
      {links.map((link) => (
        <GlassButtonGroupItem key={link.link} asChild className="aya-glass-focus aya-nav-social-link w-8 px-0!">
          <a href={link.link} aria-label={socialLabel(link)} target="_blank" rel="me noopener">
            <SocialIcon icon={link.icon} />
          </a>
        </GlassButtonGroupItem>
      ))}
    </GlassButtonGroup>
  )
}
