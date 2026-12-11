import { GlassButton } from '@/components/liquid-glass/glass-button'
import GlassIcon from './GlassIcon'
import { useGlassTint, useNavGlassBlur } from './useGlassTint'

interface Props {
  active: boolean
  onClick: () => void
}

export default function HamburgerButtonIsland({ active, onClick }: Props) {
  const tint = useGlassTint()
  const blur = useNavGlassBlur()
  return (
    <GlassButton
      size="lg"
      material="clear"
      tint={tint}
      blur={blur}
      className="aya-glass-clear aya-glass-focus w-12 px-0!"
      aria-label="移动导航"
      aria-expanded={active}
      aria-controls="VPNavScreen"
      onClick={onClick}
      icon={<GlassIcon name={active ? 'close' : 'menu'} />}
    />
  )
}
