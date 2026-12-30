const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
`;

/** Supersampling per axis. The dither matrix in the strand shader has the same size. */
export const SS = 4;

export const QUAD_VS = `${HEAD}
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

export const STRAND_VS = `${HEAD}
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aTan;
layout(location=2) in vec4 aData; // side, t, half width, id
layout(location=3) in vec2 aRand; // tone, accent roll
uniform vec4 uTile; // origin, size (atlas units)
uniform float uMinHalf;
out vec3 vTan;
out float vSide, vT, vZ, vCover;
flat out vec3 vRand;
void main() {
  float l = length(aTan.xy);
  vec2 across = l > 1e-4 ? vec2(-aTan.y, aTan.x) / l : vec2(1.0, 0.0);
  vec2 p = aPos.xy + across * aData.x * max(aData.z, uMinHalf);
  vTan = aTan;
  vSide = aData.x;
  vT = aData.y;
  vZ = aPos.z;
  vCover = aData.z / uMinHalf;
  vRand = vec3(aData.w, aRand);
  gl_Position = vec4((p - uTile.xy) / uTile.zw * 2.0 - 1.0, -aPos.z * 0.99, 1.0);
}`;

export const STRAND_FS = `${HEAD}
in vec3 vTan;
in float vSide, vT, vZ, vCover;
flat in vec3 vRand;
uniform vec3 uRoot, uTip, uAccent; // sRGB encoded
uniform vec2 uGrad; // position, softness
uniform vec4 uVar; // hue, value, accent amount, depth shade
layout(location=0) out vec4 oColor;
layout(location=1) out vec4 oNormal;
layout(location=2) out vec4 oData;
layout(location=3) out vec4 oFlow;
const float BAYER[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
vec3 toLinear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
void main() {
  // Strands thinner than a subsample keep their real coverage by dropping subsamples.
  ivec2 q = ivec2(gl_FragCoord.xy) & 3;
  if (vCover <= (BAYER[q.y * 4 + q.x] + 0.5) / 16.0) discard;

  vec3 T = normalize(vTan);
  float l = length(T.xy);
  vec3 across = l > 1e-4 ? vec3(-T.y, T.x, 0.0) / l : vec3(1.0, 0.0, 0.0);
  vec3 up = l > 1e-4 ? normalize(vec3(0.0, 0.0, 1.0) - T * T.z) : vec3(0.0, 0.0, 1.0);
  float s = clamp(vSide, -1.0, 1.0);
  float c = sqrt(max(0.0, 1.0 - s * s));
  vec3 n = across * s + up * c;

  float z01 = vZ * 0.5 + 0.5;
  float half_ = uGrad.y * 0.5;
  vec3 col = mix(uRoot, uTip, smoothstep(uGrad.x - half_, uGrad.x + half_, vT));
  if (vRand.z < uVar.z) col = uAccent;
  float hue = fract(vRand.x * 7.31) - 0.5;
  col *= 1.0 + hue * uVar.x * vec3(0.5, 0.0, -0.6);
  col *= exp2((vRand.y - 0.5) * uVar.y * 1.6);
  col = toLinear(clamp(col, 0.0, 1.0));
  col *= mix(1.0, (0.12 + 0.88 * z01) * (0.6 + 0.4 * c), uVar.w);

  // Atlas y grows downwards; stored vectors use y up (OpenGL).
  oColor = vec4(col, 1.0);
  oNormal = vec4(vec3(n.x, -n.y, n.z) * 0.5 + 0.5, 1.0);
  oData = vec4(vT, vRand.x, z01, 1.0);
  oFlow = vec4(vec3(T.x, -T.y, T.z) * 0.5 + 0.5, 1.0);
}`;

export const RESOLVE_FS = `${HEAD}
uniform sampler2D uT0, uT1, uT2, uT3;
uniform ivec2 uOrigin; // tile origin in output pixels
layout(location=0) out vec4 o0;
layout(location=1) out vec4 o1;
layout(location=2) out vec4 o2;
layout(location=3) out vec4 o3;
void main() {
  ivec2 base = (ivec2(gl_FragCoord.xy) - uOrigin) * ${SS};
  vec4 a = vec4(0.0), b = a, c = a, d = a;
  for (int y = 0; y < ${SS}; y++) for (int x = 0; x < ${SS}; x++) {
    ivec2 p = base + ivec2(x, y);
    a += texelFetch(uT0, p, 0); b += texelFetch(uT1, p, 0);
    c += texelFetch(uT2, p, 0); d += texelFetch(uT3, p, 0);
  }
  if (a.a < 0.5) { o0 = o1 = o2 = o3 = vec4(0.0); return; }
  float cov = a.a / ${SS * SS}.0;
  vec3 col = a.rgb / a.a;
  col = mix(col * 12.92, 1.055 * pow(max(col, 1e-6), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, col));
  o0 = vec4(col, cov);
  o1 = vec4(b.rgb / b.a, cov);
  o2 = vec4(c.rgb / c.a, cov);
  o3 = vec4(d.rgb / d.a, cov);
}`;

export const AO_FS = `${HEAD}
uniform sampler2D uData;
uniform float uRadius; // pixels
uniform vec2 uBounds; // card x range in pixels
out vec4 o;
void main() {
  ivec2 size = textureSize(uData, 0);
  vec4 me = texelFetch(uData, ivec2(gl_FragCoord.xy), 0);
  if (me.a == 0.0) { o = vec4(0.0); return; }
  float occ = 0.0, sum = 0.0;
  for (int i = 0; i < 48; i++) {
    float r = sqrt((float(i) + 0.5) / 48.0);
    float a = float(i) * 2.39996323;
    vec2 p = gl_FragCoord.xy + vec2(cos(a), sin(a)) * r * uRadius;
    float w = 1.0 - 0.7 * r;
    sum += w;
    if (p.x < uBounds.x || p.x > uBounds.y || p.y < 0.0 || p.y > float(size.y)) continue;
    vec4 s = texelFetch(uData, clamp(ivec2(p), ivec2(0), size - 1), 0);
    occ += w * s.a * smoothstep(0.02, 0.6, s.b - me.b);
  }
  o = vec4(vec3(clamp(1.0 - 1.7 * occ / sum, 0.0, 1.0)), me.a);
}`;

/** Push: average of the valid texels of the finer level. Alpha becomes a 0/1 valid flag. */
export const PUSH_FS = `${HEAD}
uniform sampler2D uSrc;
out vec4 o;
void main() {
  ivec2 m = textureSize(uSrc, 0) - 1;
  ivec2 b = ivec2(gl_FragCoord.xy) * 2;
  vec4 s = vec4(0.0);
  for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) {
    vec4 t = texelFetch(uSrc, min(b + ivec2(x, y), m), 0);
    s += vec4(t.rgb * t.a, t.a);
  }
  o = s.a > 0.0 ? vec4(s.rgb / s.a, 1.0) : vec4(0.0);
}`;

/** Pull: blended so it only lands on texels that are still empty. */
export const PULL_FS = `${HEAD}
uniform sampler2D uSrc;
uniform vec2 uSize;
out vec4 o;
void main() { o = vec4(texture(uSrc, gl_FragCoord.xy / uSize).rgb, 1.0); }`;

export const OUTPUT_FS = `${HEAD}
uniform sampler2D uSrc, uFill;
uniform int uMode;
uniform float uFlipY; // 1 = DirectX
out vec4 o;
vec3 unit(vec3 v) {
  v = v * 2.0 - 1.0;
  v.y *= uFlipY > 0.5 ? -1.0 : 1.0;
  float l = length(v);
  return (l > 1e-3 ? v / l : vec3(0.0, 0.0, 1.0)) * 0.5 + 0.5;
}
void main() {
  vec4 s = texelFetch(uSrc, ivec2(gl_FragCoord.xy), 0);
  vec3 v = s.a > 0.0 ? s.rgb : texture(uFill, gl_FragCoord.xy / vec2(textureSize(uSrc, 0))).rgb;
  float g = 0.0;
  if (uMode == 0) { o = vec4(v, s.a); return; }
  if (uMode == 1) { o = vec4(unit(v), 1.0); return; }
  if (uMode == 2) g = s.a;
  else if (uMode == 3) g = s.b * s.a;
  else if (uMode == 4) g = v.r;
  else if (uMode == 5) g = v.g;
  else if (uMode == 6) g = unit(v).x;
  else if (uMode == 7) g = unit(v).y;
  else if (uMode == 8) g = 1.0;
  o = vec4(g);
}`;

export const VIEW_FS = `${HEAD}
uniform sampler2D uTex;
uniform vec4 uView; // atlas origin and scale in canvas pixels (top-left based)
uniform float uCanvasH, uAspect;
uniform int uHasAlpha, uBack; // back: 0 checker, 1 colour
uniform vec3 uBackColor;
out vec4 o;
void main() {
  vec2 px = vec2(gl_FragCoord.x, uCanvasH - gl_FragCoord.y);
  vec2 uv = (px - uView.xy) / uView.z * vec2(1.0, uAspect);
  vec4 t = texture(uTex, uv);
  if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) { o = vec4(vec3(0.082), 1.0); return; }
  vec2 k = floor((px - uView.xy) / 12.0);
  vec3 back = uBack == 0 ? vec3(mod(k.x + k.y, 2.0) < 0.5 ? 0.32 : 0.40) : uBackColor;
  o = vec4(uHasAlpha == 1 ? mix(back, t.rgb, t.a) : t.rgb, 1.0);
}`;
