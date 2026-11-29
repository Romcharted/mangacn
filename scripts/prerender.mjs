// SEO and GEO, run by `npm run build` after `vite build`.
//
// The showcase is a single-page app: without this, every address returns the same empty index.html, and
// search engines or AI crawlers that do not run JavaScript see nothing. For every page this writes
// site/dist/<route>.html: the built index.html with the page's own title, description, canonical address,
// share tags, JSON-LD, and the page's text in plain HTML inside #root (React replaces it when it starts).
// Also writes sitemap.xml, robots.txt and 404.html (served for unknown addresses, with a real 404 status).
//
// The host serves /docs/components/button from docs/components/button.html (docker/nginx.conf, .htaccess).
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs"
import { dirname } from "node:path"

const SITE = (process.env.SITE_URL || "https://mangacn.romain-sonnet.fr/").replace(/\/?$/, "/")
// where the site is served ("/", or "/mangacn/" in a folder): the links of the static pages start with it
const BASE = (process.env.BASE_PATH || "/").replace(/\/?$/, "/")
const REPO = "Romcharted/mangacn"
const GITHUB = `https://github.com/${REPO}`
const at = (p) => new URL(`../${p}`, import.meta.url)
const read = (p) => readFileSync(at(p), "utf8")
const DIST = "site/dist"
const template = read(`${DIST}/index.html`)
const registry = JSON.parse(read("registry.json"))
const details = Object.fromEntries(
  readdirSync(at("registry/items")).map((f) => [f.replace(/\.json$/, ""), JSON.parse(read(`registry/items/${f}`))]),
)
const today = new Date().toISOString().slice(0, 10)

// --- what the site's own sources say about each page ---------------------------------------------------
const pages = read("site/src/docs/pages.tsx")
const leadOf = (title) => pages.match(new RegExp(`<Title title="${title}" lead="([^"]+)"`))?.[1]
const GET_STARTED = [...read("site/src/docs/nav.ts").matchAll(/\{ slug: "([^"]*)", title: "([^"]+)", route: "([^"]+)" \}/g)].map(
  ([, slug, title, route]) => ({ slug, title, route }),
)
const CATALOG = [
  ...read("site/src/interfaces.tsx").matchAll(/slug: "([^"]+)",\s*title: "([^"]+)",\s*summary: "([^"]+)"(?:,\s*screens: \[([^\]]+)\])?/g),
].map(([, slug, title, summary, screens]) => ({ slug, title, summary, screens: screens ? [...screens.matchAll(/"([^"]+)"/g)].map((m) => m[1]) : null }))
const CATEGORY = {
  foundations: "Foundations",
  actions: "Actions & input",
  feedback: "Feedback",
  overlays: "Overlays",
  navigation: "Navigation",
  display: "Display",
  manga: "Manga pieces",
  webtoon: "Webtoon",
  blocks: "Full interfaces",
}
if (GET_STARTED.length < 5 || CATALOG.length < 5) throw new Error("prerender: could not read the docs or examples list")

const components = registry.items.filter((i) => i.type !== "registry:block")
const blocks = registry.items.filter((i) => i.type === "registry:block")
const screens = CATALOG.flatMap((c) => c.screens ?? [])
const install = (...names) => `npx shadcn@latest add ${names.map((n) => `${REPO}/${n}`).join(" ")}`

// --- HTML helpers ---------------------------------------------------------------------------------------
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
const link = (route, text) => `<a href="${BASE}${route}">${esc(text)}</a>`
const code = (s) => `<pre><code>${esc(s)}</code></pre>`
const short = (s, n = 158) => (s.length <= n ? s : `${s.slice(0, s.lastIndexOf(" ", n - 1))}…`)
const inline = (s) =>
  esc(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')

/** Just enough Markdown for the changelog: headings, lists, paragraphs. */
function markdown(md) {
  const out = []
  let list = false
  for (const raw of md.split("\n")) {
    const line = raw.trimEnd()
    if (/^\[[^\]]+\]: /.test(line)) continue
    const h = line.match(/^(#{1,4}) (.*)$/)
    const li = line.match(/^- (.*)$/)
    if (list && !li && !/^ {2}\S/.test(line)) (out.push("</ul>"), (list = false))
    if (h) out.push(`<h${h[1].length + 1}>${inline(h[2].replace(/\[([^\]]+)\]/g, "$1"))}</h${h[1].length + 1}>`)
    else if (li) (list || (out.push("<ul>"), (list = true)), out.push(`<li>${inline(li[1])}`))
    else if (/^ {2}\S/.test(line) && list) out.push(inline(line.trim()))
    else if (line) out.push(`<p>${inline(line)}</p>`)
  }
  if (list) out.push("</ul>")
  return out.join("\n")
}

const NAV = `<header><p><a href="${BASE}"><strong>mangacn</strong></a> — shadcn/ui, inked like a manga</p>
<nav aria-label="Main"><ul>
<li>${link("docs", "Docs")}</li><li>${link("docs/components", "Components")}</li><li>${link("examples", "Examples")}</li><li>${link("studio", "Studio")}</li><li><a href="${GITHUB}">GitHub</a></li>
</ul></nav></header>`
const FOOTER = `<footer><p>mangacn is open source under the MIT license: <a href="${GITHUB}">${GITHUB}</a>.
For AI tools: <a href="${BASE}llms.txt">llms.txt</a>. Registry: <a href="${BASE}r/registry.json">/r/registry.json</a>. ${link("legal", "Legal notice")}.</p></footer>`

const crumbs = (trail) => ({
  "@type": "BreadcrumbList",
  itemListElement: trail.map(([name, route], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE + route })),
})
const WEBSITE = { "@type": "WebSite", "@id": `${SITE}#website`, name: "mangacn", url: SITE, inLanguage: "en" }
const SOFTWARE = {
  "@type": "SoftwareSourceCode",
  "@id": `${SITE}#software`,
  name: "mangacn",
  description: "An open source shadcn/ui registry that redraws your components in ink and screentone, like a manga. Works with Radix and Base UI.",
  url: SITE,
  codeRepository: GITHUB,
  license: "https://opensource.org/licenses/MIT",
  programmingLanguage: ["TypeScript", "React", "CSS"],
  runtimePlatform: "shadcn/ui, Tailwind CSS v4",
  keywords: "shadcn, shadcn/ui, registry, manga, screentone, React, Tailwind CSS, Radix, Base UI, components, UI kit",
  author: { "@type": "Person", name: "Romcharted", url: "https://github.com/Romcharted" },
}

// --- one page -------------------------------------------------------------------------------------------
const written = []
function page({ route, title, description, body, jsonld = [], noindex = false, canonical = route, sitemap = !noindex, priority = 0.6 }) {
  const url = SITE + canonical
  const head = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    noindex ? `<meta name="robots" content="noindex, follow" />` : "",
    route === "404" ? "" : `<link rel="canonical" href="${url}" />`,
  ]
  let html = template
    .replace(/<title>[\s\S]*?<\/title>/, "")
    .replace(/<meta\s+name="description"[\s\S]*?\/>/, "")
    .replace(/<link rel="canonical"[^>]*>/, "")
    .replace(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(title)}" />`)
    .replace(/<meta\s+property="og:description"[\s\S]*?\/>/, `<meta property="og:description" content="${esc(description)}" />`)
    .replace(/<meta property="og:url"[^>]*>/, route === "404" ? "" : `<meta property="og:url" content="${url}" />`)
    .replace(/<meta name="twitter:title"[^>]*>/, `<meta name="twitter:title" content="${esc(title)}" />`)
    .replace(/<meta\s+name="twitter:description"[\s\S]*?\/>/, `<meta name="twitter:description" content="${esc(description)}" />`)
    .replace(/<meta charset="UTF-8" \/>/, (m) => `${m}\n    ${head.filter(Boolean).join("\n    ")}`)
  if (jsonld.length) {
    const graph = JSON.stringify({ "@context": "https://schema.org", "@graph": jsonld }).replace(/</g, "\\u003c")
    html = html.replace("</head>", `  <script type="application/ld+json">${graph}</script>\n  </head>`)
  }
  html = html.replace('<div id="root"></div>', `<div id="root"><div data-prerender>\n${NAV}\n<main>\n${body}\n</main>\n${FOOTER}\n</div></div>`)
  const file = route === "" ? "index.html" : `${route}.html`
  mkdirSync(dirname(at(`${DIST}/${file}`).pathname), { recursive: true })
  writeFileSync(at(`${DIST}/${file}`), html)
  written.push(file)
  if (sitemap) urls.push({ loc: url, priority })
}
const urls = []

// Home
const byCategory = Object.entries(CATEGORY)
  .map(([id, label]) => [label, components.filter((i) => (i.categories?.[0] ?? "") === id)])
  .filter(([, list]) => list.length)
page({
  route: "",
  title: "mangacn — shadcn/ui, inked like a manga",
  description:
    "An open source shadcn/ui registry that redraws your components in ink and screentone. Same components, same props, new lines. Radix or Base UI.",
  priority: 1,
  jsonld: [WEBSITE, SOFTWARE],
  body: `<h1>shadcn/ui, inked like a manga</h1>
<p>mangacn is an open source <a href="https://ui.shadcn.com/docs/registry">shadcn registry</a> of ${registry.items.length} items that redraws your shadcn/ui components in ink and screentone: black and white, sharp lines, tones instead of grey, speed lines, and one accent colour you choose. It does not fork shadcn: each restyled component wraps your own shadcn component with the same props, so it works with Radix and with Base UI, in Vite, Next.js or Laravel.</p>
<h2>Install</h2>
<p>In a project already set up with shadcn (<code>npx shadcn@latest init</code>), one command per item:</p>
${code(install("button"))}
<p>${link("docs/installation", "Installation guide")} · ${link("docs/grammar", "The eight gestures")} · ${link("docs/theming", "Theming and accent")}</p>
<h2>Components</h2>
${byCategory.map(([label, list]) => `<h3>${esc(label)}</h3>\n<ul>${list.map((i) => `<li>${link(`docs/components/${i.name}`, i.title)}: ${esc(details[i.name]?.meta?.tagline ?? short(i.description, 120))}</li>`).join("")}</ul>`).join("\n")}
<h2>Examples</h2>
<ul>${CATALOG.map((c) => `<li>${link(`examples/${c.slug}`, c.title)}: ${esc(c.summary)}</li>`).join("")}</ul>`,
})

// Get started
const DOC_EXTRA = {
  docs: `<p>Each restyled component is a thin file that imports your shadcn component, adds classes and data attributes, and re-exports it with the same props.</p>`,
  "docs/installation": `${code(install("button"))}
<p>Several items at once:</p>${code(install("dialog", "tabs", "speech-bubble"))}
<p>Restyled shadcn components go to <code>components/ui/manga/&lt;name&gt;.tsx</code> and wrap your own <code>components/ui/&lt;name&gt;</code>; manga pieces go to <code>components/manga/&lt;name&gt;.tsx</code>. If the CLI asks to overwrite a component you already have, answer No: the wrapper uses your version.</p>
<p>With a namespace in <code>components.json</code>: <code>"registries": { "@mangacn": "${SITE}r/{name}.json" }</code>, then <code>npx shadcn@latest add @mangacn/button</code>.</p>`,
  "docs/ai": `<p>Everything a coding agent needs: <a href="${BASE}llms.txt">llms.txt</a> lists every item with its install command, main props and an example. The registry is also readable by the shadcn MCP server through the <code>@mangacn</code> namespace (<code>${SITE}r/{name}.json</code>).</p>`,
  "docs/changelog": markdown(read("CHANGELOG.md").replace(/^# Changelog\s*/, "")),
}
for (const d of GET_STARTED) {
  const lead =
    leadOf(d.title) ??
    (d.route === "docs/grammar"
      ? "The eight gestures every mangacn component moves with: case, flat, hover, impact, pop, bubble, running line and mark, in steps at 12 frames per second."
      : "")
  page({
    route: d.route,
    title: d.route === "docs" ? "Introduction — mangacn docs" : `${d.title} — mangacn`,
    description: short(`${lead || d.title} mangacn: shadcn/ui, inked like a manga.`),
    priority: 0.8,
    jsonld: [WEBSITE, { "@type": "TechArticle", headline: d.title, description: lead, url: SITE + d.route, isPartOf: { "@id": `${SITE}#website` }, about: { "@id": `${SITE}#software` } }, crumbs([["mangacn", ""], ["Docs", "docs"], ...(d.route === "docs" ? [] : [[d.title, d.route]])])],
    body: `<h1>${esc(d.title)}</h1>\n<p>${esc(lead)}</p>\n${DOC_EXTRA[d.route] ?? ""}
<h2>Get started</h2><ul>${GET_STARTED.map((g) => `<li>${link(g.route, g.title)}</li>`).join("")}</ul>`,
  })
}

// All components
page({
  route: "docs/components",
  title: "All components — mangacn",
  description: short(`Every mangacn component: ${components.length} shadcn/ui components and manga pieces redrawn in ink and screentone, each installed with one shadcn command.`),
  priority: 0.9,
  jsonld: [
    WEBSITE,
    { "@type": "CollectionPage", name: "All components", url: `${SITE}docs/components`, isPartOf: { "@id": `${SITE}#website` } },
    crumbs([["mangacn", ""], ["Docs", "docs"], ["Components", "docs/components"]]),
  ],
  body: `<h1>All components</h1>
<p>${components.length} items, each installed with <code>${esc(install("<name>"))}</code>.</p>
${byCategory.map(([label, list]) => `<h2>${esc(label)}</h2>\n<ul>${list.map((i) => `<li>${link(`docs/components/${i.name}`, i.title)}: ${esc(short(i.description, 200))}</li>`).join("")}</ul>`).join("\n")}`,
})

// One component
for (const item of components) {
  const d = details[item.name] ?? {}
  const meta = d.meta ?? {}
  const label = CATEGORY[item.categories?.[0]] ?? "Components"
  // "Romcharted/mangacn/base" is a kit item; a bare "button" is the user's own shadcn component
  const deps = (item.registryDependencies ?? []).map((x) => ({ name: x.split("/").pop(), kit: x.startsWith(`${REPO}/`) }))
  const siblings = components.filter((i) => i.categories?.[0] === item.categories?.[0] && i.name !== item.name).slice(0, 12)
  const route = `docs/components/${item.name}`
  page({
    route,
    title: `${item.title} — mangacn`,
    description: short(`${item.title} for shadcn/ui, inked like a manga. ${meta.tagline ?? item.description}`),
    priority: 0.7,
    jsonld: [
      WEBSITE,
      {
        "@type": "TechArticle",
        headline: `${item.title}: a manga-styled shadcn/ui component`,
        description: item.description,
        url: SITE + route,
        dateModified: today,
        isPartOf: { "@id": `${SITE}#website` },
        about: { "@id": `${SITE}#software` },
      },
      crumbs([["mangacn", ""], ["Components", "docs/components"], [item.title, route]]),
    ],
    body: `<p>${link("docs/components", "Components")} › ${esc(label)}</p>
<h1>${esc(item.title)}</h1>
${meta.tagline ? `<p><strong>${esc(meta.tagline)}</strong></p>` : ""}
<p>${esc(item.description)}</p>
<h2>Install</h2>
${code(install(item.name))}
${d.docs ? `<p>${esc(d.docs)}</p>` : ""}
${meta.usage ? `<h2>Usage</h2>\n${code(meta.usage)}` : ""}
${meta.props?.length ? `<h2>Props</h2>\n<table><thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody>${meta.props.map((p) => `<tr><td><code>${esc(p.name)}</code></td><td><code>${esc(p.type)}</code></td><td>${p.default ? `<code>${esc(p.default)}</code>` : ""}</td><td>${esc(p.description)}</td></tr>`).join("")}</tbody></table>` : ""}
${deps.length ? `<h2>Installed with it</h2>\n<ul>${deps.map((d) => `<li>${d.kit ? link(`docs/components/${d.name}`, registry.items.find((i) => i.name === d.name)?.title ?? d.name) : `<code>${esc(d.name)}</code> from shadcn/ui (added if missing)`}</li>`).join("")}</ul>` : ""}
<p><a href="${GITHUB}/tree/main/${esc((item.files?.[0]?.path ?? "registry").replace(/\/[^/]+$/, ""))}">Source on GitHub</a> · <a href="${BASE}r/${item.name}.json">Registry JSON</a></p>
${siblings.length ? `<h2>More in ${esc(label)}</h2>\n<ul>${siblings.map((i) => `<li>${link(`docs/components/${i.name}`, i.title)}</li>`).join("")}</ul>` : ""}`,
  })
}

// Examples
page({
  route: "examples",
  title: "Examples — mangacn",
  description: "Finished interfaces made only with mangacn, shown for real, with the code to copy: dashboard, tasks, AI chat, landing pages, auth, manga reader, catalog and portfolio.",
  priority: 0.8,
  jsonld: [WEBSITE, { "@type": "CollectionPage", name: "Examples", url: `${SITE}examples` }, crumbs([["mangacn", ""], ["Examples", "examples"]])],
  body: `<h1>Examples</h1>
<p>Finished compositions made only with the kit, shown for real, with the code to copy.</p>
<ul>${CATALOG.map((c) => `<li>${link(`examples/${c.slug}`, c.title)}: ${esc(c.summary)}</li>`).join("")}</ul>`,
})
const exampleEntries = [
  ...CATALOG,
  ...screens.map((slug) => {
    const b = blocks.find((i) => i.name === slug)
    return { slug, title: b?.title ?? slug, summary: details[slug]?.meta?.tagline ?? b?.description ?? "", screens: null, screen: true }
  }),
]
for (const e of exampleEntries) {
  const names = e.screens ?? [e.slug]
  const b = blocks.find((i) => i.name === e.slug)
  const route = `examples/${e.slug}`
  page({
    route,
    title: `${e.title} — mangacn examples`,
    description: short(`${e.title}, built with mangacn (shadcn/ui inked like a manga). ${e.summary}`),
    priority: e.screen ? 0.5 : 0.7,
    jsonld: [WEBSITE, { "@type": "WebPage", name: e.title, description: e.summary, url: SITE + route, isPartOf: { "@id": `${SITE}#website` } }, crumbs([["mangacn", ""], ["Examples", "examples"], [e.title, route]])],
    body: `<p>${link("examples", "Examples")}</p>
<h1>${esc(e.title)}</h1>
<p>${esc(e.summary)}</p>
${b && b.description !== e.summary ? `<p>${esc(b.description)}</p>` : ""}
<h2>Install</h2>
${code(install(...names))}`,
  })
  page({ route: `view/${e.slug}`, title: `${e.title} — mangacn`, description: short(e.summary), noindex: true, canonical: route, body: `<h1>${esc(e.title)}</h1>\n<p>${esc(e.summary)}</p>\n<p>${link(route, "See it with its code")}</p>` })
}

// Studio, legal
page({
  route: "studio",
  title: "Studio — mangacn",
  description: "Compose a manga page with mangacn: panels, bubbles, screentones and sound effects, then copy the code.",
  priority: 0.5,
  jsonld: [WEBSITE, crumbs([["mangacn", ""], ["Studio", "studio"]])],
  body: `<h1>Studio</h1>\n<p>Compose a manga page with mangacn: panels, bubbles, screentones and sound effects, then copy the code.</p>`,
})
page({
  route: "legal",
  title: "Legal notice — mangacn",
  description: "Legal notice and privacy for the mangacn showcase: publisher, host, and cookieless visit counts.",
  priority: 0.2,
  body: `<h1>Legal notice</h1>\n<p>Publisher, host and privacy of this site. Visits are counted without cookies and not at all under Do Not Track.</p>`,
})

// 404: served for unknown addresses; the app shows its own Not found page
page({ route: "404", title: "Not found — mangacn", description: "This page does not exist.", noindex: true, body: `<h1>Page not found</h1>\n<p>${link("docs/components", "See all components")}</p>` })

// sitemap.xml and robots.txt
writeFileSync(
  at(`${DIST}/sitemap.xml`),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u.loc}</loc><lastmod>${today}</lastmod><priority>${u.priority.toFixed(1)}</priority></url>`).join("\n")}
</urlset>
`,
)
writeFileSync(
  at(`${DIST}/robots.txt`),
  `# Search engines and AI assistants are welcome: the docs, llms.txt and the registry JSON are meant to be read.
User-agent: *
Allow: /

Sitemap: ${SITE}sitemap.xml
`,
)

console.log(`prerender: ${written.length} pages, ${urls.length} in sitemap.xml (${SITE})`)
