// The site's demos load their art from import.meta.env.BASE_URL + "art/…" (Vite). remotion.config.ts replaces that
// expression with window.__MG_BASE__, set here to Remotion's public folder before any demo module runs.
import { staticFile } from "remotion"

declare global {
  interface Window {
    __MG_BASE__: string
  }
}

window.__MG_BASE__ = staticFile("/")
