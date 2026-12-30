import { encodePng } from './png';

export interface PngJob { rgba: Uint8Array<ArrayBuffer>; w: number; h: number; channels: 1 | 3 | 4; srgb: boolean }
export type PngReply = { png: Uint8Array<ArrayBuffer> } | { error: string };

const scope = self as unknown as { onmessage: (e: MessageEvent<PngJob>) => void; postMessage(m: PngReply, t?: Transferable[]): void };
scope.onmessage = ({ data: j }) => {
  try {
    const png = encodePng(j.rgba, j.w, j.h, j.channels, j.srgb);
    scope.postMessage({ png }, [png.buffer]);
  } catch (e) {
    scope.postMessage({ error: String(e) });
  }
};
