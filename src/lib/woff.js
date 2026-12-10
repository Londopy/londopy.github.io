// A WOFF 1.0 font back as the TrueType or OpenType file it was packed from,
// for tools that only read those (resvg). WOFF 1.0 is the same tables, each
// zlib-compressed unless that didn't make it smaller.

import { inflateSync } from "node:zlib";

const WOFF = 0x774f4646;

export function sfntFromWoff(woff) {
  if (woff.readUInt32BE(0) !== WOFF) throw new Error("not a WOFF 1.0 font");
  const n = woff.readUInt16BE(12);
  const tables = Array.from({ length: n }, (_, i) => {
    const at = 44 + i * 20;
    const offset = woff.readUInt32BE(at + 4);
    const packed = woff.readUInt32BE(at + 8);
    const size = woff.readUInt32BE(at + 12);
    const data = woff.subarray(offset, offset + packed);
    return { tag: woff.readUInt32BE(at), sum: woff.readUInt32BE(at + 16), data: packed < size ? inflateSync(data) : data };
  });

  // the sfnt header, then one record per table, in the WOFF's tag order
  const pow = 2 ** Math.floor(Math.log2(n));
  const head = Buffer.alloc(12 + n * 16);
  head.writeUInt32BE(woff.readUInt32BE(4), 0);
  head.writeUInt16BE(n, 4);
  head.writeUInt16BE(pow * 16, 6);
  head.writeUInt16BE(Math.log2(pow), 8);
  head.writeUInt16BE((n - pow) * 16, 10);
  const parts = [head];
  let offset = head.length;
  tables.forEach((t, i) => {
    const at = 12 + i * 16;
    head.writeUInt32BE(t.tag, at);
    head.writeUInt32BE(t.sum, at + 4);
    head.writeUInt32BE(offset, at + 8);
    head.writeUInt32BE(t.data.length, at + 12);
    // each table starts on a four-byte boundary
    const padded = Buffer.alloc((t.data.length + 3) & ~3);
    t.data.copy(padded);
    parts.push(padded);
    offset += padded.length;
  });
  return Buffer.concat(parts);
}
