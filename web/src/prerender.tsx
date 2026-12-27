import { renderToString } from "react-dom/server";
import Guide from "./Guide.tsx";
import Method from "./Method.tsx";
import Radar from "./Radar.tsx";
export const render = (page: string) => renderToString(page === "guide" ? <Guide /> : page === "method" ? <Method /> : <Radar />);
