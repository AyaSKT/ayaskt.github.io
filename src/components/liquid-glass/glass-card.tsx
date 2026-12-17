import { useMemo, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react'

import { GlassLayer, type GlassMaterial, type GlassOptics } from './glass-layer'

export type GlassCardProps = {
  children?: ReactNode
  /** Glass look. Default `clear`: frosts and bends what is behind. `tinted` takes the card's own background colour. */
  material?: GlassMaterial
  /** Clear glass: how much tint covers the backdrop (0–1). Default: 0.85 of white on a light page, 0.62 of a dark grey on a dark one; yours applies to both. */
  tint?: number
  /** Clear glass: how much the backdrop is frosted, in px like CSS `blur()` (default 3). `0` shows it sharp. */
  blur?: number
  /** Repaint the backdrop every frame, for content that moves behind the card. It then draws while on screen. */
  live?: boolean
  /** Fine-tuning of the glass: tint colour, a rim line, frost mix, bend, light and shadow. Merged over the card's own. */
  optics?: GlassOptics
  className?: string
} & Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'className'>

// The card's own glass: the rim pulls the backdrop towards the centre by 6.5% of the viewport,
// fading as (1 − d / (0.7 × half))^12, so the bend stays close to the edge; then a 3 px frost over
// the bent picture, 1.5 times as saturated, under an 85% white tint (62% of rgb(40 40 40) on a dark
// page). The dark tint, frost and saturation follow Glisse (github.com/0kzh/glisse, MIT).
// The tint and frost alone separate the card from the backdrop in both themes.
const CARD_OPTICS: GlassOptics = {
  bendMode: 'radial',
  borderColor: '#000000',
  borderAlpha: 0,
  borderWidth: 0.95,
  outlineColor: '#000000',
  outlineAlpha: 0,
  outlineWidth: 0.1,
  frostMix: 1,
  frostEdge: 1,
  saturation: 1.5,
  refraction: 1,
  bendDepth: 0.7,
  bendCurve: 12,
  dispersion: 0,
  magnify: 0,
  light: 0,
  cursorLight: false,
  shadow: 0,
}
const TINT = 0.85
const DARK = { tintColor: '#282828', tint: 0.62, borderColor: '#ffffff', borderAlpha: 0, outlineColor: '#000000', outlineAlpha: 0 }
const BLUR = 3

// The look before the glass draws (first paint, and the permanent look without WebGL2):
// the same tint and frost in CSS, through --glass-card-tint (-dark) and --glass-card-blur.
const fallback: Record<GlassMaterial, string> = {
  // Text follows the glass's own tone once it draws, so it reads on any backdrop.
  clear:
    'bg-white/(--glass-card-tint) text-neutral-900 backdrop-blur-(--glass-card-blur) backdrop-saturate-150 dark:bg-[#282828]/(--glass-card-tint-dark) dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900',
  tinted: '',
}

export function GlassCard({ children, material = 'clear', tint, blur = BLUR, live = false, optics, className = '', style, ...rest }: GlassCardProps) {
  // Rounded unless you bring your own corners: any `rounded-*` class replaces the default
  // (the stylesheet's order, not the class order, would otherwise decide which one wins).
  const corners = /(^|\s)!?rounded-/.test(className) ? '' : 'rounded-[28px]'
  const look = {
    '--glass-card-tint': `${Math.min(1, Math.max(0, tint ?? TINT)) * 100}%`,
    '--glass-card-tint-dark': `${Math.min(1, Math.max(0, tint ?? DARK.tint)) * 100}%`,
    '--glass-card-blur': `${Math.max(0, blur)}px`,
  } as CSSProperties
  const glass = useMemo<GlassOptics>(
    () => ({
      ...CARD_OPTICS,
      ...optics,
      dark: {
        tintColor: DARK.tintColor,
        tint: tint ?? DARK.tint,
        borderColor: optics?.borderColor ?? DARK.borderColor,
        borderAlpha: optics?.borderAlpha ?? DARK.borderAlpha,
        outlineColor: optics?.outlineColor ?? DARK.outlineColor,
        outlineAlpha: optics?.outlineAlpha ?? DARK.outlineAlpha,
        ...optics?.dark,
      },
    }),
    [optics, tint],
  )
  return (
    <div data-glass-host="" className={`${corners} ${fallback[material]} ${className}`} style={{ ...look, ...style }} {...rest}>
      {/* The glass layer must be the host's first child. */}
      <GlassLayer material={material} tint={tint ?? TINT} blur={blur} live={live} swell={false} optics={glass} />
      {children}
    </div>
  )
}

export default GlassCard
