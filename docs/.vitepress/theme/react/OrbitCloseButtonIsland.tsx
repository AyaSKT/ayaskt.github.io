import { GlassButton } from '@/components/liquid-glass/glass-button'
import GlassIcon from './GlassIcon'
import { useGlassTint } from './useGlassTint'

export default function OrbitCloseButtonIsland({ onClose }: { onClose: () => void }) {
  const tint = useGlassTint()
  return (
    <GlassButton
      size="md"
      material="clear"
      tint={tint}
      className="aya-glass-clear aya-glass-focus w-10 px-0! rounded-full"
      aria-label="关闭"
      onClick={onClose}
      icon={<GlassIcon name="close" />}
    />
  )
}
