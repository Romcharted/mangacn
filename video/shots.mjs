// Screenshots of the built site for the trailer (run `npm run build` at the root first):
//   public/shots/home-<accent>.png, home-dark.png   the home page at 1600 × 900, 2×
//   public/shots/view-<slug>.png                    each full-screen interface, 1600 × 900, 2×
//   public/shots/tall-<slug>.png                    long pages, full height (panned in the video)
//
//   node shots.mjs [url]   default: serves ../site/dist with vite preview
import { cpSync, mkdirSync } from "node:fs"
import { chromium } from "playwright-core"

const out = new URL("./public/shots/", import.meta.url).pathname
mkdirSync(out, { recursive: true })
// the demos' art, served by Remotion from public/art
cpSync(new URL("../site/public/art/", import.meta.url).pathname, new URL("./public/art/", import.meta.url).pathname, { recursive: true })
let base = process.argv[2]
let server
if (!base) {
  // vite preview reads vite.config.ts from the working directory: run it from the repository root
  process.chdir(new URL("..", import.meta.url).pathname)
  const { preview } = await import("vite")
  server = await preview({ preview: { port: 5217, strictPort: false }, logLevel: "error" })
  base = server.resolvedUrls.local[0]
}
base = base.replace(/\/?$/, "/")

const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2, reducedMotion: "reduce" })
const shoot = async (path, file, { full = false, wait = 1200 } = {}) => {
  const page = await ctx.newPage()
  await page.goto(base + path)
  await page.waitForLoadState("networkidle")
  await page.waitForTimeout(wait)
  // a lazy section further down may take the focus and scroll the page: start from the top
  await page.evaluate(() => {
    document.activeElement instanceof HTMLElement && document.activeElement.blur()
    window.scrollTo(0, 0)
  })
  await page.waitForTimeout(300)
  if (full) {
    const h = await page.evaluate(() => Math.min(document.documentElement.scrollHeight, 6000))
    await page.setViewportSize({ width: 1600, height: h })
    await page.waitForTimeout(600)
  }
  await page.screenshot({ path: out + file })
  await page.close()
  console.log(file)
}

for (const accent of ["stamp", "indigo", "pine", "ochre"]) await shoot(`?dark=0&accent=${accent}`, `home-${accent}.png`)
await shoot("?dark=1&accent=stamp", "home-dark.png")
for (const slug of ["dashboard", "tasks", "ai-chat", "manga-reader", "catalog", "sign-in", "author-site", "portfolio", "landing-page", "story-landing"]) {
  await shoot(`view/${slug}?dark=0&accent=stamp`, `view-${slug}.png`)
}
for (const slug of ["landing-page", "story-landing", "author-site"]) {
  await shoot(`view/${slug}?dark=0&accent=stamp`, `tall-${slug}.png`, { full: true })
}
await shoot("docs/components/speech-bubble?dark=0&accent=stamp", "doc-speech-bubble.png")

await browser.close()
await server?.close()
