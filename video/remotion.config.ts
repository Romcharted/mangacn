// Remotion bundles with webpack: the same aliases as vite.config.ts, so the scenes import the registry sources
// exactly as the site does, and React comes from the root node_modules (one copy for Remotion and the kit).
import path from "node:path"
import { Config } from "@remotion/cli/config"
import { enableTailwind } from "@remotion/tailwind-v4"
import webpack from "webpack"

const root = path.resolve(process.cwd(), "..")
const r = (p: string) => path.join(root, p)

Config.setVideoImageFormat("jpeg")
Config.setJpegQuality(92)
Config.setChromiumOpenGlRenderer("angle")
Config.overrideWebpackConfig((config) => {
  const withTw = enableTailwind(config)
  return {
    ...withTw,
    plugins: [
      ...(withTw.plugins ?? []),
      // site/src/docs/source.ts uses Vite's import.meta.glob: the demos' code tabs, not needed in the video
      new webpack.NormalModuleReplacementPlugin(/[\\/]docs[\\/]source(\.ts)?$|^\.\/source$/, (resource: { request: string; context?: string }) => {
        if (resource.request === "./source" && !resource.context?.includes(`${path.sep}docs`)) return
        resource.request = path.resolve(process.cwd(), "src/stubs/docs-source.ts")
      }),
      new webpack.DefinePlugin({
        "import.meta.env.BASE_URL": "window.__MG_BASE__",
        "import.meta.env.VITE_UMAMI_SRC": "undefined",
        "import.meta.env.VITE_UMAMI_WEBSITE_ID": "undefined",
      }),
    ],
    resolve: {
      ...withTw.resolve,
      alias: {
        ...(withTw.resolve?.alias as Record<string, string>),
        "@/lib/manga": r("registry/manga/lib"),
        "@/components/ui/manga": r("registry/manga/ui"),
        "@/components/manga": r("registry/manga/signature"),
        "@registry": r("registry"),
        "@": r("site/src"),
        react: r("node_modules/react"),
        "react-dom": r("node_modules/react-dom"),
      },
    },
  }
})
