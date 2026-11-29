// One demo per frame, to pick the ones that read well on screen (render with --sequence).
import { AbsoluteFill, useCurrentFrame } from "remotion"
import { DEMOS } from "./demos"
import { Stage, useFonts } from "./kit"

const NAMES = Object.keys(DEMOS) as (keyof typeof DEMOS)[]
export const PROBE_FRAMES = NAMES.length

export function Probe() {
  useFonts()
  const name = NAMES[useCurrentFrame()]
  const Demo = DEMOS[name]
  return (
    <Stage>
      <div className="absolute font-mono" style={{ left: 20, top: 10, fontSize: 28 }}>
        {name}
      </div>
      <AbsoluteFill className="items-center justify-center">
        <div style={{ zoom: 1.4, width: 1100 }}>
          <Demo />
        </div>
      </AbsoluteFill>
    </Stage>
  )
}
