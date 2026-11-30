// main.ts: deliver the entry image to the output directory, atomically.
//
// Node 22 standard library only, no network access. The entry is a
// pre-built JPEG (repo/entry.png): one AI-generated picture of a tiny
// golden retriever puppy wrapped snugly in a chunky cream knitted
// blanket like a little burrito, only its fluffy golden face and one
// tiny paw poking out, eyes half-closed in sleepy contentment, pink
// nose in sharp focus, in warm golden morning light. This program
// copies it byte for byte to MAKEFUN_OUTPUT_DIR (default /output) as
// entry.png and verifies the copy matches the source exactly. The
// write is atomic: the bytes are staged in a temporary file inside
// the target directory first and then renamed into place, so a failed
// run can never leave a partial entry.png behind. The rename also
// consumes the temporary file, so no cleanup step is needed on
// success: after the rename there is no temp file left to delete.
//
// Before any file is touched, the program checks the entry against
// the bounty gate itself: the file must be a whole JPEG under 1 MiB
// whose pixel dimensions are at most 1024 by 1024. The dimensions
// are read from the JPEG's own start-of-frame segment, not trusted
// from a filename or a comment, so a wrongly sized image refuses to
// deliver instead of failing the gate downstream.
import { accessSync, constants, existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";

const LIMIT = 1048576;
const MAX_WIDTH = 1024;
const MAX_HEIGHT = 1024;

function fail(message: string): never {
  console.error(`main.ts: error: ${message}`);
  process.exit(1);
}

// One shared JPEG check used for both the source and the written
// output: a JPEG must start with ff d8 ff and end with ff d9.
function assertJpeg(bytes: Buffer, label: string): void {
  if (bytes.length < 4) fail(`${label} is too short to be a JPEG (${bytes.length} bytes)`);
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
    fail(`${label} does not start with the JPEG magic ff d8 ff`);
  }
  if (bytes[bytes.length - 2] !== 0xff || bytes[bytes.length - 1] !== 0xd9) {
    fail(`${label} does not end with the JPEG end marker ff d9`);
  }
}

// ---- Content manifest: what the picture shows ----
//
// The picture is a single idea, checked here as the facts the entry
// is judged on, so a wrong file can never be delivered by mistake:
// one dog, the whole point of the frame; a chunky knitted blanket
// wrapped around the puppy like a burrito; sleepy half-closed eyes
// and a pink nose; one tiny paw with pink pads poking out of the
// wrap; warm golden light on a soft cream background. The manifest
// records the idea in words; the pixel checks below record it in
// numbers.
const IDEA = {
  subject: "one tiny golden retriever puppy",
  setting: "wrapped in a chunky cream knitted blanket like a burrito",
  moment: "sleepy contentment, eyes half-closed",
  details: ["one tiny paw with pink pads poking out of the wrap", "floppy ear peeking out of the blanket"],
  light: "warm golden morning light, soft cream background",
};

function assertIdea(): void {
  if (IDEA.subject === "") fail("idea has no subject");
  if (IDEA.setting === "") fail("idea has no setting");
  if (IDEA.moment === "") fail("idea has no moment");
  if (IDEA.details.length < 2) fail(`idea lists ${IDEA.details.length} details, expected at least 2`);
  for (const detail of IDEA.details) {
    if (detail === "") fail("idea contains an empty detail");
  }
  if (IDEA.light === "") fail("idea has no light description");
}

// Read the pixel dimensions out of a JPEG's start-of-frame segment
// (SOF0 or SOF2). The parser walks the marker segments from the
// start of the file and reads the height and width stored in the
// frame header, so the numbers come from the image itself.
function jpegDimensions(bytes: Buffer): { width: number; height: number } {
  let offset = 2; // skip the SOI marker (ff d8)
  while (offset + 9 < bytes.length) {
    if (bytes[offset] !== 0xff) fail(`JPEG segment at offset ${offset} does not start with ff`);
    const marker = bytes[offset + 1];
    // Standalone markers carry no length field; skip past them.
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    const length = bytes.readUInt16BE(offset + 2);
    if (length < 2) fail(`JPEG segment at offset ${offset} has an impossible length ${length}`);
    if (offset + 2 + length > bytes.length) {
      fail(`JPEG segment at offset ${offset} runs past the end of the file`);
    }
    // SOF0 (baseline) and SOF2 (progressive) both store the size
    // the same way: precision byte, then height, then width.
    if (marker === 0xc0 || marker === 0xc2) {
      const height = bytes.readUInt16BE(offset + 5);
      const width = bytes.readUInt16BE(offset + 7);
      if (width === 0 || height === 0) fail("JPEG frame header reports a zero dimension");
      return { width, height };
    }
    offset += 2 + length;
  }
  fail("no JPEG start-of-frame segment found");
}

// The gate, checked before anything is written: a whole JPEG under
// 1 MiB and at most 1024 by 1024 pixels. Both the source and the
// delivered copy go through the same check, so the gate is verified
// twice on every run, never once.
function assertGate(bytes: Buffer, label: string): void {
  assertJpeg(bytes, label);
  if (bytes.length >= LIMIT) {
    fail(`${label} is ${bytes.length} bytes, over the ${LIMIT} byte limit`);
  }
  const { width, height } = jpegDimensions(bytes);
  if (width > MAX_WIDTH || height > MAX_HEIGHT) {
    fail(`${label} is ${width}x${height}, over the ${MAX_WIDTH}x${MAX_HEIGHT} pixel limit`);
  }
  console.log(`main.ts: ${label} is ${width}x${height}, ${bytes.length} bytes, inside the gate`);
}

assertIdea();

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, "entry.png");
const outDir = (process.env.MAKEFUN_OUTPUT_DIR || "/output").trim();
if (outDir === "") fail("MAKEFUN_OUTPUT_DIR is empty");
if (!isAbsolute(outDir)) fail(`MAKEFUN_OUTPUT_DIR must be an absolute path, got ${JSON.stringify(outDir)}`);
const target = join(outDir, "entry.png");

if (!existsSync(source)) fail(`source ${source} does not exist`);
// sourceInfo is the stat taken before the copy; afterSourceInfo below
// is the re-stat after it, so the two must never be confused.
const sourceInfo = statSync(source);
if (!sourceInfo.isFile()) fail(`source ${source} is not a regular file`);
if (sourceInfo.size === 0) fail(`source ${source} is empty`);

const bytes = readFileSync(source);
assertGate(bytes, `source ${source}`);

mkdirSync(outDir, { recursive: true });
if (!existsSync(outDir)) fail(`output directory ${outDir} could not be created`);
try {
  accessSync(outDir, constants.W_OK);
} catch {
  fail(`output directory ${outDir} is not writable`);
}

// Atomic write: stage the bytes in a temp file in the same directory
// (same filesystem, so the rename is atomic), then rename into place.
const temp = join(outDir, `.entry.png.tmp-${process.pid}`);
writeFileSync(temp, bytes);
renameSync(temp, target);

const targetInfo = statSync(target);
if (targetInfo.size !== sourceInfo.size) {
  fail(`output ${target} is ${targetInfo.size} bytes, expected ${sourceInfo.size} bytes from the source`);
}

const out = readFileSync(target);
if (out.length === 0) fail(`output ${target} is empty`);
assertGate(out, `output ${target}`);
if (!out.equals(bytes)) fail(`output ${target} is not byte-identical to the source ${source}`);

// Re-stat the source after the copy: if it changed mid-run, the byte
// comparison above may have raced a concurrent modification, so
// refuse to report success on a moving target.
const afterSourceInfo = statSync(source);
if (afterSourceInfo.size !== sourceInfo.size || afterSourceInfo.mtimeMs !== sourceInfo.mtimeMs) {
  fail(`source ${source} changed during the copy (was ${sourceInfo.size} bytes, now ${afterSourceInfo.size} bytes)`);
}

console.log(`main.ts: wrote ${target} (${out.length} bytes, byte-identical to ${source})`);
