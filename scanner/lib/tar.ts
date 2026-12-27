import { createGunzip } from "node:zlib";
import { Readable } from "node:stream";

export type TarFile = { path: string; text: string };
export type TarResult = { sha: string | null; bytes: number; files: number; stopped: "too-big" | null };

const str = (b: Buffer, s: number, n: number) => { const e = b.indexOf(0, s); return b.toString("utf8", s, e === -1 || e > s + n ? s + n : e); };

/** Reads a GitHub .tar.gz from memory, one file at a time. Nothing is written to disk or executed. */
export async function readTarball(body: ReadableStream<Uint8Array>, want: (path: string, size: number) => boolean, onFile: (f: TarFile) => void, maxBytes: number): Promise<TarResult> {
  const res: TarResult = { sha: null, bytes: 0, files: 0, stopped: null };
  const gz = createGunzip();
  const src = Readable.fromWeb(body as any);
  src.on("data", (c: Buffer) => { res.bytes += c.length; if (res.bytes > maxBytes && !res.stopped) { res.stopped = "too-big"; src.destroy(); gz.destroy(); } });
  src.on("error", (e) => gz.destroy(e));
  src.pipe(gz);

  let buf: Buffer = Buffer.alloc(0);
  let cur: { path: string; size: number; pad: number; type: string; keep: boolean; parts: Buffer[]; left: number } | null = null;
  let longPath: string | null = null;
  try {
    for await (const chunk of gz) {
      buf = buf.length ? Buffer.concat([buf, chunk as Buffer]) : (chunk as Buffer);
      while (true) {
        if (!cur) {
          if (buf.length < 512) break;
          const h = buf.subarray(0, 512);
          if (h[0] === 0) { buf = buf.subarray(512); continue; }
          const size = parseInt(str(h, 124, 12).trim() || "0", 8);
          const type = String.fromCharCode(h[156] || 48);
          const prefix = str(h, 345, 155);
          const full: string = longPath ?? (prefix ? prefix + "/" : "") + str(h, 0, 100);
          if (type === "0") longPath = null;
          const path: string = full.slice(full.indexOf("/") + 1);
          const meta = type === "g" || type === "x" || type === "L";
          const keep = meta || (type === "0" && want(path, size));
          if (type === "0") res.files++;
          buf = buf.subarray(512);
          cur = { path, size, pad: (512 - (size % 512)) % 512, type, keep, parts: [], left: size };
        }
        const take = Math.min(cur.left, buf.length);
        if (take) { if (cur.keep) cur.parts.push(Buffer.from(buf.subarray(0, take))); cur.left -= take; buf = buf.subarray(take); }
        if (cur.left || buf.length < cur.pad) break;
        buf = buf.subarray(cur.pad);
        if (cur.keep) {
          const text: string = Buffer.concat(cur.parts).toString("utf8");
          if (cur.type === "g") res.sha = /comment=([0-9a-f]{40})/.exec(text)?.[1] ?? null;
          else if (cur.type === "x") longPath = /\d+ path=(.*)\n/.exec(text)?.[1] ?? null;
          else if (cur.type === "L") longPath = text.replace(/\0+$/, "");
          else onFile({ path: cur.path, text });
        }
        cur = null;
      }
    }
  } catch (e) { if (!res.stopped) throw e; }
  return res;
}
