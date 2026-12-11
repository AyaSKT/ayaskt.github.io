import type { MouseEvent } from 'react'
import { GlassButton } from '@/components/liquid-glass/glass-button'
import GlassIcon from './GlassIcon'
import { useGlassTint, useNavGlassBlur } from './useGlassTint'

interface Props {
  dark: boolean
  label: string
  mobile: boolean
  onToggle: (event: MouseEvent<HTMLElement>) => void
}

export default function AppearanceButtonIsland({ dark, label, mobile, onToggle }: Props) {
  const tint = useGlassTint()
  const blur = useNavGlassBlur()
  return (
    <GlassButton
      size={mobile ? 'lg' : 'md'}
      material="clear"
      tint={tint}
      blur={blur}
      className={`VPSwitchAppearance aya-appearance-switch aya-glass-clear aya-glass-focus ${mobile ? 'w-12' : 'w-10'} px-0!`}
      role="switch"
      aria-checked={dark}
      aria-label={label}
      title={label}
      onClick={onToggle}
      icon={<GlassIcon name={dark ? 'moon' : 'sun'} />}
    />
  )
}
