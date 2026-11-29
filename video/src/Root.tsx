import "./style.css"
import { Audio, Composition, interpolate, Series, staticFile } from "remotion"
import { FPS, useFonts } from "./kit"
import { Probe, PROBE_FRAMES } from "./Probe"
import { BeforeAfter, DarkMode, EndCard, Facts, Inked, Install, Interfaces, Intro, type LiveSpec, Pieces, Restyled, Strip } from "./trailer"

// Scene boundaries, in frames at 30 fps, on the music's phrases (see trailer.tsx).
const CUT = { inked: 163, before: 243, install: 345, stripA: 483, restyled: 615, stripB: 695, pieces: 818, dark: 939, interfaces: 1020, facts: 1148, end: 1328, out: 1440 }

// Our own pieces first: what shadcn/ui does not have.
const STRIP_A: LiveSpec[] = [
  { demo: "magazine-cover", label: "Magazine cover", width: 760 },
  { demo: "character-card", label: "Character card", tone: true },
  { demo: "ranking-list", label: "Ranking list", width: 520 },
]
const STRIP_B: LiveSpec[] = [
  { demo: "chapter-end", label: "Chapter end", width: 620 },
  { demo: "yonkoma", label: "Yonkoma", tone: true, width: 760 },
  { demo: "obi-band", label: "Obi band", width: 760 },
]

const MUSIC = "music/manga-opening-theme.mp3"

function Scenes({ cuts }: { cuts: [number, React.ReactNode][] }) {
  return (
    <Series>
      {cuts.map(([len, node], i) => (
        <Series.Sequence key={i} durationInFrames={len}>
          {node}
        </Series.Sequence>
      ))}
    </Series>
  )
}

function Trailer() {
  useFonts()
  const c = CUT
  return (
    <>
      <Audio src={staticFile(MUSIC)} volume={(f) => interpolate(f, [c.out - 50, c.out], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      <Scenes
        cuts={[
          [c.inked, <Intro />],
          [c.before - c.inked, <Inked />],
          [c.install - c.before, <BeforeAfter />],
          [c.stripA - c.install, <Install />],
          [c.restyled - c.stripA, <Strip items={STRIP_A} len={c.restyled - c.stripA} />],
          [c.stripB - c.restyled, <Restyled />],
          [c.pieces - c.stripB, <Strip items={STRIP_B} len={c.pieces - c.stripB} />],
          [c.dark - c.pieces, <Pieces />],
          [c.interfaces - c.dark, <DarkMode />],
          [c.facts - c.interfaces, <Interfaces />],
          [c.end - c.facts, <Facts />],
          [c.out - c.end, <EndCard />],
        ]}
      />
    </>
  )
}

/** The silent cut for the README (a GIF): the stamp, our pieces, the bubbles, the end card. */
function Readme() {
  useFonts()
  const c = CUT
  return (
    <Scenes
      cuts={[
        [c.before - c.inked, <Inked />],
        [c.restyled - c.stripA, <Strip items={STRIP_A} len={c.restyled - c.stripA} />],
        [c.dark - c.pieces, <Pieces />],
        [100, <EndCard />],
      ]}
    />
  )
}

export function Root() {
  return (
    <>
      <Composition id="Trailer" component={Trailer} durationInFrames={CUT.out} fps={FPS} width={1920} height={1080} />
      <Composition id="Readme" component={Readme} durationInFrames={80 + 132 + 121 + 100} fps={FPS} width={1920} height={1080} />
      <Composition id="Probe" component={Probe} durationInFrames={PROBE_FRAMES} fps={FPS} width={1920} height={1080} />
    </>
  )
}
