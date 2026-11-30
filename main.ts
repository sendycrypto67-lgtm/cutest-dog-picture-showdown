// Cutest Dog Picture Showdown — delivery program.
//
// What this program does, in plain terms: it takes the entry picture
// (entry.png, sitting next to this file), makes sure the picture really
// is a small, well-formed JPEG that fits inside the bounty gate, and then
// hands an exact copy of it to the harness through the output directory.
// Nothing is generated, downloaded, or altered here. The picture is
// delivered exactly as it is, byte for byte.
//
// Runtime: Node 22. Only the Node standard library is used, and the
// program never touches the network.
//
// How to run it:
//   MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
// If MAKEFUN_OUTPUT_DIR is not set, /output is used.

import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// ---------------------------------------------------------------------------
// Limits from the bounty gate.
// ---------------------------------------------------------------------------

// A picture larger than one mebibyte is not accepted.
const MAX_FILE_BYTES = 1_048_576;
// Neither side of the picture may be longer than 1024 pixels.
const MAX_SIDE_PIXELS = 1024;
// Where the copy goes when the caller does not say otherwise.
const FALLBACK_OUTPUT_DIR = "/output";
// The name the harness expects in the output directory.
const OUTPUT_FILE_NAME = "entry.png";

// ---------------------------------------------------------------------------
// Small helpers.
// ---------------------------------------------------------------------------

// Print a failure to stderr and stop with a non-zero exit code. Every
// failure path in this program goes through here so the harness sees a
// clear reason instead of a crash trace.
function abort(reason: string): never {
  console.error(`error: ${reason}`);
  process.exit(1);
}

// A short fingerprint of some bytes, used only for the log lines so a
// human can tell at a glance whether two files match.
function fingerprint(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex").slice(0, 16);
}

// ---------------------------------------------------------------------------
// Reading the JPEG's own dimensions.
//
// A JPEG file is a chain of segments. Each segment starts with 0xFF and a
// marker byte, followed by a two-byte big-endian length that covers the
// length field itself plus the segment payload. We walk that chain from
// the top of the file until we reach a start-of-frame segment (0xC0 for
// baseline JPEGs, 0xC2 for progressive ones). Inside that segment, after
// one byte of precision, sit two big-endian values: the height, then the
// width. That is where the true pixel size lives, so we trust it rather
// than any filename or sidecar metadata.
// ---------------------------------------------------------------------------
function measureJpeg(bytes: Buffer): { width: number; height: number } {
  // Skip the opening SOI marker (FF D8), which has no length field.
  let cursor = 2;

  while (cursor + 1 < bytes.length) {
    // Every segment must begin with the 0xFF prefix byte.
    if (bytes[cursor] !== 0xff) {
      abort("entry.png is not a well-formed JPEG: expected a marker prefix");
    }

    const marker = bytes[cursor + 1];

    // A start-of-scan segment (0xDA) means the compressed image data
    // follows, so if we have not seen a frame header by now the file
    // does not carry one we can read.
    if (marker === 0xda) {
      abort("entry.png has no start-of-frame segment before its image data");
    }

    // Standalone markers (SOI, RSTn, TEM) carry no length field. The
    // only standalone marker we can meet after the opening SOI is an
    // RSTn one; step past it and keep walking.
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      cursor += 2;
      continue;
    }

    // Every other segment stores its length in the next two bytes.
    if (cursor + 4 > bytes.length) {
      abort("entry.png ends in the middle of a JPEG segment header");
    }
    const segmentLength = bytes.readUInt16BE(cursor + 2);
    if (segmentLength < 2 || cursor + 2 + segmentLength > bytes.length) {
      abort("entry.png has a JPEG segment length that runs past the file");
    }

    // Found a frame header: read height first, then width.
    if (marker === 0xc0 || marker === 0xc2) {
      const payloadStart = cursor + 4;
      if (payloadStart + 5 > bytes.length) {
        abort("entry.png has a truncated start-of-frame segment");
      }
      const height = bytes.readUInt16BE(payloadStart + 1);
      const width = bytes.readUInt16BE(payloadStart + 3);
      return { width, height };
    }

    // Not the frame header yet; jump to the next segment.
    cursor += 2 + segmentLength;
  }

  abort("entry.png has no start-of-frame segment");
}

// ---------------------------------------------------------------------------
// The gate check.
//
// The picture must: begin with FF D8 FF and end with FF D9 (a real JPEG),
// stay under one mebibyte, and measure at most 1024 pixels on each side.
// This runs on the source before anything is written, and again on the
// delivered copy afterwards, so a bad picture can never slip through.
// ---------------------------------------------------------------------------
function passGate(bytes: Buffer, label: string): { width: number; height: number } {
  if (bytes.length < 4) {
    abort(`${label} is too short to be a JPEG (${bytes.length} bytes)`);
  }
  if (!(bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)) {
    abort(`${label} does not start with the JPEG magic bytes ff d8 ff`);
  }
  if (!(bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9)) {
    abort(`${label} does not end with the JPEG end marker ff d9`);
  }
  if (bytes.length >= MAX_FILE_BYTES) {
    abort(
      `${label} is ${bytes.length} bytes, over the 1 MiB limit ` +
        `(${MAX_FILE_BYTES} bytes)`,
    );
  }

  const { width, height } = measureJpeg(bytes);
  if (width <= 0 || height <= 0) {
    abort(`${label} reports impossible dimensions ${width}x${height}`);
  }
  if (width > MAX_SIDE_PIXELS || height > MAX_SIDE_PIXELS) {
    abort(
      `${label} is ${width}x${height}, over the 1024x1024 limit`,
    );
  }
  return { width, height };
}

// ---------------------------------------------------------------------------
// The output directory.
// ---------------------------------------------------------------------------
function pickOutputDir(): string {
  const raw = process.env.MAKEFUN_OUTPUT_DIR ?? FALLBACK_OUTPUT_DIR;
  const trimmed = raw.trim();
  if (trimmed === "") {
    abort("MAKEFUN_OUTPUT_DIR is set but empty; give an absolute path");
  }
  if (!isAbsolute(trimmed)) {
    abort(`MAKEFUN_OUTPUT_DIR must be an absolute path, got ${JSON.stringify(trimmed)}`);
  }
  return resolve(trimmed);
}

// ---------------------------------------------------------------------------
// Main flow.
// ---------------------------------------------------------------------------
function run(): void {
  // The picture lives beside this script, wherever the repo was checked out.
  const scriptDir = dirname(fileURLToPath(import.meta.url));
  const sourcePath = join(scriptDir, OUTPUT_FILE_NAME);

  if (!existsSync(sourcePath)) {
    abort(`could not find ${sourcePath}`);
  }

  // Remember how the source looks right now, so we can prove afterwards
  // that nothing changed it while we were working.
  const sourceBefore = statSync(sourcePath);
  const picture = readFileSync(sourcePath);

  // Gate first: nothing is written unless the source passes.
  const { width, height } = passGate(picture, "entry.png");
  console.log(
    `gate: entry.png is ${width}x${height}, ${picture.length} bytes, ` +
      `inside the gate (JPEG, under 1 MiB, at most 1024x1024)`,
  );

  const outputDir = pickOutputDir();
  mkdirSync(outputDir, { recursive: true });

  // Prove the directory is actually writable before we start staging.
  try {
    const probe = join(outputDir, `.write-probe-${process.pid}`);
    writeFileSync(probe, "");
    // Remove the probe straight away; it was only a writability check.
    unlinkSync(probe);
  } catch {
    abort(`output directory is not writable: ${outputDir}`);
  }

  const destination = join(outputDir, OUTPUT_FILE_NAME);

  // Stage the bytes in a temporary file inside the target directory, then
  // rename it into place. The rename is atomic on the same filesystem,
  // so the harness never sees a half-written entry.png, and the rename
  // consumes the temp file, so there is nothing left to clean up.
  const stagingPath = join(
    outputDir,
    `.${OUTPUT_FILE_NAME}.tmp-${process.pid}-${Date.now()}`,
  );
  writeFileSync(stagingPath, picture);
  renameSync(stagingPath, destination);

  // Verify the delivered copy: same size, identical bytes, and it passes
  // the gate again when re-read from disk and re-measured from its own
  // JPEG frame header.
  const delivered = readFileSync(destination);
  if (delivered.length !== picture.length) {
    abort(
      `delivered copy is ${delivered.length} bytes, expected ${picture.length}`,
    );
  }
  if (!delivered.equals(picture)) {
    abort("delivered copy differs from the source bytes");
  }
  const rechecked = passGate(delivered, "delivered entry.png");
  if (rechecked.width !== width || rechecked.height !== height) {
    abort(
      `delivered copy measures ${rechecked.width}x${rechecked.height}, ` +
        `expected ${width}x${height}`,
    );
  }

  // Finally, make sure the source itself was not swapped or edited
  // mid-run; a changed source would make the whole delivery untrustworthy.
  const sourceAfter = statSync(sourcePath);
  if (
    sourceAfter.size !== sourceBefore.size ||
    sourceAfter.mtimeMs !== sourceBefore.mtimeMs
  ) {
    abort("entry.png changed during the run; refusing to report success");
  }

  console.log(
    `wrote ${destination} (${delivered.length} bytes, sha256 ${fingerprint(delivered)}), ` +
      `byte-identical to the source entry.png`,
  );
}

run();
