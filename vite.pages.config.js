import base44 from "@base44/vite-plugin";
import { cloudflare } from "@cloudflare/vite-plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const basePath = process.env.PAGES_BASE_PATH || "/Parcel-Custody/";
const baseSegments = basePath.split("/").filter(Boolean);
const base = baseSegments.length ? `/${baseSegments.join("/")}/` : "/";

export default defineConfig({
  base,
  plugins: [
    base44({
      hmrNotifier: false,
      navigationNotifier: false,
      analyticsTracker: true,
      visualEditAgent: false,
    }),
    cloudflare({ viteEnvironment: { name: "ssr" }, inspectorPort: false }),
    tanstackStart({
      srcDirectory: "src",
      router: { basepath: base === "/" ? "/" : base.slice(0, -1) },
      spa: { enabled: true, maskPath: "/" },
      prerender: { enabled: true, failOnError: true },
    }),
    react(),
  ],
});
