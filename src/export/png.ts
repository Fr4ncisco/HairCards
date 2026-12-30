import { zlibSync } from 'fflate';

const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(data.length + 12);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  let c = 0xffffffff;
  for (let i = 4; i < out.length - 4; i++) c = CRC[(c ^ out[i]) & 255] ^ (c >>> 8);
  dv.setUint32(out.length - 4, (c ^ 0xffffffff) >>> 0);
  return out;
}

/**
 * 8-bit PNG from RGBA pixels, keeping 1, 3 or 4 channels.
 * canvas.toBlob is not an option: it premultiplies, which erases the colour stored under alpha 0.
 */
export function encodePng(rgba: Uint8Array, w: number, h: number, channels: 1 | 3 | 4, srgb: boolean): Uint8Array<ArrayBuffer> {
  const stride = w * channels + 1;
  const raw = new Uint8Array(stride * h);
  for (let y = 0; y < h; y++) {
    let o = y * stride;
    raw[o++] = 2; // "Up" filter: strands run vertically, so rows resemble the one above.
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4;
      for (let c = 0; c < channels; c++) raw[o++] = rgba[p + c] - (y ? rgba[p + c - w * 4] : 0);
    }
  }
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, w);
  dv.setUint32(4, h);
  ihdr.set([8, channels === 1 ? 0 : channels === 3 ? 2 : 6], 8);
  const parts = [
    Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10),
    chunk('IHDR', ihdr),
    ...(srgb ? [chunk('sRGB', Uint8Array.of(0))] : []),
    chunk('IDAT', zlibSync(raw, { level: 4 })),
    chunk('IEND', new Uint8Array(0)),
  ];
  const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}
