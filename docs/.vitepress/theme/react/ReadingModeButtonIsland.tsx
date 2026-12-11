import { useLayoutEffect, useRef } from 'react'
import { GlassButton } from '@/components/liquid-glass/glass-button'
import GlassIcon from './GlassIcon'
import { useGlassTint, useNavGlassBlur } from './useGlassTint'

interface Props {
  active: boolean
  mobile: boolean
  label: string
  onToggle: () => void
}

const activeColors = 'bg-[#2e3440] text-white dark:bg-[#eceff4] dark:text-[#18222e]'

export function ReadingModeExitButton({ onExit }: { onExit: () => void }) {
  const exitButton = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    exitButton.current?.focus({ preventScroll: true })
  }, [])

  return (
    <GlassButton
      ref={exitButton}
      size="lg"
      material="tinted"
      className={`aya-glass-focus ${activeColors}`}
      onClick={onExit}
      icon={<GlassIcon name="exit" />}
      iconPosition="start"
    >
      退出阅读
    </GlassButton>
  )
}

export default function ReadingModeButtonIsland({ active, mobile, label, onToggle }: Props) {
  const tint = useGlassTint()
  const blur = useNavGlassBlur()
  return (
    <GlassButton
      size={mobile ? 'lg' : 'md'}
      material={active ? 'tinted' : 'clear'}
      tint={tint}
      blur={active ? undefined : blur}
      className={`reading-mode-button aya-glass-focus ${mobile ? 'w-12' : 'w-10'} px-0! ${active ? activeColors : 'aya-glass-clear'}`}
      aria-label={label}
      aria-pressed={active}
      title={label}
      onClick={onToggle}
      icon={<GlassIcon name="book" />}
    />
  )
}
