import { GlassButton } from '@/components/liquid-glass/glass-button'
import GlassIcon from './GlassIcon'
import { useGlassTint } from './useGlassTint'

interface Props {
  href: string
  text: string
  external?: boolean
}

export default function LinkGlassButtonIsland({ href, text, external = false }: Props) {
  const tint = useGlassTint()
  return (
    <GlassButton asChild size="md" material="clear" tint={tint} className="aya-glass-clear aya-glass-focus px-3.5! text-xs! no-underline" icon={<GlassIcon name={external ? 'external' : 'arrow'} />}>
      <a href={href} target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined}>{text}</a>
    </GlassButton>
  )
}
