import { GlassLayer } from '@/components/liquid-glass/glass-layer'
import { useGlassTint } from './useGlassTint'

/** 只有玻璃、不带内容的底层：挂在 Vue 控件内部当第一个子元素，宿主由 ReactIsland 的外层元素充当。 */
export default function GlassSurfaceIsland() {
  const tint = useGlassTint()
  return <GlassLayer material="clear" tint={tint} />
}
