// The mangacn trailer. Cut to "Manga Opening Theme" (SoundsByAmelia, Pixabay Content License): the band comes in at
// 5.42 s and the phrases turn at 14.76, 16.10, 27.26, 38.26 and 44.26 s; every scene starts on one of those.
// Motion: long eased moves (expo out for entrances, ease-in-out for the camera), staggered reveals, few cuts.
import { Badge } from "@/components/ui/manga/badge"
import { Button, buttonClassName } from "@/components/ui/manga/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/manga/dropdown-menu"
import { Progress } from "@/components/ui/manga/progress"
import { Switch } from "@/components/ui/manga/switch"
import { Burst } from "@/components/manga/burst"
import { Screentone } from "@/components/manga/screentone"
import { Sfx } from "@/components/manga/sfx"
import { SpeechBubble } from "@/components/manga/speech-bubble"
import { SpeedLines } from "@/components/manga/speed-lines"
import { Stamp } from "@/components/manga/stamp"
import { useLayoutEffect, useRef, useState } from "react"
import { AbsoluteFill, Audio, Easing, Img, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion"
import { DEMOS, type DemoName } from "./demos"
import { Caret, Logo, REPO, SITE, Stage, typed } from "./kit"

export const EXPO = Easing.bezier(0.16, 1, 0.3, 1)
export const SMOOTH = Easing.bezier(0.65, 0, 0.35, 1)
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const
/** 0 → 1 between two frames. */
const ramp = (frame: number, a: number, b: number, easing = EXPO) => interpolate(frame, [a, b], [0, 1], { ...clamp, easing })

/** A Kenney sound (CC0) at `at` frames into the scene. */
export function Fx({ name, at = 0, volume = 0.6 }: { name: string; at?: number; volume?: number }) {
  return (
    <Sequence from={at} layout="none">
      <Audio src={staticFile(`kenney/${name}.ogg`)} volume={volume} />
    </Sequence>
  )
}

/** Scales a child to fit a box from its natural size (transform only: the child lays out as on the site). */
function Fit({ w, h, max = 4, width, children }: { w: number; h: number; max?: number; width?: number; children: React.ReactNode }) {
  const inner = useRef<HTMLDivElement>(null)
  const [s, setS] = useState(1)
  useLayoutEffect(() => {
    const el = inner.current
    if (!el) return
    const measure = () => setS(Math.min(max, w / el.offsetWidth, h / el.offsetHeight))
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [w, h, max])
  return (
    <div className="flex items-center justify-center" style={{ width: w, height: h }}>
      <div ref={inner} style={{ width, flex: "none", scale: String(s) }}>
        {children}
      </div>
    </div>
  )
}

/* ---------- manga pages seen through a camera ---------- */
type Pt = [number, number]
export type PanelSpec = {
  pts: [Pt, Pt, Pt, Pt]
  /** frame the panel is inked (its outline draws, then its content lands) */
  at: number
  label?: string
  tone?: boolean
  children: React.ReactNode
}
export type Shot = { f: number; x: number; y: number; s: number }

const bbox = (pts: Pt[]) => {
  const xs = pts.map((p) => p[0])
  const ys = pts.map((p) => p[1])
  const x = Math.min(...xs)
  const y = Math.min(...ys)
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }
}
/** The camera shot that frames a panel with a margin. */
export const frameOn = (pts: Pt[], f: number, fill = 0.88): Shot => {
  const b = bbox(pts)
  return { f, x: b.x + b.w / 2, y: b.y + b.h / 2, s: fill * Math.min(1920 / b.w, 1080 / b.h) }
}

function Panel({ spec }: { spec: PanelSpec }) {
  const frame = useCurrentFrame()
  const b = bbox(spec.pts)
  const local = spec.pts.map(([x, y]) => [x - b.x, y - b.y] as Pt)
  const per = local.reduce((sum, p, i) => sum + Math.hypot(p[0] - local[(i + 1) % 4][0], p[1] - local[(i + 1) % 4][1]), 0)
  const ink = ramp(frame, spec.at, spec.at + 16, SMOOTH)
  const land = ramp(frame, spec.at + 8, spec.at + 30)
  const poly = local.map((p) => `${p[0]}px ${p[1]}px`).join(", ")
  return (
    <div className="absolute" style={{ left: b.x, top: b.y, width: b.w, height: b.h }}>
      <div className="absolute inset-0 bg-background" style={{ clipPath: `polygon(${poly})` }}>
        {spec.tone && <Screentone pattern="dots" density={0.14} fade="bottom" className="absolute inset-0" />}
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ opacity: land, scale: String(interpolate(land, [0, 1], [0.94, 1])), translate: `0px ${interpolate(land, [0, 1], [24, 0])}px` }}
        >
          {spec.children}
        </div>
        {spec.label && (
          <div
            className="absolute ink-fill font-letter uppercase"
            style={{ left: 36, top: 30, fontSize: 40, lineHeight: 1, padding: "10px 18px 12px", opacity: land, translate: `${interpolate(land, [0, 1], [-30, 0])}px 0px` }}
          >
            {spec.label}
          </div>
        )}
      </div>
      <svg className="absolute inset-0 overflow-visible" width={b.w} height={b.h}>
        <polygon
          points={local.map((p) => p.join(",")).join(" ")}
          fill="none"
          stroke="var(--foreground)"
          strokeWidth={9}
          strokeLinejoin="miter"
          strokeDasharray={per}
          strokeDashoffset={per * (1 - ink)}
        />
      </svg>
    </div>
  )
}

/** A page bigger than the screen; the camera glides between shots. */
function Page({ panels, shots, width = 3200, height = 1800 }: { panels: PanelSpec[]; shots: Shot[]; width?: number; height?: number }) {
  const frame = useCurrentFrame()
  const fs = shots.map((s) => s.f)
  const opt = { ...clamp, easing: SMOOTH }
  const x = interpolate(frame, fs, shots.map((s) => s.x), opt)
  const y = interpolate(frame, fs, shots.map((s) => s.y), opt)
  const s = interpolate(frame, fs, shots.map((s) => s.s), opt)
  return (
    <div className="absolute" style={{ left: 0, top: 0, width, height, transformOrigin: "0 0", transform: `translate(${960 - x * s}px, ${540 - y * s}px) scale(${s})` }}>
      {panels.map((p, i) => (
        <Panel key={i} spec={p} />
      ))}
    </div>
  )
}

/** A live component from the site's demos, fitted to its panel. */
function Live({ demo, pts, width, max }: { demo: DemoName; pts: Pt[]; width?: number; max?: number }) {
  const b = bbox(pts)
  const Demo = DEMOS[demo]
  return (
    <Fit w={b.w * 0.74} h={b.h * 0.7} width={width} max={max ?? 4}>
      <Demo />
    </Fit>
  )
}

/* ---------- 1. Intro: a page of art inks itself, the camera pulls back (0 → 5.42 s) ---------- */
const INTRO: { pts: [Pt, Pt, Pt, Pt]; art: string }[] = [
  { pts: [[40, 40], [1500, 40], [1440, 1000], [40, 1000]], art: "suzu-portrait-896" },
  { pts: [[1536, 40], [2400, 40], [2400, 1000], [1476, 1000]], art: "page-2-lighthouse-864" },
  { pts: [[2436, 40], [3160, 40], [3160, 1000], [2436, 1000]], art: "map-600" },
  { pts: [[40, 1036], [1700, 1036], [1660, 1760], [40, 1760]], art: "page-1-bridge-864" },
  { pts: [[1736, 1036], [3160, 1036], [3160, 1760], [1696, 1760]], art: "bridge-far-864" },
]
export function Intro() {
  const frame = useCurrentFrame()
  const band = ramp(frame, 100, 128)
  return (
    <Stage>
      <Fx name="bookOpen" at={2} volume={0.5} />
      <Page
        panels={INTRO.map((p, i) => ({
          pts: p.pts,
          at: 4 + i * 14,
          children: <Img src={staticFile(`art/${p.art}.webp`)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />,
        }))}
        shots={[
          { ...frameOn(INTRO[0].pts, 0, 1.25) },
          { f: 163, x: 1600, y: 900, s: 0.6 },
        ]}
      />
      <AbsoluteFill className="items-center justify-center">
        <div
          className="bg-background font-sans font-bold tracking-tight border-ink"
          style={{ fontSize: 150, lineHeight: 1, padding: "26px 56px 34px", borderWidth: 10, clipPath: `inset(0 ${100 - band * 100}% 0 0)` }}
        >
          shadcn/ui
        </div>
      </AbsoluteFill>
    </Stage>
  )
}

/* ---------- 2. The band comes in: the stamp (5.42 → 8.1 s) ---------- */
export function Inked() {
  const frame = useCurrentFrame()
  const stamp = interpolate(frame, [0, 10], [2.4, 1], { ...clamp, easing: EXPO })
  const push = interpolate(frame, [0, 80], [1, 1.06])
  return (
    <Stage dark>
      <Fx name="impactPlank_medium_000" volume={0.9} />
      <Fx name="drawKnife2" volume={0.5} />
      <AbsoluteFill style={{ scale: String(push) }}>
        <SpeedLines variant="focus" hole={0.5} density={0.5} animated={false} seed={3} className="absolute inset-0" />
        <AbsoluteFill className="items-center justify-center" style={{ gap: 60 }}>
          <div className="bg-background font-sans font-bold tracking-tight" style={{ fontSize: 150, lineHeight: 1, padding: "20px 50px 28px" }}>
            shadcn/ui
          </div>
          <div style={{ zoom: 4.4, scale: String(stamp), rotate: "-6deg" }}>
            <Stamp animated={false}>Inked like a manga</Stamp>
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
    </Stage>
  )
}

/* ---------- 3. Before / after: one slow brush stroke (8.1 → 11.5 s) ---------- */
function PlainButtons() {
  const base: React.CSSProperties = {
    height: 36,
    padding: "0 16px",
    borderRadius: 8,
    fontFamily: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
    fontSize: 14,
    fontWeight: 500,
    display: "inline-flex",
    alignItems: "center",
  }
  return (
    <div className="flex items-center gap-3">
      <span style={{ ...base, background: "#18181b", color: "#fafafa" }}>Get started</span>
      <span style={{ ...base, background: "#fff", color: "#18181b", border: "1px solid #e4e4e7" }}>Learn more</span>
    </div>
  )
}
export function BeforeAfter() {
  const frame = useCurrentFrame()
  const title = ramp(frame, 0, 22)
  const wipe = interpolate(frame, [22, 66], [-12, 112], { ...clamp, easing: SMOOTH })
  const after = ramp(frame, 60, 80)
  const chips = ["Same components", "Same props", "Your code"]
  return (
    <Stage>
      <Fx name="cloth1" at={24} volume={0.7} />
      <AbsoluteFill className="items-center" style={{ paddingTop: 150 }}>
        <div className="relative font-letter uppercase" style={{ fontSize: 72, lineHeight: 1, height: 80 }}>
          <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap" style={{ opacity: title * (1 - after), translate: `0px ${(1 - title) * 30}px` }}>
            Your shadcn/ui components
          </span>
          <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap" style={{ opacity: after, translate: `0px ${(1 - after) * 30}px` }}>
            …inked.
          </span>
        </div>
      </AbsoluteFill>
      <AbsoluteFill className="items-center justify-center">
        <div style={{ zoom: 3.6 }} className="relative">
          <div style={{ clipPath: `inset(0 0 0 ${wipe}%)` }}>
            <PlainButtons />
          </div>
          <div className="absolute inset-0 flex items-center" style={{ clipPath: `inset(-20% ${100 - wipe}% -20% 0)` }}>
            <div className="flex items-center gap-3">
              <Button>Get started</Button>
              <Button variant="outline">Learn more</Button>
            </div>
          </div>
        </div>
      </AbsoluteFill>
      {wipe > -12 && wipe < 112 && (
        <div className="absolute bg-foreground" style={{ top: -100, bottom: -100, width: 140, left: `calc(${wipe}% - 70px)`, transform: "skewX(-12deg)" }} />
      )}
      <AbsoluteFill className="items-center justify-end" style={{ paddingBottom: 150 }}>
        <div className="flex gap-6">
          {chips.map((c, i) => {
            const p = ramp(frame, 70 + i * 6, 92 + i * 6)
            return (
              <div key={c} className="border-ink bg-background font-letter uppercase" style={{ fontSize: 44, padding: "10px 26px", opacity: p, translate: `0px ${(1 - p) * 40}px` }}>
                {c}
              </div>
            )
          })}
        </div>
      </AbsoluteFill>
    </Stage>
  )
}

/* ---------- 4. Install: one command, then the hit on the phrase (11.5 → 16.1 s, hit at 14.76 s) ---------- */
const COMMAND = `npx shadcn@latest add ${REPO}/button`
export function Install() {
  const frame = useCurrentFrame()
  const hit = 98
  const term = ramp(frame, 0, 18)
  const card = ramp(frame, 50, 74)
  const don = interpolate(frame, [hit, hit + 8], [0, 1], { ...clamp, easing: Easing.bezier(0.34, 1.56, 0.64, 1) })
  const px = interpolate(frame, [66, 94], [1860, 1420], { ...clamp, easing: SMOOTH })
  const py = interpolate(frame, [66, 94], [1060, 770], { ...clamp, easing: SMOOTH })
  const press = frame >= hit && frame < hit + 4
  const lines = ["✔ Checking registry.", "✔ Installing dependencies.", "✔ Created 2 files:", "  - components/ui/manga/button.tsx", "  - lib/manga/gestures.tsx"]
  return (
    <Stage style={{ filter: frame >= hit && frame < hit + 2 ? "invert(1)" : undefined }}>
      {Array.from({ length: 9 }, (_, i) => (
        <Fx key={i} name="click_002" at={6 + i * 4} volume={0.25} />
      ))}
      <Fx name="select_002" at={44} volume={0.4} />
      <Fx name="impactPunch_heavy_000" at={hit} volume={1} />
      <AbsoluteFill style={{ padding: "110px 100px", opacity: term }}>
        <div className="font-letter uppercase" style={{ fontSize: 60, lineHeight: 1 }}>
          One command. Only what it needs.
        </div>
      </AbsoluteFill>
      <div className="absolute ink-fill font-mono" style={{ left: 100, top: 240, width: 900, height: 580, padding: 40, fontSize: 25, lineHeight: 1.6, opacity: term, translate: `0px ${(1 - term) * 40}px` }}>
        <div>
          <span style={{ opacity: 0.6 }}>$ </span>
          {typed(COMMAND, frame, 6, 36)}
          {frame < 44 && <Caret frame={frame} />}
        </div>
        {lines.map((text, i) => {
          const p = ramp(frame, 44 + i * 3, 56 + i * 3)
          return (
            <div key={text} style={{ whiteSpace: "pre", opacity: p, translate: `${(1 - p) * -16}px 0px` }}>
              {text}
            </div>
          )
        })}
      </div>
      <div className="absolute" style={{ left: 1080, top: 240, width: 740, opacity: card, translate: `${(1 - card) * 60}px 0px` }}>
        <div className="border-ink bg-background font-mono" style={{ padding: 28, fontSize: 24, lineHeight: 1.55 }}>
          <div>import {"{ Button }"} from</div>
          <div>&nbsp;&nbsp;"@/components/ui/manga/button"</div>
          <div style={{ height: 14 }} />
          <div>{'<Button variant="shout">'}</div>
          <div>&nbsp;&nbsp;Hit me!</div>
          <div>{"</Button>"}</div>
        </div>
        <div className="relative flex items-center justify-center" style={{ height: 330 }}>
          {frame >= hit && <SpeedLines variant="focus" hole={0.45} density={0.6} animated={false} seed={4} className="absolute inset-0" style={{ opacity: 1 - ramp(frame, hit + 20, hit + 40) }} />}
          <div style={{ zoom: 2.8, translate: press ? "2px 2px" : undefined }}>
            <Button variant="shout" size="lg">
              Hit me!
            </Button>
          </div>
          {frame >= hit && (
            <div className="absolute" style={{ right: -40, top: -10, scale: String(don), rotate: "-12deg" }}>
              <Sfx size="xl" animated={false}>
                DON!
              </Sfx>
            </div>
          )}
        </div>
      </div>
      {frame >= 66 && frame < hit + 16 && (
        <svg className="absolute" style={{ left: px, top: py, scale: press ? "0.85" : "1" }} width="54" height="66" viewBox="0 0 18 22">
          <path d="M1 1 L1 18 L5.5 13.8 L8.6 20.6 L11.4 19.4 L8.4 12.8 L14.6 12.8 Z" fill="var(--background)" stroke="var(--foreground)" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      )}
    </Stage>
  )
}

/* ---------- 5. The components (16.1 → 27.26 s): our manga pieces on two strips, the restyled shadcn set between ---------- */
type LiveSpec = { demo: DemoName; label: string; width?: number; max?: number; tone?: boolean }

/** Three panels side by side, slanted gutters: the camera reads them left to right, close up, never zooming out. */
const STRIP: [Pt, Pt, Pt, Pt][] = [
  [[40, 40], [1880, 40], [1830, 1040], [40, 1040]],
  [[1916, 40], [3740, 40], [3790, 1040], [1866, 1040]],
  [[3776, 40], [5600, 40], [5600, 1040], [3826, 1040]],
]
export function Strip({ items, len }: { items: LiveSpec[]; len: number }) {
  // hold, move, hold, move, hold: about 1.3 s on each panel, 0.7 s between
  const hold = Math.round((len - 2 * 22) / 3)
  const a = hold
  const b = a + 22
  const c = b + hold
  const d = c + 22
  const shots: Shot[] = [
    frameOn(STRIP[0], 0, 0.9),
    frameOn(STRIP[0], a, 0.93),
    frameOn(STRIP[1], b, 0.9),
    frameOn(STRIP[1], c, 0.93),
    frameOn(STRIP[2], d, 0.9),
    frameOn(STRIP[2], len, 0.93),
  ]
  const at = [-14, a - 4, c - 4]
  return (
    <Stage>
      <Fx name="bookFlip2" volume={0.45} />
      <Fx name="cloth1" at={a} volume={0.35} />
      <Fx name="cloth1" at={c} volume={0.35} />
      <Page
        width={5640}
        height={1080}
        panels={STRIP.map((pts, i) => ({
          pts,
          at: at[i],
          label: items[i].label,
          tone: items[i].tone,
          children: <Live demo={items[i].demo} pts={pts} width={items[i].width} max={items[i].max} />,
        }))}
        shots={shots}
      />
    </Stage>
  )
}

/** The restyled shadcn/ui set in one still frame: an open menu, the command palette, a calendar. */
export function Restyled() {
  const frame = useCurrentFrame()
  const item = (i: number) => {
    const p = ramp(frame, 4 + i * 6, 30 + i * 6)
    return { opacity: p, translate: `0px ${(1 - p) * 50}px` }
  }
  const title = ramp(frame, 0, 24)
  const Command = DEMOS.command
  const Calendar = DEMOS.calendar
  return (
    <Stage>
      <Fx name="impactSoft_medium_001" at={6} volume={0.4} />
      <Screentone pattern="dots" density={0.1} fade="bottom" className="absolute inset-0" />
      <div className="absolute font-letter uppercase" style={{ left: 100, top: 80, fontSize: 64, lineHeight: 1, opacity: title, translate: `${(1 - title) * -40}px 0px` }}>
        And every shadcn/ui component, restyled
      </div>
      <div className="absolute border-ink-panel bg-background" style={{ left: 100, top: 200, width: 560, height: 780, borderWidth: 9, ...item(0) }}>
        <div className="absolute ink-fill font-letter uppercase" style={{ left: 24, top: 20, fontSize: 34, padding: "8px 16px 10px" }}>
          Dropdown menu
        </div>
        <div className="absolute" style={{ left: 60, top: 130, zoom: 2.2 }}>
          <DropdownMenu open modal={false}>
            <DropdownMenuTrigger className={buttonClassName({ variant: "outline" })}>Chapter 12</DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="mg-video-menu">
              <DropdownMenuGroup>
                <DropdownMenuLabel>Chapter</DropdownMenuLabel>
                <DropdownMenuItem>
                  Bookmark <DropdownMenuShortcut>B</DropdownMenuShortcut>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  Share <DropdownMenuShortcut>S</DropdownMenuShortcut>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  Read offline <DropdownMenuShortcut>O</DropdownMenuShortcut>
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive">Delete</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <div className="absolute border-ink-panel bg-background" style={{ left: 700, top: 200, width: 600, height: 780, borderWidth: 9, ...item(1) }}>
        <div className="absolute ink-fill font-letter uppercase" style={{ left: 24, top: 20, fontSize: 34, padding: "8px 16px 10px" }}>
          Command
        </div>
        <div className="absolute inset-0 flex items-center justify-center" style={{ paddingTop: 60 }}>
          <Fit w={520} h={600} max={2.4}>
            <Command />
          </Fit>
        </div>
      </div>
      <div className="absolute border-ink-panel bg-background" style={{ left: 1340, top: 200, width: 480, height: 780, borderWidth: 9, ...item(2) }}>
        <div className="absolute ink-fill font-letter uppercase" style={{ left: 24, top: 20, fontSize: 34, padding: "8px 16px 10px" }}>
          Calendar
        </div>
        <div className="absolute inset-0 flex items-center justify-center" style={{ paddingTop: 60 }}>
          <Fit w={420} h={600} max={2.4}>
            <Calendar />
          </Fit>
        </div>
      </div>
    </Stage>
  )
}


/* ---------- 6. Manga pieces: bubbles in reading order (27.26 → 31.3 s) ---------- */
export function Pieces() {
  const frame = useCurrentFrame()
  const pop = (at: number) => {
    const p = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: Easing.bezier(0.34, 1.56, 0.64, 1) })
    return { scale: String(p), opacity: Math.min(1, p * 2) }
  }
  const cap = ramp(frame, 70, 92)
  const drift = interpolate(frame, [0, 121], [1.02, 1.08])
  return (
    <Stage>
      {[8, 26, 44, 60].map((f) => (
        <Fx key={f} name="impactSoft_medium_001" at={f} volume={0.45} />
      ))}
      <AbsoluteFill style={{ scale: String(drift) }}>
        <div className="absolute overflow-hidden border-ink-panel bg-background" style={{ left: 40, top: 40, width: 1100, height: 1000, borderWidth: 9 }}>
          <Img src={staticFile("art/suzu-portrait-896.webp")} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 20%" }} />
          <div className="absolute" style={{ right: 40, top: 60, zoom: 2.4, ...pop(8) }}>
            <SpeechBubble tail="bottom" tailAlign="start" maxWidth="13rem" seed={2}>
              Did you eat my ink?
            </SpeechBubble>
          </div>
          <div className="absolute" style={{ left: 40, top: 360, zoom: 2.2, ...pop(26) }}>
            <SpeechBubble variant="thought" tail="end" maxWidth="11rem" seed={7}>
              …the cat did.
            </SpeechBubble>
          </div>
        </div>
        <div className="absolute overflow-hidden border-ink-panel bg-background" style={{ left: 1176, top: 40, width: 704, height: 482, borderWidth: 9 }}>
          <SpeedLines variant="focus" hole={0.4} density={0.5} animated={false} seed={2} className="absolute inset-0" />
          <div className="absolute inset-0 flex items-center justify-center" style={pop(44)}>
            <div style={{ zoom: 2.6 }}>
              <Sfx size="xl" rotate={-8} animated={false}>
                ドン
              </Sfx>
            </div>
          </div>
        </div>
        <div className="absolute overflow-hidden border-ink-panel bg-background" style={{ left: 1176, top: 558, width: 704, height: 482, borderWidth: 9 }}>
          <Screentone pattern="dots" density={0.16} fade="bottom" className="absolute inset-0" />
          <div className="absolute inset-0 flex items-center justify-center gap-10" style={pop(60)}>
            <div style={{ zoom: 2.4 }}>
              <SpeechBubble variant="shout" tail="none" maxWidth="10rem" seed={4}>
                NOT AGAIN!
              </SpeechBubble>
            </div>
          </div>
        </div>
      </AbsoluteFill>
      <div className="absolute ink-fill font-sfx uppercase" style={{ left: 70, bottom: 60, fontSize: 64, lineHeight: 1, padding: "16px 30px 20px", opacity: cap, translate: `${(1 - cap) * -60}px 0px` }}>
        + 42 manga pieces
      </div>
    </Stage>
  )
}

/* ---------- 7. Dark mode: the page turns over to its negative (31.3 → 34.0 s) ---------- */
function Sheet() {
  return (
    <AbsoluteFill className="items-center justify-center" style={{ gap: 40 }}>
      <div className="font-letter uppercase" style={{ fontSize: 64, lineHeight: 1 }}>
        Dark mode is the negative
      </div>
      <div style={{ zoom: 2.6 }} className="flex flex-col items-center gap-6">
        <div className="flex items-center gap-4">
          <Button variant="shout">Hit me!</Button>
          <Button variant="outline">Read now</Button>
          <Badge variant="burst">New</Badge>
          <Stamp tone="accent" rotate={-6} animated={false}>
            Sold out
          </Stamp>
        </div>
        <div className="flex w-[34rem] items-center gap-4">
          <Progress value={66} className="flex-1" />
          <Switch checked aria-label="On" />
        </div>
        <SpeechBubble tail="none" maxWidth="20rem" seed={3}>
          Same ink, flipped.
        </SpeechBubble>
      </div>
    </AbsoluteFill>
  )
}
export function DarkMode() {
  const frame = useCurrentFrame()
  const turn = interpolate(frame, [12, 50], [0, -180], { ...clamp, easing: SMOOTH })
  return (
    <AbsoluteFill className="bg-foreground" style={{ perspective: 2600 }}>
      <Fx name="bookFlip2" at={12} volume={0.8} />
      <Stage dark>
        <Sheet />
      </Stage>
      <AbsoluteFill style={{ transformOrigin: "0% 50%", rotate: `y ${turn}deg`, backfaceVisibility: "hidden" }}>
        <Stage>
          <Sheet />
        </Stage>
      </AbsoluteFill>
    </AbsoluteFill>
  )
}

/* ---------- 8. Three interfaces on tilted pages (34.0 → 38.26 s) ---------- */
const SHOTS = [
  { file: "view-landing-page.png", title: "Landing page", item: "landing-page" },
  { file: "view-manga-reader.png", title: "Manga reader", item: "manga-reader" },
  { file: "view-ai-chat.png", title: "AI chat", item: "ai-chat" },
]
export function Interfaces() {
  const frame = useCurrentFrame()
  const x = interpolate(frame, [0, 34, 46, 78, 90, 128], [0, 0, 1, 1, 2, 2.15], { ...clamp, easing: SMOOTH })
  return (
    <Stage>
      <Fx name="cloth1" at={34} volume={0.5} />
      <Fx name="cloth1" at={78} volume={0.5} />
      <Screentone pattern="dots" density={0.1} fade="top" className="absolute inset-0" />
      <AbsoluteFill style={{ perspective: 2400 }}>
        {SHOTS.map((s, i) => {
          const offset = i - x
          const enter = ramp(frame, i * 4, i * 4 + 26)
          return (
            <div
              key={s.file}
              className="absolute"
              style={{
                left: 960 - 640 + offset * 1420,
                top: 150,
                width: 1280,
                opacity: enter,
                transform: `rotateY(${-offset * 22 - 6}deg) rotateX(4deg) translateY(${(1 - enter) * 80}px)`,
              }}
            >
              <div className="overflow-hidden border-ink-panel bg-background tone-shadow" style={{ borderWidth: 8, height: 720 }}>
                <Img src={staticFile(`shots/${s.file}`)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "0 0" }} />
              </div>
              <div className="mt-6 flex items-baseline gap-6">
                <span className="ink-fill font-sfx uppercase" style={{ fontSize: 48, lineHeight: 1, padding: "10px 20px 14px" }}>
                  {s.title}
                </span>
                <span className="font-mono" style={{ fontSize: 22 }}>
                  add {REPO}/{s.item}
                </span>
              </div>
            </div>
          )
        })}
      </AbsoluteFill>
    </Stage>
  )
}

/* ---------- 9. What it is, in four lines, while the accent changes (38.26 → 44.26 s) ---------- */
const ACCENTS = ["stamp", "indigo", "pine", "ochre"] as const
export function Facts() {
  const frame = useCurrentFrame()
  const count = Math.round(interpolate(frame, [4, 44], [0, 128], { ...clamp, easing: EXPO }))
  const accent = ACCENTS[Math.min(3, Math.max(0, Math.floor((frame - 90) / 22) + 1))]
  const rows = ["Radix or Base UI", "Vite · Next.js · Laravel", "MIT, fonts under the OFL"]
  const right = ramp(frame, 30, 56)
  return (
    <Stage accent={frame < 90 ? "stamp" : accent}>
      {[90, 112, 134].map((f) => (
        <Fx key={f} name="switch_002" at={f} volume={0.4} />
      ))}
      <div className="absolute" style={{ left: 130, top: 170 }}>
        <div className="flex items-baseline gap-6">
          <span className="font-sfx" style={{ fontSize: 260, lineHeight: 1 }}>
            {count}
          </span>
          <span className="font-letter uppercase" style={{ fontSize: 58 }}>
            components
          </span>
        </div>
        <div className="mt-10 flex flex-col gap-5">
          {rows.map((r, i) => {
            const p = ramp(frame, 46 + i * 10, 70 + i * 10)
            return (
              <div key={r} className="font-letter uppercase" style={{ fontSize: 54, lineHeight: 1, opacity: p, translate: `${(1 - p) * -40}px 0px` }}>
                {r}
              </div>
            )
          })}
        </div>
      </div>
      <div className="absolute border-ink-panel bg-background" style={{ right: 120, top: 200, width: 700, height: 680, borderWidth: 9, opacity: right, translate: `${(1 - right) * 60}px 0px` }}>
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-6" style={{ zoom: 2 }}>
          <div className="flex items-center gap-3">
            <Button variant="shout">Hit me!</Button>
            <Badge variant="burst">New</Badge>
          </div>
          <Stamp tone="accent" rotate={-6} animated={false}>
            Sold out
          </Stamp>
          <div className="flex w-[18rem] items-center gap-3">
            <Progress value={66} className="flex-1" />
            <Switch checked aria-label="On" />
          </div>
          <div className="font-mono" style={{ fontSize: 13 }}>
            data-accent="{frame < 90 ? "stamp" : accent}"
          </div>
        </div>
      </div>
    </Stage>
  )
}

/* ---------- 10. End card, on the last phrase (44.26 → 48 s) ---------- */
export function EndCard() {
  const frame = useCurrentFrame()
  const logo = interpolate(frame, [0, 12], [1.8, 1], { ...clamp, easing: EXPO })
  const line = (at: number) => {
    const p = ramp(frame, at, at + 22)
    return { opacity: p, translate: `0px ${(1 - p) * 30}px` }
  }
  return (
    <Stage>
      <Fx name="impactPunch_heavy_000" volume={0.9} />
      <Fx name="impactPlank_medium_000" at={40} volume={0.7} />
      <SpeedLines variant="focus" hole={0.64} density={0.45} animated={false} seed={5} className="absolute inset-0" style={{ opacity: 1 - ramp(frame, 0, 40) * 0.5 }} />
      <AbsoluteFill className="items-center justify-center" style={{ gap: 40 }}>
        <div style={{ scale: String(logo) }}>
          <Logo size={200} />
        </div>
        <div className="bg-background font-letter uppercase" style={{ fontSize: 60, lineHeight: 1, padding: "4px 16px", ...line(12) }}>
          shadcn/ui, inked like a manga.
        </div>
        <div className="border-ink bg-background font-mono" style={{ fontSize: 34, padding: "18px 30px", ...line(20) }}>
          npx shadcn@latest add {REPO}/button
        </div>
        <div className="flex items-center gap-10 bg-background font-letter" style={{ fontSize: 46, padding: "4px 16px", ...line(28) }}>
          <span>{SITE}</span>
          <span>★ github.com/{REPO}</span>
        </div>
      </AbsoluteFill>
      {frame >= 40 && (
        <div className="absolute" style={{ right: 30, top: 30, zoom: 3.2, scale: String(interpolate(frame, [40, 48], [1.8, 1], { ...clamp, easing: EXPO })) }}>
          <Stamp tone="accent" rotate={10} animated={false}>
            v1.0
          </Stamp>
        </div>
      )}
    </Stage>
  )
}

export type { LiveSpec }
