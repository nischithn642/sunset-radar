import type { ReactNode } from "react";
import { USE, type Lead } from "./data.ts";
import { Icon } from "./Icon.tsx";

/** Small pieces used on more than one page. */
export const Sure = ({ l }: { l: Lead }) => <span className={`tag ${l.use === "code" ? "weak" : ""}`}>{l.use !== "code" && <Icon name="check" />}{USE[l.use].tag}</span>;
export const More = ({ title, open, children }: { title: ReactNode; open?: boolean; children: ReactNode }) => <details open={open}><summary>{title}<Icon name="down" /></summary><div className="inside">{children}</div></details>;
/** Longer explanations live here, so a page can be read from its pictures and opened where needed. */
export const Fold = ({ title, children }: { title: string; children: ReactNode }) => <details className="fold"><summary><Icon name="down" />{title}</summary><div className="folded">{children}</div></details>;
