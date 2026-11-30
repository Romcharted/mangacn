/*
 * Umami, cookieless and anonymous. Two build-time variables (see .env.example):
 *   VITE_UMAMI_SRC         the script address, e.g. https://stats.example.com/script.js
 *   VITE_UMAMI_WEBSITE_ID  the site id from the Umami dashboard
 * If either is empty, nothing loads. Nothing loads either when the browser sends Do Not Track or
 * Global Privacy Control, away from the public address (local builds, previews), in automated browsers
 * (prerender, tests), or in a browser switched off with ?umami=off. The script is added once the page is idle,
 * so it never delays the first paint.
 *
 * Not counting your own visits: open the live site once with ?umami=off in each browser you use (?umami=on
 * counts it again). It sets Umami's own `umami.disabled` flag in that browser's storage.
 */
import { onRouteChange } from "./router"

type Umami = { track: (event?: string | ((p: Record<string, unknown>) => Record<string, unknown>), data?: Record<string, unknown>) => void }
declare global {
  interface Window {
    umami?: Umami
  }
}

const SRC = (import.meta.env.VITE_UMAMI_SRC as string | undefined)?.trim()
const ID = (import.meta.env.VITE_UMAMI_WEBSITE_ID as string | undefined)?.trim()
// the host of SITE_URL (vite.config.ts): visits elsewhere are not counted
const HOST = (import.meta.env.VITE_SITE_HOST as string | undefined)?.trim()
// Umami's own switch: its script sends nothing while this key is set
const OFF = "umami.disabled"

/** ?umami=off stops counting this browser, ?umami=on counts it again. Returns the message to show, if any. */
function ownerSwitch() {
  const params = new URLSearchParams(location.search)
  const value = params.get("umami")
  if (value !== "off" && value !== "on") return
  try {
    if (value === "off") localStorage.setItem(OFF, "1")
    else localStorage.removeItem(OFF)
  } catch {
    return "Umami: this browser blocks storage, the setting could not be saved."
  }
  params.delete("umami")
  const query = params.toString()
  history.replaceState(history.state, "", location.pathname + (query ? `?${query}` : "") + location.hash)
  return value === "off" ? "Umami: your visits from this browser are no longer counted." : "Umami: your visits from this browser are counted again."
}

function switchedOff() {
  try {
    return localStorage.getItem(OFF) !== null
  } catch {
    return false
  }
}

function refused() {
  const n = navigator as Navigator & { globalPrivacyControl?: boolean; msDoNotTrack?: string }
  const dnt = n.doNotTrack ?? (window as unknown as { doNotTrack?: string }).doNotTrack ?? n.msDoNotTrack
  return dnt === "1" || dnt === "yes" || n.globalPrivacyControl === true
}

// The showcase changes page without reloading: page views are sent by hand, on load and on each change.
function pageview() {
  window.umami?.track((p) => ({ ...p, url: location.pathname + location.search, title: document.title }))
}

export function loadAnalytics() {
  const message = ownerSwitch()
  if (message) {
    const show = () => setTimeout(() => alert(message), 300)
    if (document.readyState === "complete") show()
    else addEventListener("load", show, { once: true })
  }
  if (!SRC || !ID || refused() || switchedOff() || navigator.webdriver) return
  if (HOST && location.hostname !== HOST) return
  const add = () => {
    const s = document.createElement("script")
    s.src = SRC
    s.defer = true
    s.dataset.websiteId = ID
    if (HOST) s.dataset.domains = HOST
    s.dataset.autoTrack = "false"
    s.dataset.doNotTrack = "true"
    s.onload = pageview
    document.head.append(s)
    // the page sets its title once it has rendered: wait a moment before counting it
    onRouteChange(() => setTimeout(pageview, 300))
  }
  const idle = () => ("requestIdleCallback" in window ? requestIdleCallback(add, { timeout: 4000 }) : setTimeout(add, 1500))
  if (document.readyState === "complete") idle()
  else addEventListener("load", idle, { once: true })
}

/** Events: copy-install {item}, open-item {item}, github {from}, accent {accent}. No-op without Umami. */
export function track(event: "copy-install" | "open-item" | "github" | "accent" | "copy-ai", data: Record<string, string>) {
  window.umami?.track(event, data)
}
