// Packs skills/leave-lemon-squeezy as one Markdown file and as a zip. The folder is the only source.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { crc32, deflateRawSync } from "node:zlib";
import { FIXES } from "../web/src/fixes.ts";
export const DIR = "skills/leave-lemon-squeezy";
export const reference = (slug: string) => readFileSync(`${DIR}/references/${slug}.md`, "utf8").replace(/\r\n/g, "\n");
export const files = (dir = DIR): string[] => readdirSync(dir).sort().flatMap((n) => (statSync(`${dir}/${n}`).isDirectory() ? files(`${dir}/${n}`) : [`${dir}/${n}`]));

// Links between the files point to headings when everything is in one file.
const inline = (md: string) => md.replace(/\[([^\]]+)\]\((?:references\/)?([a-z-]+)\.md\)/g, (all, _text, slug) => { const f = FIXES.find((x) => x.slug === slug); return f ? `“${f.title}” below` : all; });

/** One file for tools that cannot install skills. Scripts are included as code, so nothing is missing. */
export function bundle(): string {
  const body = readFileSync(`${DIR}/SKILL.md`, "utf8").replace(/\r\n/g, "\n").replace(/^---\n[\s\S]*?\n---\n+/, "");
  const code = files().filter((f) => /\/(scripts|templates)\//.test(f)).map((f) => `## File: ${f.slice(DIR.length + 1)}\n\n\`\`\`js\n${readFileSync(f, "utf8").replace(/\r\n/g, "\n").trimEnd()}\n\`\`\`\n`);
  return inline([body.trimEnd(), "\n---\n\nEverything below is the content of the files named above, so this one file is enough.\n", ...FIXES.map((f) => reference(f.slug).trimEnd() + "\n"), "# Files\n", ...code].join("\n"));
}

/** A plain zip: local headers, then the central directory. */
export function zipSkill(): Buffer {
  const parts: Buffer[] = [], central: Buffer[] = []; let at = 0;
  for (const f of files()) {
    const name = Buffer.from(f.slice("skills/".length)), raw = Buffer.from(readFileSync(f, "utf8").replace(/\r\n/g, "\n")), data = deflateRawSync(raw), h = Buffer.alloc(30), c = Buffer.alloc(46), date = ((2026 - 1980) << 9) | (12 << 5) | 27;
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(8, 8); h.writeUInt16LE(date, 12); h.writeUInt32LE(crc32(raw), 14); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(name.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); h.copy(c, 6, 4, 30); c.writeUInt32LE(at, 42);
    parts.push(h, name, data); central.push(c, name); at += 30 + name.length + data.length;
  }
  const dir = Buffer.concat(central), end = Buffer.alloc(22), n = central.length / 2;
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(n, 8); end.writeUInt16LE(n, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, dir, end]);
}
