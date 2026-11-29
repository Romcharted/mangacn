// The README's pictures, taken from the built site (run after `npm run build`):
//   docs/hero.png, docs/hero-dark.png   the home page at 1280 × 800, light and dark
//   docs/demo.gif                       a short tour: a button is hit, the examples change, a component page
// Frames are screenshots taken while Playwright drives the page; Python's Pillow assembles the GIF.
//
//   node scripts/readme-media.mjs [url]   default: serves site/dist with vite preview
import { spawnSync } from "node:child_process"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { chromium } from "playwright-core"

let base = process.argv[2]
let server
if (!base) {
  const { preview } = await import("vite")
  server = await preview({ preview: { port: 5216, strictPort: false }, logLevel: "error" })
  base = server.resolvedUrls.local[0]
}
base = base.replace(/\/?$/, "/")
const docs = new URL("../docs/", import.meta.url).pathname
const browser = await chromium.launch()
const size = { width: 1280, height: 800 }

// Hero, light and dark
for (const scheme of ["light", "dark"]) {
  const page = await browser.newPage({ viewport: size, colorScheme: scheme, reducedMotion: "reduce" })
  await page.goto(base)
  await page.waitForSelector('[data-manga="button"]')
  await page.waitForTimeout(1200)
  await page.screenshot({ path: join(docs, scheme === "light" ? "hero.png" : "hero-dark.png") })
  await page.close()
}

// The tour
const dir = mkdtempSync(join(tmpdir(), "mangacn-frames-"))
const frames = []
const page = await browser.newPage({ viewport: size, colorScheme: "light" })
const shot = async (hold = 0) => {
  const file = join(dir, `${String(frames.length).padStart(4, "0")}.png`)
  await page.screenshot({ path: file })
  frames.push({ file, ms: Math.max(hold, 90) })
}
/** Frames for `ms` milliseconds of the page's life, as fast as screenshots allow, played at 10 a second. */
const film = async (ms) => {
  const end = Date.now() + ms
  while (Date.now() < end) await shot(100)
}

await page.goto(base)
await page.waitForSelector('[data-manga="button"]')
await page.waitForTimeout(1200)
await shot(1400)

// a button is hit
const hit = page.getByRole("button", { name: "Hit me!" })
await hit.hover()
await shot(400)
await hit.click()
await film(900)
await hit.click()
await film(700)

// three examples, each on its own page (an AI chat answering, a landing page, a catalog)
for (const [slug, ms] of [
  ["ai-chat", 2600],
  ["landing-page", 2000],
  ["catalog", 2000],
]) {
  await page.goto(`${base}examples/${slug}`)
  await page.waitForLoadState("networkidle")
  await page.waitForTimeout(900)
  await shot(ms)
}

// a component page
await page.goto(`${base}docs/components/speech-bubble`)
await page.waitForSelector("h1")
await page.waitForTimeout(1500)
await shot(2400)

await browser.close()
await server?.close()

// Assemble: 800 × 500, one shared palette, frames held as long as they lasted
writeFileSync(join(dir, "frames.json"), JSON.stringify(frames))
const python = `
import json, sys
from PIL import Image
frames = json.load(open(sys.argv[1]))
imgs = [Image.open(f["file"]).convert("RGB").resize((800, 500), Image.LANCZOS) for f in frames]
pal = imgs[0].quantize(colors=64, method=Image.Quantize.MEDIANCUT)
out = [im.quantize(palette=pal, dither=Image.Dither.NONE) for im in imgs]
out[0].save(sys.argv[2], save_all=True, append_images=out[1:], duration=[f["ms"] for f in frames], loop=0, optimize=True, disposal=1)
`
const r = spawnSync("python3", ["-c", python, join(dir, "frames.json"), join(docs, "demo.gif")], { stdio: "inherit" })
rmSync(dir, { recursive: true, force: true })
if (r.status !== 0) process.exit(1)
console.log(`docs/hero.png, docs/hero-dark.png and docs/demo.gif (${frames.length} frames) written`)
