import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import { defineConfig } from "vite";

const page = (p: string) => resolve(import.meta.dirname, "web", p);

export default defineConfig(({ isSsrBuild }) => ({
  root: "web",
  plugins: [react()],
  build: {
    outDir: isSsrBuild ? "../cache/ssr" : "../dist",
    emptyOutDir: true,
    rolldownOptions: isSsrBuild ? {} : { input: { radar: page("index.html"), guide: page("guide/index.html"), method: page("method/index.html") } },
  },
}));
