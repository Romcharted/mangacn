// The README's home screenshot, taken from the built site (run after `npm run build`):
//   docs/hero.png   the home page at 1280 × 800, light (the README shows it in GitHub's dark theme too)
// The trailer and docs/demo.gif are made with Remotion in video/ (see video/README.md).
//
//   node scripts/readme-media.mjs [url]   default: serves site/dist with vite preview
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

const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, colorScheme: "light", reducedMotion: "reduce" })
await page.goto(`${base}?dark=0`)
await page.waitForSelector('[data-manga="button"]')
await page.waitForTimeout(1200)
await page.evaluate(() => window.scrollTo(0, 0))
await page.screenshot({ path: join(docs, "hero.png") })

await browser.close()
await server?.close()
console.log("docs/hero.png written")
