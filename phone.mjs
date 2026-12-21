// Fastest Phone Normalizer: one pass over the input bytes, no per-line strings.
// Implements the seven steps and the 46-code table from the competition rules.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
let name = '';
for (const f of readdirSync(inDir)) if (f.endsWith('.in')) { name = f; break; }
const buf = readFileSync(inDir + '/' + name);
const L = buf.length;

// Byte classes: 0 invalid, 1 noise, 2 plus, 3 letter/# (extension tail),
// 10..19 digit (value = class - 10). CR counts as noise (it only ever
// stands immediately before the LF of a CR LF line end).
const C = new Uint8Array(128);
for (let i = 0; i < 10; i++) C[48 + i] = 10 + i;
for (const b of [9, 13, 32, 40, 41, 45, 46, 47]) C[b] = 1;
C[43] = 2;
for (let i = 0; i < 26; i++) { C[65 + i] = 3; C[97 + i] = 3; }
C[35] = 3;

// Calling-code table, packed: (length mask << 1) | trunk0 flag, where the
// length mask has bit n set when an n-digit national number is allowed.
// Two-digit codes sit at their value, three-digit codes at theirs (no
// two-digit key collides with a three-digit one). Code 1 is handled inline.
const T = new Int16Array(1000);
const D = [
  20,3585, 27,1025, 30,2048, 31,1025, 32,1537, 33,1025, 34,1024, 39,8064,
  40,1025, 41,1025, 44,3073, 45,512, 46,1793, 47,512, 48,1024, 49,8065,
  51,1537, 52,2048, 55,6145, 56,1024, 60,3585, 61,1025, 64,3585, 65,512,
  66,1537, 81,3073, 82,3585, 84,3073, 86,6145, 90,2049, 91,2049, 92,3073,
  94,1025,
  212,1025, 234,2561, 254,1025, 351,1024, 353,1793, 380,1025, 420,1024,
  852,512, 886,1537, 966,1025, 971,1537, 972,1537,
];
for (let i = 0; i < D.length; i += 2) T[D[i]] = D[i + 1];

const out = Buffer.allocUnsafe((L + 1) * 8 + 64);
let o = 0;
const d = new Uint8Array(64); // digit values of the current line
let i = 0;

while (i < L) {
  let nd = 0, plus = 0, bad = 0;
  // Scan one line: collect digits, validate plus/noise, handle extension.
  while (i < L) {
    const b = buf[i];
    if (b === 10) { i++; break; }
    const c = C[b];
    if (c >= 10) {
      d[nd++] = c - 10;
      i++;
      if (nd > 18) { bad = 1; const j = buf.indexOf(10, i); i = j < 0 ? L : j + 1; break; }
    } else if (c === 1) {
      i++;
    } else if (c === 2) {
      if (plus || nd) { bad = 1; const j = buf.indexOf(10, i); i = j < 0 ? L : j + 1; break; }
      plus = 1; i++;
    } else if (c === 3) {
      // Extension tail from i: marker, blanks, 1-6 digits, blanks, line end.
      let p = i;
      const m = b | 32;
      if (m === 35 || m === 120) p++; // '#' or 'x'
      else if (m === 101 && (buf[p + 1] | 32) === 120 && (buf[p + 2] | 32) === 116) {
        if (buf[p + 3] === 46) p += 4; // ext.
        else if ((buf[p + 3] | 32) === 101 && (buf[p + 4] | 32) === 110 &&
                 (buf[p + 5] | 32) === 115 && (buf[p + 6] | 32) === 105 &&
                 (buf[p + 7] | 32) === 111 && (buf[p + 8] | 32) === 110) p += 9; // extension
        else p += 3; // ext
      } else bad = 1;
      if (!bad) {
        while (buf[p] === 32 || buf[p] === 9) p++;
        let k = 0;
        while (buf[p] >= 48 && buf[p] <= 57) { p++; k++; }
        if (k < 1 || k > 6) bad = 1;
        else {
          while (buf[p] === 32 || buf[p] === 9) p++;
          if (p < L && buf[p] !== 10 && buf[p] !== 13) bad = 1;
        }
      }
      const j = buf.indexOf(10, i);
      i = j < 0 ? L : j + 1;
      break;
    } else {
      bad = 1;
      const j = buf.indexOf(10, i);
      i = j < 0 ? L : j + 1;
      break;
    }
  }

  // Steps 3-7 on the collected digits.
  let s = 0; // start of calling code within d
  if (!bad) {
    if (nd === 0) bad = 1;
    else if (plus) s = 0;
    else if (d[0] === 0) {
      if (nd >= 2 && d[1] === 0) s = 2;
      else if (nd >= 3 && d[1] === 1 && d[2] === 1) s = 3;
      else bad = 1;
    } else if (nd === 10 && d[0] >= 2) {
      // North American national number.
      out[o++] = 43; out[o++] = 49;
      for (let k = 0; k < 10; k++) out[o++] = d[k] + 48;
      out[o++] = 10;
      continue;
    }
  }
  if (!bad) {
    const r = nd - s;
    let v = 0, cl = 0; // packed table value, calling-code length
    if (r >= 1 && d[s] === 1) { v = 2048; cl = 1; }
    else if (r >= 2 && d[s] !== 0) { // no calling code begins with 0
      v = T[d[s] * 10 + d[s + 1]];
      if (v) cl = 2;
      else if (r >= 3) { v = T[d[s] * 100 + d[s + 1] * 10 + d[s + 2]]; if (v) cl = 3; }
    }
    if (!cl) bad = 1;
    else {
      let n = s + cl; // start of national number
      if ((v & 1) && n < nd && d[n] === 0) n++; // drop one trunk 0
      const nl = nd - n;
      if (nl > 11 || !((v >> 1) >> nl & 1)) bad = 1;
      else if (d[n] === 0 && v !== 8064) bad = 1; // Italy (+39) keeps its 0
      else if (cl === 1 && d[n] < 2) bad = 1;
      else {
        out[o++] = 43;
        for (let k = s; k < nd; k++) {
          if (k === n - 1 && n > s + cl) continue; // the dropped trunk 0
          out[o++] = d[k] + 48;
        }
        out[o++] = 10;
        continue;
      }
    }
  }
  out[o++] = 73; out[o++] = 78; out[o++] = 86; out[o++] = 65;
  out[o++] = 76; out[o++] = 73; out[o++] = 68; out[o++] = 10;
}

try {
  writeFileSync(outDir + '/' + name.slice(0, -3) + '.out', out.subarray(0, o));
} catch {
  mkdirSync(outDir, { recursive: true });
  writeFileSync(outDir + '/' + name.slice(0, -3) + '.out', out.subarray(0, o));
}
