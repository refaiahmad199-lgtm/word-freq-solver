// Top-10 word frequency, built for least CPU on 0.8-4 MB inputs.
//
// One pass over the raw bytes: words are hashed while scanning and
// counted in a custom open-addressing table keyed by (hash, length,
// bytes in the original buffer), so no string is allocated per token
// and there is no giant split().  Only distinct words are ever decoded,
// and only the handful that can reach the top 10.
import * as fs from "node:fs";
import * as path from "node:path";

function top10(buf: Buffer): string {
  const len = buf.length;
  // Size the table from the input; it still grows if vocabulary is wide.
  let cap = 1 << 14;
  while (cap < len / 12 && cap < (1 << 21)) cap <<= 1;
  let mask = cap - 1;
  let table = new Int32Array(cap); // slot -> entry index + 1, 0 = empty
  // Entries in typed arrays: measurably faster than JS number arrays
  // in the hot loop, and no per-token allocation at all.
  let starts = new Int32Array(cap);
  let lens = new Int32Array(cap);
  let counts = new Int32Array(cap);
  let hashes = new Int32Array(cap);
  let distinct = 0;

  const grow = (): void => {
    cap <<= 1;
    mask = cap - 1;
    table = new Int32Array(cap);
    const ns = new Int32Array(cap); ns.set(starts); starts = ns;
    const nl = new Int32Array(cap); nl.set(lens); lens = nl;
    const nc = new Int32Array(cap); nc.set(counts); counts = nc;
    const nh = new Int32Array(cap); nh.set(hashes); hashes = nh;
    for (let e = 0; e < distinct; e++) {
      let slot = (hashes[e] ^ (hashes[e] >>> 13)) & mask;
      while (table[slot] !== 0) slot = (slot + 1) & mask;
      table[slot] = e + 1;
    }
  };

  let i = 0;
  while (i < len) {
    // Skip whitespace (space, \n, \r, \t, ...).
    while (i < len && buf[i] <= 32) i++;
    if (i >= len) break;
    const start = i;
    let h = 5381; // djb2, hashed while scanning the word's bytes
    while (i < len && buf[i] > 32) {
      h = ((h << 5) + h + buf[i]) | 0;
      i++;
    }
    const wlen = i - start;

    let slot = (h ^ (h >>> 13)) & mask;
    for (;;) {
      const entry = table[slot];
      if (entry === 0) {
        if ((distinct + 1) * 10 > cap * 7) {
          grow();
          slot = (h ^ (h >>> 13)) & mask;
          while (table[slot] !== 0) slot = (slot + 1) & mask;
        }
        table[slot] = distinct + 1;
        starts[distinct] = start;
        lens[distinct] = wlen;
        counts[distinct] = 1;
        hashes[distinct] = h;
        distinct++;
        break;
      }
      const e = entry - 1;
      if (hashes[e] === h && lens[e] === wlen) {
        const s = starts[e];
        let same = true;
        for (let j = 0; j < wlen; j++) {
          if (buf[s + j] !== buf[start + j]) { same = false; break; }
        }
        if (same) { counts[e]++; break; }
      }
      slot = (slot + 1) & mask;
    }
  }

  if (distinct === 0) return "";
  const word = (e: number): string =>
    buf.toString("ascii", starts[e], starts[e] + lens[e]);
  // Lexicographic compare of two entries straight from the buffer,
  // so tie-breaking never has to decode a losing word.
  const cmpEntry = (a: number, b: number): number => {
    const sa = starts[a], sb = starts[b];
    const n = Math.min(lens[a], lens[b]);
    for (let j = 0; j < n; j++) {
      const d = buf[sa + j] - buf[sb + j];
      if (d !== 0) return d;
    }
    return lens[a] - lens[b];
  };

  let chosen: number[];
  if (distinct <= 10) {
    chosen = Array.from({ length: distinct }, (_, e) => e);
  } else {
    // Threshold = 10th-highest count (native typed-array sort).
    // Entries above it are in; entries at it compete alphabetically
    // for the remaining places, kept as a tiny sorted shortlist.
    const sorted = counts.slice(0, distinct).sort();
    const threshold = sorted[distinct - 10];
    const above: number[] = [];
    const tied: number[] = [];
    for (let e = 0; e < distinct; e++) {
      if (counts[e] > threshold) above.push(e);
      else if (counts[e] === threshold) {
        const need = 10 - above.length; // upper bound; refined below
        if (tied.length < need) {
          tied.push(e);
        } else {
          // Find the alphabetically last shortlisted entry.
          let worst = 0;
          for (let k = 1; k < tied.length; k++) {
            if (cmpEntry(tied[k], tied[worst]) > 0) worst = k;
          }
          if (cmpEntry(e, tied[worst]) < 0) tied[worst] = e;
        }
      }
    }
    // `above` is final only now; trim the shortlist to the true need.
    tied.sort(cmpEntry);
    chosen = above.concat(tied.slice(0, 10 - above.length));
  }
  chosen.sort((a, b) => counts[b] - counts[a] || cmpEntry(a, b));

  let out = "";
  for (const e of chosen) out += word(e) + " " + counts[e] + "\n";
  return out;
}

function main(): void {
  let inputs: string[] = [];
  try {
    inputs = fs.readdirSync("/input").filter((f) => f.endsWith(".in")).sort();
  } catch {
    inputs = [];
  }
  if (inputs.length > 0) {
    fs.mkdirSync("/output", { recursive: true });
    for (const name of inputs) {
      const result = top10(fs.readFileSync(path.join("/input", name)));
      fs.writeFileSync(
        path.join("/output", name.slice(0, -3) + ".out"), result);
    }
  } else {
    process.stdout.write(top10(fs.readFileSync(0)));
  }
}

main();
