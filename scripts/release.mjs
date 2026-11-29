// Releases (see CONTRIBUTING.md, "Releasing").
//
//   node scripts/release.mjs prepare 0.2.0   CHANGELOG: [Unreleased] becomes [0.2.0] with today's date;
//                                            package.json and package-lock.json get the version.
//                                            Then commit, tag v0.2.0 and push: CI publishes the GitHub release.
//   node scripts/release.mjs notes 0.2.0     prints the CHANGELOG section of 0.2.0 (the release notes).
import { readFileSync, writeFileSync } from "node:fs"

const [command, raw] = process.argv.slice(2)
const version = (raw ?? "").replace(/^v/, "")
const REPO = "https://github.com/Romcharted/mangacn"
const file = (p) => new URL(`../${p}`, import.meta.url)
const read = (p) => readFileSync(file(p), "utf8")

if (!/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(version) || !["prepare", "notes"].includes(command)) {
  console.error("Usage: node scripts/release.mjs prepare|notes <x.y.z>")
  process.exit(1)
}

const changelog = read("CHANGELOG.md")
const heading = (v) => new RegExp(`^## \\[${v.replace(/\./g, "\\.")}\\].*$`, "m")

if (command === "notes") {
  const start = changelog.search(heading(version))
  if (start < 0) {
    console.error(`No section for ${version} in CHANGELOG.md`)
    process.exit(1)
  }
  const rest = changelog.slice(start).split("\n").slice(1)
  const end = rest.findIndex((l) => /^## \[/.test(l) || /^\[[^\]]+\]: /.test(l))
  process.stdout.write(`${rest.slice(0, end < 0 ? undefined : end).join("\n").trim()}\n`)
  process.exit(0)
}

// prepare
const pkg = JSON.parse(read("package.json"))
const newer = (a, b) => {
  const [x, y] = [a, b].map((v) => v.split("-")[0].split(".").map(Number))
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]
  return false
}
if (!newer(version, pkg.version)) {
  console.error(`${version} is not newer than the current version ${pkg.version}`)
  process.exit(1)
}
if (heading(version).test(changelog)) {
  console.error(`CHANGELOG.md already has a section for ${version}`)
  process.exit(1)
}
const unreleased = /^## \[Unreleased\][ \t]*$/m
if (!unreleased.test(changelog)) {
  console.error("CHANGELOG.md has no ## [Unreleased] section")
  process.exit(1)
}
const body = changelog.split(unreleased)[1].split(/^## \[|^\[[^\]]+\]: /m)[0].trim()
if (!body) {
  console.error("Nothing under ## [Unreleased]: write what changed first.")
  process.exit(1)
}

const date = new Date().toISOString().slice(0, 10)
const previous = changelog.match(/^## \[(\d+\.\d+\.\d+[^\]]*)\]/m)?.[1]
let next = changelog.replace(unreleased, `## [Unreleased]\n\n## [${version}] — ${date}`)
next = next.replace(/^\[Unreleased\]: .*$/m, `[Unreleased]: ${REPO}/compare/v${version}...HEAD`)
const link = previous ? `[${version}]: ${REPO}/compare/v${previous}...v${version}` : `[${version}]: ${REPO}/releases/tag/v${version}`
next = next.replace(/^\[Unreleased\]: .*$/m, (l) => `${l}\n${link}`)
writeFileSync(file("CHANGELOG.md"), next)

pkg.version = version
writeFileSync(file("package.json"), `${JSON.stringify(pkg, null, 2)}\n`)
const lock = JSON.parse(read("package-lock.json"))
lock.version = version
if (lock.packages?.[""]) lock.packages[""].version = version
writeFileSync(file("package-lock.json"), `${JSON.stringify(lock, null, 2)}\n`)

console.log(`Ready for v${version} (${date}). Check CHANGELOG.md, then:

  git commit -am "chore(release): v${version}"
  git tag v${version}
  git push origin main v${version}

The Release workflow checks the build and publishes the GitHub release with these notes.
Then press Deploy in Coolify to put the site online.`)
