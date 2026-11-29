// Stands in for site/src/docs/source.ts in the video bundle: that module reads the sources with Vite's
// import.meta.glob, which webpack does not have. The demos only need it for their "code" tabs, never shown here.
export const demoSource = (_name: string) => Promise.resolve("")
export const fileSource = (_path: string) => Promise.resolve("")
export function snippet(src: string, _name: string) {
  return src
}
