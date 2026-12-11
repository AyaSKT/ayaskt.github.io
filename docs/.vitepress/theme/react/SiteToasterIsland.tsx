import { useEffect } from 'react'
import { GlassToaster, toast } from '@/components/liquid-glass/glass-toast'
import { bindSiteToaster } from './toast-bus'
import { useGlassTint } from './useGlassTint'

export default function SiteToasterIsland() {
  const tint = useGlassTint()
  useEffect(() => bindSiteToaster((message, { type = 'default', ...options }) => {
    if (type === 'default') toast(message, options)
    else toast[type](message, options)
  }), [])

  return (
    <GlassToaster
      side="top"
      align="end"
      gather={false}
      tint={tint}
      className="aya-glass-toasts"
      title="提示"
      aria-label="提示"
      labels={{ less: '收起', clear: '清空' }}
    />
  )
}
