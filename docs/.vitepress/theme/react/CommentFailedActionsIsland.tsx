import { GlassButton } from '@/components/liquid-glass/glass-button'
import GlassIcon from './GlassIcon'
import { useGlassTint } from './useGlassTint'

interface Props {
  discussionsUrl: string
  onRetry: () => void
}

const primaryTintClasses =
  'aya-glass-focus bg-[#a6533c] text-white dark:bg-[#88c0d0] dark:text-[#18222e] [--aya-glass-focus-color:#b85f45] dark:[--aya-glass-focus-color:#88c0d0]'

export default function CommentFailedActionsIsland({ discussionsUrl, onRetry }: Props) {
  const tint = useGlassTint()
  return (
    <div className="flex flex-wrap items-center justify-center gap-2.5">
      <GlassButton
        size="md"
        material="tinted"
        className={primaryTintClasses}
        icon={<GlassIcon name="refresh" />}
        iconPosition="start"
        onClick={onRetry}
      >
        重试
      </GlassButton>
      <GlassButton
        asChild
        size="md"
        material="clear"
        tint={tint}
        className="aya-glass-clear aya-glass-focus no-underline"
        icon={<GlassIcon name="external" />}
      >
        <a href={discussionsUrl} target="_blank" rel="noopener noreferrer">
          在 GitHub 上查看
        </a>
      </GlassButton>
    </div>
  )
}
