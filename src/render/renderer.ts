import { atlasHeight, columns, innerRect, meshRect, type CardRect } from '../core/layout';
import { MESH_KEYS, REFERENCE_WIDTH, type MapName, type PackSource, type Project } from '../core/project';
import { buildCard, FLOATS_PER_VERTEX } from '../core/strands';
import * as S from './shaders';

const TILE = 512;

interface Program { id: WebGLProgram; u: (name: string) => WebGLUniformLocation | null }
interface Tex { id: WebGLTexture; w: number; h: number }
interface Mesh { key: string; vao: WebGLVertexArrayObject; vbo: WebGLBuffer; ibo: WebGLBuffer; count: number; bounds: CardRect }

/** Resolved maps at one resolution. Row 0 is the top of the atlas. */
export interface Atlas {
  w: number; h: number;
  color: Tex; normal: Tex; data: Tex; flow: Tex; ao: Tex; out: Tex;
  gbuf: WebGLFramebuffer; aoFbo: WebGLFramebuffer; outFbo: WebGLFramebuffer;
  pyramid: { tex: Tex; fbo: WebGLFramebuffer }[];
  filled: Tex | null;
}

type Layer = 'color' | 'normal' | 'data' | 'flow' | 'ao';
const MAP_SOURCE: Record<Exclude<MapName, 'Packed'>, [Layer, number]> = {
  BaseColor: ['color', 0], Alpha: ['color', 2], Normal: ['normal', 1], Depth: ['data', 3],
  AO: ['ao', 4], Root: ['data', 4], ID: ['data', 5], Flow: ['flow', 1],
};
const PACK_SOURCE: Record<PackSource, [Layer, number]> = {
  Black: ['color', 9], White: ['color', 8], Alpha: ['color', 2], Depth: ['data', 3], AO: ['ao', 4], Root: ['data', 4],
  ID: ['data', 5], FlowX: ['flow', 6], FlowY: ['flow', 7], NormalX: ['normal', 6], NormalY: ['normal', 7],
};
/** Modes that never read the dilated colours. */
const NO_FILL = new Set([2, 3, 8, 9]);

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];

export interface ViewState { x: number; y: number; scale: number; back: 'checker' | string }

export class HairRenderer {
  readonly gl: WebGL2RenderingContext;
  readonly maxSize: number;
  private p: Record<'strand' | 'resolve' | 'ao' | 'push' | 'pull' | 'output' | 'view', Program>;
  private meshes: Mesh[] = [];
  private rects: CardRect[] = [];
  private project!: Project;
  private ssFbo: WebGLFramebuffer;
  private ssTex: Tex[];
  private emptyVao: WebGLVertexArrayObject;

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL2 is not available in this browser.');
    this.gl = gl;
    this.maxSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
    gl.disable(gl.DITHER);
    this.p = {
      strand: this.program(S.STRAND_VS, S.STRAND_FS),
      resolve: this.program(S.QUAD_VS, S.RESOLVE_FS),
      ao: this.program(S.QUAD_VS, S.AO_FS),
      push: this.program(S.QUAD_VS, S.PUSH_FS),
      pull: this.program(S.QUAD_VS, S.PULL_FS),
      output: this.program(S.QUAD_VS, S.OUTPUT_FS),
      view: this.program(S.QUAD_VS, S.VIEW_FS),
    };
    this.emptyVao = gl.createVertexArray()!;
    const n = TILE * S.SS;
    this.ssTex = [gl.SRGB8_ALPHA8, gl.RGBA8, gl.RGBA8, gl.RGBA8].map((f) => this.texture(n, n, f));
    this.ssFbo = this.framebuffer(this.ssTex);
    const depth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, n, n);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  }

  /** Uploads only the cards whose settings or place in the atlas changed. */
  setProject(project: Project): void {
    const gl = this.gl;
    this.project = project;
    this.rects = columns(project);
    while (this.meshes.length > project.cards.length) {
      const m = this.meshes.pop()!;
      gl.deleteVertexArray(m.vao); gl.deleteBuffer(m.vbo); gl.deleteBuffer(m.ibo);
    }
    project.cards.forEach((card, i) => {
      const rect = innerRect(this.rects[i], project.padding);
      const key = JSON.stringify([card, rect], (k, v) => (k === 'name' || (MESH_KEYS as readonly string[]).includes(k) ? undefined : v));
      let m = this.meshes[i];
      if (m?.key === key) return;
      if (!m) {
        m = this.meshes[i] = { key, vao: gl.createVertexArray()!, vbo: gl.createBuffer()!, ibo: gl.createBuffer()!, count: 0, bounds: rect };
        gl.bindVertexArray(m.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ibo);
        const stride = FLOATS_PER_VERTEX * 4;
        [[3, 0], [3, 3], [4, 6], [2, 10]].forEach(([size, off], loc) => {
          gl.enableVertexAttribArray(loc);
          gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, off * 4);
        });
      }
      const g = buildCard(card, rect);
      gl.bindVertexArray(m.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo);
      gl.bufferData(gl.ARRAY_BUFFER, g.vertices, gl.DYNAMIC_DRAW);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.indices, gl.DYNAMIC_DRAW);
      m.key = key;
      m.count = g.indices.length;
      m.bounds = g.bounds;
    });
    gl.bindVertexArray(null);
  }

  /** Atlas area each card mesh shows, for the project last given to setProject. */
  meshRects(): CardRect[] {
    const { padding, mesh } = this.project;
    return this.rects.map((col, i) => meshRect(col, padding, this.meshes[i].bounds, mesh.trimUv));
  }

  createAtlas(w: number, h: number): Atlas {
    const gl = this.gl;
    const [color, normal, data, flow, ao, out] = Array.from({ length: 6 }, () => this.texture(w, h, gl.RGBA8));
    const pyramid: Atlas['pyramid'] = [];
    for (let pw = w, ph = h; pw > 1 || ph > 1;) {
      pw = Math.max(1, pw >> 1); ph = Math.max(1, ph >> 1);
      const tex = this.texture(pw, ph, gl.RGBA8, gl.LINEAR);
      pyramid.push({ tex, fbo: this.framebuffer([tex]) });
    }
    const atlas: Atlas = {
      w, h, color, normal, data, flow, ao, out, pyramid, filled: null,
      gbuf: this.framebuffer([color, normal, data, flow]), aoFbo: this.framebuffer([ao]), outFbo: this.framebuffer([out]),
    };
    if (gl.getError() === gl.OUT_OF_MEMORY) {
      this.disposeAtlas(atlas);
      throw new Error('Not enough graphics memory for this resolution.');
    }
    return atlas;
  }

  disposeAtlas(a: Atlas): void {
    const gl = this.gl;
    for (const t of [a.color, a.normal, a.data, a.flow, a.ao, a.out, ...a.pyramid.map((l) => l.tex)]) gl.deleteTexture(t.id);
    for (const f of [a.gbuf, a.aoFbo, a.outFbo, ...a.pyramid.map((l) => l.fbo)]) gl.deleteFramebuffer(f);
  }

  /** Draws the strands in supersampled tiles and resolves every layer. */
  render(a: Atlas): void {
    const gl = this.gl;
    const { color, cards } = this.project;
    const atlasH = atlasHeight(this.project);
    const n = TILE * S.SS;
    const pxPerUnit = a.w * S.SS;
    a.filled = null;
    gl.disable(gl.BLEND);

    const st = this.p.strand;
    gl.useProgram(st.id);
    gl.uniform1f(st.u('uMinHalf'), 0.5 / pxPerUnit);
    gl.uniform3fv(st.u('uRoot'), rgb(color.root));
    gl.uniform3fv(st.u('uTip'), rgb(color.tip));
    gl.uniform3fv(st.u('uAccent'), rgb(color.accent));
    gl.uniform2f(st.u('uGrad'), color.gradientPos / 100, color.gradientSoft / 100);
    gl.uniform4f(st.u('uVar'), color.hueVar / 100, color.valueVar / 100, color.accentAmount / 100, color.depthShade / 100);
    const rs = this.p.resolve;
    gl.useProgram(rs.id);
    [0, 1, 2, 3].forEach((i) => gl.uniform1i(rs.u(`uT${i}`), i));

    for (let ty = 0; ty < a.h; ty += TILE) {
      for (let tx = 0; tx < a.w; tx += TILE) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.ssFbo);
        gl.viewport(0, 0, n, n);
        gl.disable(gl.SCISSOR_TEST);
        gl.enable(gl.DEPTH_TEST);
        gl.depthMask(true);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.SCISSOR_TEST);
        gl.useProgram(st.id);
        gl.uniform4f(st.u('uTile'), tx / a.w, (ty / a.h) * atlasH, TILE / a.w, (TILE / a.h) * atlasH);
        for (let i = 0; i < cards.length; i++) {
          // The scissor guarantees a card can never paint over its neighbour.
          const x0 = Math.max(0, Math.round(this.rects[i].x0 * a.w) - tx) * S.SS;
          const x1 = Math.min(TILE, Math.round(this.rects[i].x1 * a.w) - tx) * S.SS;
          if (x1 <= x0) continue;
          gl.scissor(x0, 0, x1 - x0, n);
          gl.bindVertexArray(this.meshes[i].vao);
          gl.drawElements(gl.TRIANGLES, this.meshes[i].count, gl.UNSIGNED_INT, 0);
        }
        gl.disable(gl.SCISSOR_TEST);
        gl.disable(gl.DEPTH_TEST);

        gl.bindFramebuffer(gl.FRAMEBUFFER, a.gbuf);
        gl.viewport(tx, ty, Math.min(TILE, a.w - tx), Math.min(TILE, a.h - ty));
        gl.useProgram(rs.id);
        gl.uniform2i(rs.u('uOrigin'), tx, ty);
        this.ssTex.forEach((t, i) => this.bind(i, t));
        this.quad();
      }
      gl.flush();
    }

    const ao = this.p.ao;
    gl.useProgram(ao.id);
    gl.bindFramebuffer(gl.FRAMEBUFFER, a.aoFbo);
    gl.viewport(0, 0, a.w, a.h);
    this.bind(0, a.data);
    gl.uniform1i(ao.u('uData'), 0);
    gl.uniform1f(ao.u('uRadius'), (14 / REFERENCE_WIDTH) * a.w);
    gl.enable(gl.SCISSOR_TEST);
    for (const r of this.rects) {
      const x0 = Math.round(r.x0 * a.w);
      const x1 = Math.round(r.x1 * a.w);
      if (x1 <= x0) continue;
      gl.scissor(x0, 0, x1 - x0, a.h);
      gl.uniform2f(ao.u('uBounds'), x0, x1);
      this.quad();
    }
    gl.disable(gl.SCISSOR_TEST);
  }

  /** Composes a final map into atlas.out. */
  compose(a: Atlas, map: MapName, packed: Project['packed'], directx: boolean): void {
    const gl = this.gl;
    if (map !== 'Packed') {
      this.output(a, ...MAP_SOURCE[map], directx);
      return;
    }
    packed.forEach((src, i) => {
      this.output(a, ...PACK_SOURCE[src], directx, [i === 0, i === 1, i === 2, i === 3]);
    });
    gl.colorMask(true, true, true, true);
  }

  readOut(a: Atlas): Uint8Array<ArrayBuffer> {
    const gl = this.gl;
    const px = new Uint8Array(a.w * a.h * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, a.outFbo);
    gl.readPixels(0, 0, a.w, a.h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return px;
  }

  view(a: Atlas, v: ViewState, hasAlpha: boolean): void {
    const gl = this.gl;
    const { width, height } = gl.canvas;
    this.bind(0, a.out);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, v.scale > a.w * 4 ? gl.NEAREST : gl.LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    const p = this.p.view;
    gl.useProgram(p.id);
    gl.uniform1i(p.u('uTex'), 0);
    gl.uniform4f(p.u('uView'), v.x, v.y, v.scale, 0);
    gl.uniform1f(p.u('uCanvasH'), height);
    gl.uniform1f(p.u('uAspect'), a.w / a.h);
    gl.uniform1i(p.u('uHasAlpha'), hasAlpha ? 1 : 0);
    gl.uniform1i(p.u('uBack'), v.back === 'checker' ? 0 : 1);
    gl.uniform3fv(p.u('uBackColor'), v.back === 'checker' ? [0, 0, 0] : rgb(v.back));
    this.quad();
  }

  private output(a: Atlas, layer: Layer, mode: number, directx: boolean, mask: [boolean, boolean, boolean, boolean] = [true, true, true, true]): void {
    const gl = this.gl;
    if (!NO_FILL.has(mode)) this.dilate(a, a[layer]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, a.outFbo);
    gl.viewport(0, 0, a.w, a.h);
    gl.colorMask(...mask);
    const p = this.p.output;
    gl.useProgram(p.id);
    this.bind(0, a[layer]);
    this.bind(1, a.pyramid[0].tex);
    gl.uniform1i(p.u('uSrc'), 0);
    gl.uniform1i(p.u('uFill'), 1);
    gl.uniform1i(p.u('uMode'), mode);
    gl.uniform1f(p.u('uFlipY'), directx ? 1 : 0);
    this.quad();
  }

  /** Push-pull fill: extends strand values into the empty area so mipmaps have no dark halos. */
  private dilate(a: Atlas, src: Tex): void {
    if (a.filled === src) return;
    const gl = this.gl;
    gl.colorMask(true, true, true, true);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.useProgram(this.p.push.id);
    gl.uniform1i(this.p.push.u('uSrc'), 0);
    let from = src;
    for (const l of a.pyramid) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, l.fbo);
      gl.viewport(0, 0, l.tex.w, l.tex.h);
      this.bind(0, from);
      this.quad();
      from = l.tex;
    }
    const p = this.p.pull;
    gl.useProgram(p.id);
    gl.uniform1i(p.u('uSrc'), 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE_MINUS_DST_ALPHA, gl.DST_ALPHA);
    for (let i = a.pyramid.length - 2; i >= 0; i--) {
      const l = a.pyramid[i];
      gl.bindFramebuffer(gl.FRAMEBUFFER, l.fbo);
      gl.viewport(0, 0, l.tex.w, l.tex.h);
      gl.uniform2f(p.u('uSize'), l.tex.w, l.tex.h);
      this.bind(0, a.pyramid[i + 1].tex);
      this.quad();
    }
    gl.disable(gl.BLEND);
    a.filled = src;
  }

  private quad(): void {
    this.gl.bindVertexArray(this.emptyVao);
    this.gl.drawArrays(this.gl.TRIANGLES, 0, 3);
  }

  private bind(unit: number, t: Tex): void {
    this.gl.activeTexture(this.gl.TEXTURE0 + unit);
    this.gl.bindTexture(this.gl.TEXTURE_2D, t.id);
  }

  private texture(w: number, h: number, format: number, filter: number = this.gl.NEAREST): Tex {
    const gl = this.gl;
    const id = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, id);
    gl.texImage2D(gl.TEXTURE_2D, 0, format, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return { id, w, h };
  }

  private framebuffer(textures: Tex[]): WebGLFramebuffer {
    const gl = this.gl;
    const f = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    textures.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t.id, 0));
    gl.drawBuffers(textures.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    return f;
  }

  private program(vs: string, fs: string): Program {
    const gl = this.gl;
    const id = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`Shader error: ${gl.getShaderInfoLog(s)}`);
      gl.attachShader(id, s);
    }
    gl.linkProgram(id);
    if (!gl.getProgramParameter(id, gl.LINK_STATUS)) throw new Error(`Shader link error: ${gl.getProgramInfoLog(id)}`);
    const cache = new Map<string, WebGLUniformLocation | null>();
    return {
      id,
      u: (name) => {
        if (!cache.has(name)) cache.set(name, gl.getUniformLocation(id, name));
        return cache.get(name)!;
      },
    };
  }
}
