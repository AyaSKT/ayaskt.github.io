import { GlassButton } from '@/components/liquid-glass/glass-button'
import GlassIcon from './GlassIcon'
import { useGlassTint, useNavGlassBlur } from './useGlassTint'

interface Props {
  text: string
  label?: string
  shortcuts?: string
  mobile: boolean
  wide: boolean
  onClick: (event: MouseEvent) => void
}

export default function NavSearchButtonIsland({ text, label, shortcuts, mobile, wide, onClick }: Props) {
  const tint = useGlassTint()
  const blur = useNavGlassBlur()
  const width = mobile ? 'w-12 px-0!' : wide ? 'px-3!' : 'w-10 px-0!'

  return (
    <GlassButton
      size={mobile ? 'lg' : 'md'}
      material="clear"
      tint={tint}
      blur={blur}
      className={`VPNavBarSearchButton aya-glass-clear aya-glass-focus ${width}`}
      aria-label={label ?? text}
      aria-keyshortcuts={shortcuts}
      onClick={(event) => onClick(event.nativeEvent)}
      icon={<GlassIcon name="search" />}
      iconPosition="start"
    >
      {wide && (
        <span className="inline-flex items-center gap-2 text-[13px]">
          {text}
          <kbd className="aya-nav-shortcut rounded-md border border-current/20 px-1.5 py-0.5 text-[11px] opacity-80" aria-hidden="true">
            <span className="aya-nav-key-mac">⌘K</span>
            <span className="aya-nav-key-pc">Ctrl K</span>
          </kbd>
        </span>
      )}
    </GlassButton>
  )
}
