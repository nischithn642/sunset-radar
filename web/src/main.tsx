import "@fontsource-variable/schibsted-grotesk";
import "@fontsource/spline-sans-mono/latin-400.css";
import "./styles.css";
import { createRoot, hydrateRoot } from "react-dom/client";
import type { ComponentType } from "react";

const root = document.getElementById("root")!;
if (root.dataset.page === "fix") {
  // The article is already in the page, so it is read from there instead of being sent twice.
  const { default: Fix } = await import("./Fix.tsx");
  const toc = [...root.querySelectorAll<HTMLAnchorElement>(".toc a")].map((a) => [a.hash.slice(1), a.textContent!] as [string, string]);
  hydrateRoot(root, <Fix slug={root.dataset.slug!} html={root.querySelector("#article")!.innerHTML} toc={toc} />);
} else {
  const load: Record<string, () => Promise<{ default: ComponentType }>> = {
    radar: () => import("./Radar.tsx"),
    guide: () => import("./Guide.tsx"),
    method: () => import("./Method.tsx"),
  };
  const { default: Page } = await load[root.dataset.page!]();
  if (root.firstElementChild) hydrateRoot(root, <Page />); else createRoot(root).render(<Page />);
}
