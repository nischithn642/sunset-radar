import "@fontsource-variable/schibsted-grotesk";
import "@fontsource/spline-sans-mono/latin-400.css";
import "./styles.css";
import { createRoot, hydrateRoot } from "react-dom/client";
import type { ComponentType } from "react";

const load: Record<string, () => Promise<{ default: ComponentType }>> = {
  radar: () => import("./Radar.tsx"),
  guide: () => import("./Guide.tsx"),
  method: () => import("./Method.tsx"),
};
const root = document.getElementById("root")!;
const { default: Page } = await load[root.dataset.page!]();
if (root.firstElementChild) hydrateRoot(root, <Page />); else createRoot(root).render(<Page />);
