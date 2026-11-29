// Small helpers shared by the scenes: fonts loaded before the first frame, springs, a paper or ink stage.
import { useEffect, useState } from "react"
import { AbsoluteFill, continueRender, delayRender, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion"

export const FPS = 30
export const REPO = "Romcharted/mangacn"
export const SITE = "mangacn.romain-sonnet.fr"

/** Holds the render until the kit's four fonts are loaded. */
export function useFonts() {
  const [handle] = useState(() => delayRender("fonts"))
  useEffect(() => {
    const faces = [
      '400 32px "Atkinson Hyperlegible Next Variable"',
      '700 32px "Atkinson Hyperlegible Next Variable"',
      '400 32px "Patrick Hand SC"',
      '400 32px "Dela Gothic One"',
      '400 32px "Zen Kaku Gothic New"',
    ]
    Promise.all(faces.map((f) => document.fonts.load(f, "Aaドン")))
      .then(() => document.fonts.ready)
      .finally(() => continueRender(handle))
  }, [handle])
}

/** A spring from 0 to 1 starting at `at` (frames). */
export function usePop(at = 0, damping = 12, stiffness = 180) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  return spring({ frame: frame - at, fps, config: { damping, stiffness, mass: 0.6 } })
}

/** 0 → 1 between two frames, clamped. */
export function useRamp(from: number, to: number, ease?: (t: number) => number) {
  const frame = useCurrentFrame()
  return interpolate(frame, [from, to], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease })
}

/** A hand-held camera shake for a few frames after `at`. */
export function useShake(at: number, frames = 8, amount = 14) {
  const frame = useCurrentFrame()
  const t = frame - at
  if (t < 0 || t > frames) return "translate(0px, 0px)"
  const k = 1 - t / frames
  const x = Math.sin(t * 9.1) * amount * k
  const y = Math.cos(t * 7.3) * amount * k
  return `translate(${x}px, ${y}px)`
}

/** The page: paper (or ink with `dark`), the kit's tokens, an optional accent preset. */
export function Stage({
  dark = false,
  accent = "stamp",
  className = "",
  style,
  children,
}: {
  dark?: boolean
  accent?: string
  className?: string
  style?: React.CSSProperties
  children: React.ReactNode
}) {
  return (
    <AbsoluteFill data-accent={accent} className={`${dark ? "dark " : ""}bg-background font-sans text-foreground ${className}`} style={style}>
      {children}
    </AbsoluteFill>
  )
}

/** Characters of `text` typed by frame `frame`, at `cps` characters a second from `at`. */
export function typed(text: string, frame: number, at: number, cps = 28) {
  const n = Math.max(0, Math.floor(((frame - at) / FPS) * cps))
  return text.slice(0, n)
}

export function Logo({ size = 96 }: { size?: number }) {
  return (
    <span className="inline-flex items-center font-sfx leading-none" style={{ fontSize: size }}>
      manga<span className="ink-fill" style={{ padding: `0 ${size * 0.12}px` }}>cn</span>
    </span>
  )
}

/** A text cursor that blinks twice a second. */
export function Caret({ frame }: { frame: number }) {
  return <span style={{ visibility: Math.floor(frame / 15) % 2 ? "hidden" : "visible" }}>▍</span>
}
