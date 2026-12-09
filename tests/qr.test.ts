import { describe, expect, it } from "vitest";
import { alignmentPositions, dataCodewords, formatBits, qr, qrPath, rsDivisor, rsRemainder, sizeOf, versionBits } from "@/lib/qr";

const bin = (s: string) => parseInt(s, 2);

// Level M's blocks by version, as the standard's table gives them:
// [error correction per block, blocks].
const TABLE: Record<number, [number, number]> = { 1: [10, 1], 2: [16, 1], 3: [26, 1], 4: [18, 2], 5: [24, 2], 6: [16, 4], 7: [18, 4], 8: [22, 4], 9: [22, 5], 10: [26, 5] };

// Reads a drawn code back, independently of how it was drawn: the format
// bits, the mask, the zigzag of codewords, the blocks and the text.
function read(modules: boolean[][]) {
  const s = modules.length;
  const version = (s - 17) / 4;
  const fn = Array.from({ length: s }, () => new Array<boolean>(s).fill(false));
  const mark = (x: number, y: number) => x >= 0 && y >= 0 && x < s && y < s && (fn[y][x] = true);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    if ((x < 9 && y < 9) || (x >= s - 8 && y < 9) || (x < 9 && y >= s - 8) || x === 6 || y === 6) mark(x, y);
    if (version >= 7 && ((x >= s - 11 && x < s - 8 && y < 6) || (y >= s - 11 && y < s - 8 && x < 6))) mark(x, y);
  }
  const pos = alignmentPositions(version);
  const last = pos.at(-1);
  for (const cy of pos) for (const cx of pos) {
    if ((cx === 6 && cy === 6) || (cx === 6 && cy === last) || (cx === last && cy === 6)) continue;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) mark(cx + dx, cy + dy);
  }

  let format = 0;
  const first = [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]];
  first.forEach(([x, y], i) => modules[y][x] && (format |= 1 << i));
  const mask = [0, 1, 2, 3, 4, 5, 6, 7].find((m) => formatBits(m) === format);
  if (mask === undefined) throw new Error("No mask matches the format bits.");
  // The second copy runs along row 8 from the right, then down column 8.
  let format2 = 0;
  for (let i = 0; i < 15; i++) if (i < 8 ? modules[8][s - 1 - i] : modules[s - 15 + i][8]) format2 |= 1 << i;
  expect(format2).toBe(format);

  const flips = [
    (x: number, y: number) => (x + y) % 2 === 0,
    (_x: number, y: number) => y % 2 === 0,
    (x: number) => x % 3 === 0,
    (x: number, y: number) => (x + y) % 3 === 0,
    (x: number, y: number) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x: number, y: number) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x: number, y: number) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
    (x: number, y: number) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
  ];
  const bits: number[] = [];
  let upward = true;
  for (let right = s - 1; right > 0; right -= 2) {
    if (right === 6) right = 5;
    for (let k = 0; k < s; k++) {
      const y = upward ? s - 1 - k : k;
      for (const x of [right, right - 1]) {
        if (fn[y][x]) continue;
        bits.push(Number(modules[y][x] !== flips[mask](x, y)));
      }
    }
    upward = !upward;
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));

  const [eccLen, blocks] = TABLE[version];
  const total = Math.floor(bytes.length);
  const shortLen = Math.floor(total / blocks);
  const longBlocks = total % blocks;
  const sizes = Array.from({ length: blocks }, (_, i) => shortLen - eccLen + (i >= blocks - longBlocks ? 1 : 0));
  const dataBlocks: number[][] = sizes.map(() => []);
  const eccBlocks: number[][] = sizes.map(() => []);
  let p = 0;
  for (let i = 0; i < Math.max(...sizes); i++) sizes.forEach((n, b) => i < n && dataBlocks[b].push(bytes[p++]));
  for (let i = 0; i < eccLen; i++) for (let b = 0; b < blocks; b++) eccBlocks[b].push(bytes[p++]);
  dataBlocks.forEach((d, b) => expect(rsRemainder(d, rsDivisor(eccLen))).toEqual(eccBlocks[b]));

  const data = dataBlocks.flat();
  const stream = data.flatMap((b) => Array.from({ length: 8 }, (_, i) => (b >>> (7 - i)) & 1));
  const take = (n: number) => stream.splice(0, n).reduce((a, b) => (a << 1) | b, 0);
  expect(take(4)).toBe(0b0100);
  const length = take(version <= 9 ? 8 : 16);
  const text = new TextDecoder().decode(new Uint8Array(Array.from({ length }, () => take(8))));
  return { version, mask, text };
}

describe("The poster's QR code", () => {
  it("computes Reed-Solomon error correction as the standard's worked example does", () => {
    const data = [32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17];
    expect(rsRemainder(data, rsDivisor(10))).toEqual([196, 35, 39, 119, 235, 215, 231, 226, 93, 23]);
  });

  it("writes the standard's format bits for level M and every mask", () => {
    const table = ["101010000010010", "101000100100101", "101111001111100", "101101101001011", "100010111111001", "100000011001110", "100111110010111", "100101010100000"];
    table.forEach((bits, mask) => expect(formatBits(mask)).toBe(bin(bits)));
  });

  it("writes the standard's version bits", () => {
    expect(versionBits(7)).toBe(bin("000111110010010100"));
    expect(versionBits(8)).toBe(bin("001000010110111100"));
    expect(versionBits(10)).toBe(bin("001010010011010011"));
  });

  it("holds as many bytes as the standard says at each version", () => {
    const capacity = [14, 26, 42, 62, 84, 106, 122, 152, 180, 213];
    capacity.forEach((bytes, i) => {
      expect(dataCodewords(i + 1) - (i + 1 <= 9 ? 2 : 3)).toBe(bytes);
      expect(qr("a".repeat(bytes)).version).toBe(i + 1);
      if (i < 9) expect(qr("a".repeat(bytes + 1)).version).toBe(i + 2);
    });
    expect(() => qr("a".repeat(214))).toThrow();
  });

  it("draws the finder patterns, the timing patterns and the dark module", () => {
    const code = qr("https://the-product-red.vercel.app/");
    const m = code.modules;
    const s = code.size;
    expect(s).toBe(sizeOf(code.version));
    for (const [x, y] of [[0, 0], [s - 7, 0], [0, s - 7]]) {
      expect(m[y][x]).toBe(true);
      expect(m[y + 1][x + 1]).toBe(false);
      expect(m[y + 3][x + 3]).toBe(true);
    }
    for (let i = 8; i < s - 8; i++) {
      expect(m[6][i]).toBe(i % 2 === 0);
      expect(m[i][6]).toBe(i % 2 === 0);
    }
    expect(m[s - 8][8]).toBe(true);
  });

  it("reads back to the text it was given, at every version the posters use", () => {
    for (const text of [
      "https://the-product-red.vercel.app/",
      "https://the-product-red.vercel.app/?utm_source=poster&utm_medium=ooh&utm_campaign=era-1&utm_content=platform",
      "https://the-product-red.vercel.app/?utm_source=poster&utm_medium=ooh&utm_campaign=era-13&utm_content=station-entrance",
      "x".repeat(200),
    ]) {
      const code = qr(text);
      const back = read(code.modules);
      expect(back.text).toBe(text);
      expect(back.mask).toBe(code.mask);
    }
  });

  it("draws the code as one path inside its quiet zone", () => {
    const code = qr("the product");
    const path = qrPath(code);
    expect(path.startsWith("M4 4h1v1h-1z")).toBe(true);
    expect(path.split("z").length - 1).toBe(code.modules.flat().filter(Boolean).length);
  });
});
