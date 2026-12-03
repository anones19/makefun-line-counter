import { readFileSync, writeFileSync } from 'node:fs';

const inPath = process.argv[2] || '/input/.in';
const outPath = process.argv[3] || '/output/.out';
const buf = readFileSync(inPath);
const len = buf.length;

let cap = 1024;
let starts = new Int32Array(cap);
let lens = new Int32Array(cap);
let n = 0;
let start = 0;

for (let i = 0; i < len; i++) {
  if (buf[i] === 10) {
    let end = i;
    if (end > start && buf[end - 1] === 13) end--;
    if (n === cap) {
      cap <<= 1;
      const ns = new Int32Array(cap);
      ns.set(starts);
      starts = ns;
      const nl = new Int32Array(cap);
      nl.set(lens);
      lens = nl;
    }
    starts[n] = start;
    lens[n] = end - start;
    n++;
    start = i + 1;
  }
}
if (start < len) {
  if (n === cap) {
    cap <<= 1;
    const ns = new Int32Array(cap);
    ns.set(starts);
    starts = ns;
    const nl = new Int32Array(cap);
    nl.set(lens);
    lens = nl;
  }
  starts[n] = start;
  lens[n] = len - start;
  n++;
}

let size = 1024;
while (size < n * 2) size <<= 1;
const mask = size - 1;
const table = new Int32Array(size).fill(-1);
const dStart = new Int32Array(Math.max(n, 1));
const dLen = new Int32Array(Math.max(n, 1));
const dCount = new Int32Array(Math.max(n, 1));
const dHash = new Uint32Array(Math.max(n, 1));
let distinct = 0;
let best = -1;
let bestCount = 0;

function bytesEqual(a, b, l) {
  for (let k = l - 1; k >= 0; k--) {
    if (buf[a + k] !== buf[b + k]) return false;
  }
  return true;
}

function byteLess(a, al, b, bl) {
  const m = al < bl ? al : bl;
  for (let k = 0; k < m; k++) {
    const x = buf[a + k];
    const y = buf[b + k];
    if (x !== y) return x < y;
  }
  return al < bl;
}

for (let li = 0; li < n; li++) {
  const s = starts[li];
  const l = lens[li];
  let h = 2166136261 ^ l;
  h = Math.imul(h, 16777619);
  for (let k = 0; k < l; k++) {
    h ^= buf[s + k];
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 16;
  h >>>= 0;
  let idx = h & mask;
  let d = -1;
  while (true) {
    const cur = table[idx];
    if (cur === -1) {
      d = distinct++;
      table[idx] = d;
      dStart[d] = s;
      dLen[d] = l;
      dCount[d] = 1;
      dHash[d] = h;
      break;
    }
    if (dHash[cur] === h && dLen[cur] === l && bytesEqual(s, dStart[cur], l)) {
      d = cur;
      dCount[d]++;
      break;
    }
    idx = (idx + 1) & mask;
  }
  const c = dCount[d];
  if (c > bestCount || (c === bestCount && best !== -1 && byteLess(dStart[d], dLen[d], dStart[best], dLen[best]))) {
    best = d;
    bestCount = c;
  }
}

const head = Buffer.from(n + '\n' + distinct + '\n');
const tail = Buffer.from(' ' + bestCount + '\n');
const mid = best === -1 ? Buffer.alloc(0) : buf.subarray(dStart[best], dStart[best] + dLen[best]);
writeFileSync(outPath, Buffer.concat([head, mid, tail]));
