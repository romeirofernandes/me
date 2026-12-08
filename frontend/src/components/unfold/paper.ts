import * as THREE from "three";

// The page shader. Every surface starts as ink line art on plain paper and
// washes into its finished colours as its room comes to the front. The wash is
// already drawn on the theme's own paper, so screenshots keep their true
// colours on a dark page too.

const vertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  void main() {
    vUv = uv;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D uTex;
  uniform float uReveal;    // 0 = line art only, 1 = coloured in
  uniform float uInkAmt;    // how strongly the drawing reads
  uniform float uSeed;
  uniform float uBlankBack; // pop-ups: plain paper on the back
  uniform float uFlat;      // covers: no shading or hatching
  uniform float uOpacity;
  uniform vec3 uInk;
  uniform vec3 uPaper;
  uniform vec3 uShade;      // hatching on faces turned from the light
  uniform vec3 uLight;
  varying vec2 vUv;
  varying vec3 vNormal;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }

  void main() {
    vec4 t = texture2D(uTex, vUv);
    if (t.a < 0.25) discard;
    float ink = clamp((t.a - 0.5) * 2.0, 0.0, 1.0);
    vec3 wash = t.rgb;
    if (!gl_FrontFacing && uBlankBack > 0.5) { ink = 0.0; wash = uPaper; }

    // the finished page washes in over plain paper
    vec3 col = mix(uPaper, wash, uReveal);

    // paper grain + fibres
    float grain = noise(vUv * 420.0 + uSeed) * 0.6 + noise(vUv * 90.0 - uSeed) * 0.4;
    col *= 0.965 + 0.045 * grain;

    // soft paper lighting; the room in front is lit more evenly
    float l = abs(dot(normalize(vNormal), uLight));
    col *= mix(mix(0.8 + 0.2 * l, 0.93 + 0.07 * l, uReveal), 1.0, uFlat);

    // pen hatching on faces turned away from the light
    float dark = clamp((0.78 - l) / 0.45, 0.0, 1.0) * (1.0 - 0.85 * uReveal) * (1.0 - uFlat);
    float s = (vUv.x + vUv.y * 0.55) * 46.0 + sin(vUv.y * 21.0 + uSeed) * 0.18 + noise(vUv * 30.0) * 0.25;
    float d = abs(fract(s) - 0.5);
    float h = (1.0 - smoothstep(0.025, 0.075, d)) * dark * 0.3;
    col = mix(col, uShade, h);

    // the drawing itself
    col = mix(col, uInk, ink * uInkAmt);
    gl_FragColor = vec4(col, uOpacity);
  }
`;

const light = new THREE.Vector3(-0.55, 0.7, 0.45).normalize();

export type Palette = { ink: THREE.Color; paper: THREE.Color; shade: THREE.Color };

export function makePaperMaterial(
  tex: THREE.Texture,
  palette: Palette,
  opts: { side?: THREE.Side; blankBack?: boolean; seed?: number; flat?: boolean; transparent?: boolean } = {},
) {
  return new THREE.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    side: opts.side ?? THREE.FrontSide,
    uniforms: {
      uTex: { value: tex },
      uReveal: { value: 0 },
      uInkAmt: { value: 1 },
      uSeed: { value: opts.seed ?? 0 },
      uBlankBack: { value: opts.blankBack ? 1 : 0 },
      uOpacity: { value: 1 },
      uFlat: { value: opts.flat ? 1 : 0 },
      uInk: { value: palette.ink },
      uPaper: { value: palette.paper },
      uShade: { value: palette.shade },
      uLight: { value: light },
    },
    transparent: opts.transparent ?? false,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
}
