// Install test: the registry as a user gets it. Run after `npm run build` (it reads site/dist/r).
//
// For Radix and for Base UI, it creates a fresh Vite + shadcn project and:
//   1. adds only the Button: just the expected files appear, the project typechecks, builds and renders;
//   2. adds every item: the project typechecks, builds, and every block and the asChild / render patterns
//      (Button as a link, Dialog, Dropdown Menu, Tooltip, Toggle, Alert Dialog) render without a crash.
//
// The built JSON files are served locally, with their `Romcharted/mangacn/<name>` dependencies pointed at the
// local copies, so the test covers this checkout and not what is on GitHub.
//
//   node scripts/test-install.mjs                 both libraries
//   node scripts/test-install.mjs --lib radix     one library (radix | base)
//   node scripts/test-install.mjs --keep          keep the projects (their folder is printed)
import { spawn } from "node:child_process"
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { createServer } from "node:http"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { chromium } from "playwright-core"

const ROOT = resolve(new URL("..", import.meta.url).pathname)
const DIST = join(ROOT, "site/dist/r")
const SHADCN = join(ROOT, "node_modules/.bin/shadcn")
const args = process.argv.slice(2)
const libArg = args.includes("--lib") ? args[args.indexOf("--lib") + 1] : "all"
const LIBS = libArg === "all" ? ["radix", "base"] : [libArg]
const KEEP = args.includes("--keep")

if (!existsSync(DIST)) {
  console.error("site/dist/r is missing: run `npm run build` first.")
  process.exit(1)
}

const failures = []
const fail = (what) => {
  failures.push(what)
  console.log(`  ✗ ${what}`)
}
const ok = (what) => console.log(`  ✓ ${what}`)

/** Runs a command; resolves with its output, rejects with the tail of it on a non-zero exit. */
function run(cmd, cmdArgs, cwd, { allowFail = false } = {}) {
  return new Promise((done, reject) => {
    // vite preview (in this process) sets NODE_ENV=production: passed on, npm would drop every devDependency
    const env = { ...process.env }
    delete env.NODE_ENV
    const child = spawn(cmd, cmdArgs, { cwd, stdio: ["ignore", "pipe", "pipe"], env })
    let out = ""
    child.stdout.on("data", (d) => (out += d))
    child.stderr.on("data", (d) => (out += d))
    child.on("close", (code) => {
      if (code === 0 || allowFail) done({ code, out })
      else reject(new Error(`${cmd} ${cmdArgs.slice(0, 3).join(" ")} … exited with ${code}\n${out.slice(-3000)}`))
    })
  })
}

// --- the registry, served locally -----------------------------------------------------------------------
const files = Object.fromEntries(
  readdirSync(DIST)
    .filter((f) => f.endsWith(".json"))
    .map((f) => [f, JSON.parse(readFileSync(join(DIST, f), "utf8"))]),
)
const server = createServer((req, res) => {
  const name = decodeURIComponent((req.url ?? "").split("?")[0].replace(/^\/r\//, ""))
  const item = files[name]
  if (!item) return res.writeHead(404).end()
  res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(item))
})
await new Promise((r) => server.listen(0, "127.0.0.1", r))
const ORIGIN = `http://127.0.0.1:${server.address().port}`
const url = (name) => `${ORIGIN}/r/${name}.json`
for (const item of Object.values(files)) {
  if (Array.isArray(item.registryDependencies)) {
    item.registryDependencies = item.registryDependencies.map((d) => (d.startsWith("Romcharted/mangacn/") ? url(d.split("/").pop()) : d))
  }
}
const registry = JSON.parse(readFileSync(join(ROOT, "registry.json"), "utf8"))
const ALL = registry.items.map((i) => i.name)
const BLOCKS = registry.items.filter((i) => i.type === "registry:block").map((i) => i.name)
const pascal = (s) => s.replace(/(^|-)(\w)/g, (_, __, c) => c.toUpperCase())

// --- pages written into the test projects ---------------------------------------------------------------
const boundary = `
import * as React from "react"
export class Boundary extends React.Component<{ name: string; children: React.ReactNode }, { error?: Error }> {
  state: { error?: Error } = {}
  static getDerivedStateFromError(error: Error) { return { error } }
  render() { return this.state.error ? <pre data-crash={this.props.name}>{this.props.name}: {this.state.error.message}</pre> : this.props.children }
}
`
const buttonApp = (lib) => `
import { Button } from "@/components/ui/manga/button"
import { Boundary } from "./Boundary"

export default function App() {
  return (
    <main className="flex flex-wrap items-center gap-4 p-8">
      {(["default", "outline", "tone", "ghost", "link", "destructive", "shout"] as const).map((v) => (
        <Button key={v} variant={v}>{v}</Button>
      ))}
      <Button size="sm">Small</Button>
      <Button size="lg" variant="shout">Big</Button>
      <Button loading>Saving</Button>
      <Button disabled>Disabled</Button>
      <Boundary name="link">
        ${lib === "radix" ? `<Button asChild><a href="#x" id="as-link">As link</a></Button>` : `<Button render={<a href="#x" id="as-link" />} nativeButton={false}>As link</Button>`}
      </Boundary>
    </main>
  )
}
`
const patterns = (lib) => {
  const r = lib === "radix"
  const trigger = (Trigger, button, label) =>
    r ? `<${Trigger} asChild><Button ${button}>${label}</Button></${Trigger}>` : `<${Trigger} render={<Button ${button} />}>${label}</${Trigger}>`
  return `
import { Button } from "@/components/ui/manga/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/manga/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/manga/dropdown-menu"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/manga/tooltip"
import { Toggle } from "@/components/ui/manga/toggle"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/manga/alert-dialog"
import { Boundary } from "./Boundary"

export function Patterns() {
  return (
    <TooltipProvider>
      <div className="flex flex-wrap items-center gap-6 p-8">
        <Boundary name="button-link">${r ? `<Button asChild><a href="#x" id="as-link">As link</a></Button>` : `<Button render={<a href="#x" id="as-link" />} nativeButton={false}>As link</Button>`}</Boundary>
        <Boundary name="shout-link">${r ? `<Button asChild variant="shout"><a href="#x">Shout</a></Button>` : `<Button render={<a href="#x" />} nativeButton={false} variant="shout">Shout</Button>`}</Boundary>
        <Boundary name="dialog"><Dialog>${trigger("DialogTrigger", 'id="open-dialog"', "Open dialog")}<DialogContent><DialogTitle>Hello</DialogTitle><DialogDescription>It opens.</DialogDescription></DialogContent></Dialog></Boundary>
        <Boundary name="menu"><DropdownMenu>${trigger("DropdownMenuTrigger", 'id="open-menu" variant="outline"', "Menu")}<DropdownMenuContent><DropdownMenuItem>One</DropdownMenuItem><DropdownMenuItem>Two</DropdownMenuItem></DropdownMenuContent></DropdownMenu></Boundary>
        <Boundary name="tooltip"><Tooltip>${trigger("TooltipTrigger", 'variant="ghost"', "Tip")}<TooltipContent>Hi!</TooltipContent></Tooltip></Boundary>
        <Boundary name="toggle">${r ? `<Toggle asChild><a href="#t">Toggle link</a></Toggle>` : `<Toggle render={<a href="#t" />} nativeButton={false}>Toggle link</Toggle>`}</Boundary>
        <Boundary name="alert"><AlertDialog>${trigger("AlertDialogTrigger", 'id="open-alert" variant="destructive"', "Delete")}<AlertDialogContent><AlertDialogTitle>Sure?</AlertDialogTitle><AlertDialogDescription>Gone for good.</AlertDialogDescription><AlertDialogFooter><AlertDialogCancel>No</AlertDialogCancel>${r ? `<AlertDialogAction asChild><a href="#ok">Yes</a></AlertDialogAction>` : `<AlertDialogAction>Yes</AlertDialogAction>`}</AlertDialogFooter></AlertDialogContent></AlertDialog></Boundary>
      </div>
    </TooltipProvider>
  )
}
`
}
const fullApp = `
import * as React from "react"
${BLOCKS.map((b) => `import { ${pascal(b)} } from "@/components/manga/blocks/${b}"`).join("\n")}
import { Boundary } from "./Boundary"
import { Patterns } from "./Patterns"

const BLOCKS: Record<string, React.ComponentType> = { ${BLOCKS.map(pascal).join(", ")} }

export default function App() {
  if (new URLSearchParams(location.search).get("b") === "patterns") return <Patterns />
  return (
    <main>
      {Object.entries(BLOCKS).map(([name, Block]) => (
        <section key={name} data-block={name}><Boundary name={name}><Block /></Boundary></section>
      ))}
    </main>
  )
}
`

// --- checks in the browser ------------------------------------------------------------------------------
async function inBrowser(dir, check) {
  const { preview } = await import(join(dir, "node_modules/vite/dist/node/index.js"))
  const srv = await preview({ root: dir, configFile: join(dir, "vite.config.ts"), preview: { port: 4710, strictPort: false, host: "127.0.0.1" }, logLevel: "error" })
  const base = srv.resolvedUrls.local[0]
  const browser = await chromium.launch()
  const page = await browser.newPage()
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message))
  try {
    await check(page, base, errors)
  } finally {
    await browser.close()
    await srv.close()
  }
}

async function crashes(page) {
  return page.$$eval("[data-crash]", (els) => els.map((e) => e.textContent))
}

// --- one library ----------------------------------------------------------------------------------------
async function testLib(lib, root) {
  console.log(`\n${lib === "radix" ? "Radix" : "Base UI"}`)
  const name = `app-${lib}`
  const dir = join(root, name)
  await run(SHADCN, ["init", "-t", "vite", "-b", lib, "-p", "nova", "-n", name, "-y", "--no-monorepo", "--no-rtl"], root)
  ok("fresh Vite + shadcn project")

  // 1. Button only
  await run(SHADCN, ["add", url("button"), "-y"], dir)
  const manga = [
    ...readdirSync(join(dir, "src/components/ui/manga")).map((f) => `components/ui/manga/${f}`),
    ...(existsSync(join(dir, "src/components/manga")) ? readdirSync(join(dir, "src/components/manga")).map((f) => `components/manga/${f}`) : []),
    ...readdirSync(join(dir, "src/lib/manga")).map((f) => `lib/manga/${f}`),
  ].sort()
  const expected = ["components/ui/manga/button.tsx", "lib/manga/gestures.tsx"]
  if (JSON.stringify(manga) === JSON.stringify(expected)) ok("button only: just button.tsx and gestures.tsx")
  else fail(`button only: unexpected files ${manga.join(", ")}`)
  const css = readFileSync(join(dir, "src/index.css"), "utf8")
  if (css.includes("--mg-accent") && css.includes("@fontsource/patrick-hand-sc")) ok("button only: base theme and fonts in index.css")
  else fail("button only: base theme or fonts missing from index.css")

  writeFileSync(join(dir, "src/Boundary.tsx"), boundary)
  writeFileSync(join(dir, "src/App.tsx"), buttonApp(lib))
  try {
    await run("npx", ["tsc", "-b"], dir)
    await run("npx", ["vite", "build"], dir)
    ok("button only: typechecks and builds")
    await inBrowser(dir, async (page, base, errors) => {
      await page.goto(base)
      await page.waitForSelector('[data-manga="button"]')
      const count = await page.$$eval('[data-manga="button"]', (els) => els.length)
      const link = await page.$eval("#as-link", (a) => a.tagName).catch(() => null)
      const crashed = await crashes(page)
      if (count >= 12 && link === "A" && !crashed.length && !errors.length) ok(`button only: ${count} buttons render, one as a link`)
      else fail(`button only: render (buttons ${count}, link ${link}, crashes ${crashed.join("; ")}, errors ${errors.join("; ")})`)
    })
  } catch (e) {
    fail(`button only: ${e.message}`)
  }

  // 2. Every item
  await run(SHADCN, ["add", ...ALL.map(url), "-y", "-o"], dir)
  ok(`all ${ALL.length} items added`)
  if (lib === "base") {
    // shadcn's own Scroll Area for Base UI fails noUnusedLocals (README, Known issues): apply the documented fix
    const sa = join(dir, "src/components/ui/scroll-area.tsx")
    writeFileSync(sa, readFileSync(sa, "utf8").replace(/^import \* as React from "react"\n/m, ""))
  }
  writeFileSync(join(dir, "src/Patterns.tsx"), patterns(lib))
  writeFileSync(join(dir, "src/App.tsx"), fullApp)
  try {
    await run("npx", ["tsc", "-b"], dir)
    ok("all items: typecheck")
  } catch (e) {
    fail(`all items: typecheck\n${e.message.split("\n").filter((l) => l.includes("error TS")).slice(0, 20).join("\n")}`)
  }
  try {
    await run("npx", ["vite", "build"], dir)
    ok("all items: build")
    await inBrowser(dir, async (page, base, errors) => {
      await page.goto(base)
      await page.waitForSelector("[data-block]")
      await page.waitForTimeout(1500)
      const blocks = await page.$$eval("[data-block]", (els) => els.length)
      const crashed = await crashes(page)
      if (blocks === BLOCKS.length && !crashed.length && !errors.length) ok(`all items: the ${blocks} blocks render`)
      else fail(`all items: blocks (${blocks}/${BLOCKS.length}, crashes ${crashed.join("; ")}, errors ${errors.join("; ")})`)

      errors.length = 0
      await page.goto(`${base}?b=patterns`)
      await page.waitForSelector("#open-dialog")
      const opened = {}
      for (const [id, role] of [["open-dialog", "dialog"], ["open-menu", "menu"], ["open-alert", "alertdialog"]]) {
        await page.click(`#${id}`)
        opened[role] = await page.waitForSelector(`[role="${role}"]`, { timeout: 3000 }).then(() => true, () => false)
        await page.keyboard.press("Escape")
        await page.waitForTimeout(400)
      }
      const link = await page.$eval("#as-link", (a) => a.tagName).catch(() => null)
      const patternCrashes = await crashes(page)
      const shut = Object.entries(opened).filter(([, v]) => !v).map(([k]) => k)
      if (!patternCrashes.length && !errors.length && !shut.length && link === "A") ok(`all items: ${lib === "radix" ? "asChild" : "render"} patterns, dialog, menu and alert open`)
      else fail(`all items: patterns (crashes ${patternCrashes.join("; ")}, errors ${errors.join("; ")}, not opened ${shut.join(", ")}, link ${link})`)
    })
  } catch (e) {
    fail(`all items: ${e.message}`)
  }
}

const root = mkdtempSync(join(tmpdir(), "mangacn-install-"))
try {
  for (const lib of LIBS) {
    try {
      await testLib(lib, root)
    } catch (e) {
      fail(`${lib}: ${e.message}`)
    }
  }
} finally {
  server.close()
  if (KEEP) console.log(`\nProjects kept in ${root}`)
  else rmSync(root, { recursive: true, force: true })
}

console.log(failures.length ? `\n${failures.length} failure(s).` : "\nInstall test passed.")
process.exit(failures.length ? 1 : 0)
