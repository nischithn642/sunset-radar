import { renderToString } from "react-dom/server";
import Fix, { type FixProps } from "./Fix.tsx";
import Guide from "./Guide.tsx";
import Method from "./Method.tsx";
import Radar from "./Radar.tsx";
export const render = (page: string) => renderToString(page === "guide" ? <Guide /> : page === "method" ? <Method /> : <Radar />);
export const renderFix = (p: FixProps) => renderToString(<Fix {...p} />);
