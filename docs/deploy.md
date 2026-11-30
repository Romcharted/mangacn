# Deploying the showcase

The showcase is a static site: a single-page app with one prerendered HTML page per address
(`docs/components/button.html`…, written by `scripts/prerender.mjs` with its own title, description, JSON-LD and
text for search engines and AI crawlers), `sitemap.xml`, `robots.txt`, `llms.txt` and the registry files
`r/*.json` that the shadcn CLI and its MCP server read. Everything is in `site/dist` after a build.

It is live at <https://mangacn.romain-sonnet.fr/>, deployed with Coolify. Statistics go to Umami on
`stats.romain-sonnet.fr` (site « mangacn »; the id is in `.env.production`).

Only visits on the `SITE_URL` host are counted: local builds, previews and automated browsers (prerender, tests)
send nothing. To leave out your own visits, open the live site once with `?umami=off` in each browser you use;
`?umami=on` counts that browser again.

## Coolify (the live site)

Coolify builds the [Dockerfile](../Dockerfile) from the GitHub repository (branch `main`): Node runs
`npm run build`, then nginx serves `site/dist` with [docker/nginx.conf](../docker/nginx.conf), the same rules
as the `.htaccess` below (`/docs/components/button` serves `docs/components/button.html`, an unknown address
answers 404 with `404.html`, open CORS on `.json` and `.txt`, hashed assets cached for good). `SITE_URL` and `BASE_PATH` are build arguments, set by default for the live address.

Automatic deployment on push is off: **to publish, press Deploy** on the application in Coolify. It rebuilds
from the latest `main`.

To try the container locally:

```bash
docker build -t mangacn . && docker run --rm -p 8080:80 mangacn
```

## Hostinger (static upload, the alternative)

### Build

```bash
npm ci
SITE_URL=https://your-domain.example/ BASE_PATH=/ npm run build
npm run check
```

| Variable | What it does | Default |
| --- | --- | --- |
| `SITE_URL` | Public address, written into the share tags (canonical, `og:url`, `og:image`). | `https://mangacn.romain-sonnet.fr/` |
| `BASE_PATH` | Where the site is served: `/` at the root of a domain, `/mangacn/` in a folder. | `/` (the site uses real paths such as `/docs/components/button`, so the base is absolute) |
| `VITE_UMAMI_SRC` | Umami script address. | `https://stats.romain-sonnet.fr/script.js` (`.env.production`) |
| `VITE_UMAMI_WEBSITE_ID` | Umami site id. Empty: no statistics script at all. | the « mangacn » site (`.env.production`) |

Put local values in `.env.production.local` (ignored by git), or pass them on the command line.

### Upload

Copy the **contents** of `site/dist` (hidden `.htaccess` included) into `public_html/` — or into
`public_html/mangacn/` with `BASE_PATH=/mangacn/`. The `.htaccess` serves `.json` as JSON with an open CORS
header, caches hashed assets for good and keeps the HTML fresh. It serves `/docs/components/button` from
`docs/components/button.html`, so the site keeps real paths on a static host; unknown addresses answer 404
with `404.html`.

Old links in `#` (`/#button`, `/#grammar`, `/#examples/dashboard`) open the home page, which replaces them
with their new address.

### After upload

These should answer 200:

- `SITE_URL`
- `SITE_URL` + `llms.txt`
- `SITE_URL` + `r/registry.json` and `r/button.json`
- `SITE_URL` + `og.png`

Then point the MCP namespace at the new address in `components.json`:

```json
{ "registries": { "@mangacn": "https://your-domain.example/r/{name}.json" } }
```

and update `homepage` in `registry.json`, the URLs in `README.md` and `docs/directory-entry.json`.
