import { inflateSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { encodePng } from '../src/export/png';

it.each([1, 3, 4] as const)('round trips %i channel pixels, including colour under alpha 0', (channels) => {
  const w = 7, h = 5;
  const rgba = Uint8Array.from({ length: w * h * 4 }, (_, i) => (i % 4 === 3 ? 0 : (i * 37) & 255));
  const png = Buffer.from(encodePng(rgba, w, h, channels, true));
  expect(png.subarray(1, 4).toString()).toBe('PNG');
  const at = png.indexOf('IDAT');
  const raw = inflateSync(png.subarray(at + 4, at + 4 + png.readUInt32BE(at - 4)));
  const stride = w * channels + 1;
  const prev = new Uint8Array(w * channels);
  for (let y = 0; y < h; y++) {
    expect(raw[y * stride]).toBe(2);
    for (let i = 0; i < w * channels; i++) {
      prev[i] += raw[y * stride + 1 + i];
      expect(prev[i]).toBe(rgba[(y * w + Math.floor(i / channels)) * 4 + (i % channels)]);
    }
  }
});
