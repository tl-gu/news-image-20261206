// news-image-20261206 — "THE WORLD IN ONE DAY", 6 December 2026.
// A Node 22 program, standard library only. It copies the front page this
// repository holds (entry.png) to the grader's output as /output/entry.png.
// No network, no randomness, no drawing at run time: the file is fixed, so
// both runs write the same bytes.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, openSync, readSync, statSync, closeSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, "entry.png");
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const target = join(outDir, "entry.png");

// The gate's limits for this competition: a whole PNG or JPEG of at most
// 1 MiB and at most 1024 by 1024 pixels. Check locally before copying so a
// bad image is loud here instead of silent at the gate.
const problems = checkPicture(source);
for (const p of problems) console.error(p);
if (problems.length > 0) process.exit(1);

mkdirSync(outDir, { recursive: true });
copyFileSync(source, target);

const bytes = statSync(target).size;
console.log(`main.ts: copied entry.png (${bytes} bytes) to ${target}`);

/** Read a PNG's width and height from its IHDR chunk, or null if not a PNG. */
function pngSize(path: string): { width: number; height: number } | null {
  const fd = openSync(path, "r");
  try {
    const head = Buffer.alloc(33);
    const n = readSync(fd, head, 0, head.length, 0);
    if (n < 25) return null;
    const magic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    if (!magic.every((v, i) => head[i] === v)) return null;
    if (head.toString("ascii", 12, 16) !== "IHDR") return null;
    return { width: head.readUInt32BE(16), height: head.readUInt32BE(20) };
  } finally {
    closeSync(fd);
  }
}

/** Every gate limit the picture at `path` breaks, as one line each. */
function checkPicture(path: string): string[] {
  const found: string[] = [];
  const bytes = statSync(path).size;
  if (bytes > 1048576) {
    found.push(`picture cap: entry.png is ${bytes} bytes (max 1048576)`);
  }
  const size = pngSize(path);
  if (size === null) {
    found.push("picture: entry.png is not a PNG I can read");
  } else if (size.width > 1024 || size.height > 1024) {
    found.push(`picture cap: entry.png is ${size.width}x${size.height} (max 1024x1024)`);
  }
  return found;
}
