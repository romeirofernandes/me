// Height-field water on the GPU. Two float textures hold height (r) and
// velocity (g); each step every pixel moves towards the average of its
// neighbours, which is enough to make rings spread, bounce and fade.
const VERT = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() { v_uv = a_pos * 0.5 + 0.5; gl_Position = vec4(a_pos, 0.0, 1.0); }`;

const DROP = `#version 300 es
precision highp float;
uniform sampler2D u_state;
uniform vec2 u_center;
uniform vec2 u_aspect;
uniform float u_radius;
uniform float u_strength;
in vec2 v_uv;
out vec4 o;
void main() {
  vec4 s = texture(u_state, v_uv);
  float d = length((u_center - v_uv) * u_aspect) / u_radius;
  float drop = 0.5 - cos(max(0.0, 1.0 - d) * 3.14159265) * 0.5;
  s.r -= drop * u_strength;
  o = s;
}`;

// Distance in css pixels from the page's rounded edge (negative inside it).
const SHEET = `
float sheetSdf(vec2 sp) {
  if (u_sheet.z <= u_sheet.x) return 1e4;
  vec2 c = (u_sheet.xy + u_sheet.zw) * 0.5;
  vec2 hs = (u_sheet.zw - u_sheet.xy) * 0.5;
  vec2 q = abs(sp - c) - hs + u_rad;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - u_rad;
}`;

const UPDATE = `#version 300 es
precision highp float;
uniform sampler2D u_state;
uniform vec2 u_delta;
uniform float u_damping;
uniform vec4 u_sheet;
uniform vec2 u_res;
uniform float u_rad;
in vec2 v_uv;
out vec4 o;
${SHEET}
void main() {
  // the ring of stones round the page is a wall: rings hit it and bounce back
  if (sheetSdf(vec2(v_uv.x, 1.0 - v_uv.y) * u_res) < 8.0) { o = vec4(0.0); return; }
  vec4 s = texture(u_state, v_uv);
  float avg = (
    texture(u_state, v_uv - vec2(u_delta.x, 0.0)).r +
    texture(u_state, v_uv + vec2(u_delta.x, 0.0)).r +
    texture(u_state, v_uv - vec2(0.0, u_delta.y)).r +
    texture(u_state, v_uv + vec2(0.0, u_delta.y)).r) * 0.25;
  s.g += (avg - s.r) * 2.0;
  s.g *= u_damping;
  s.r += s.g;
  s.r *= 0.9992;
  // a soft sponge along the screen's edges soaks rings up as they arrive,
  // as if the pond carried on past the screen, so they never bounce back
  vec2 edge = min(v_uv, 1.0 - v_uv) / u_delta;
  float soak = 1.0 - clamp(min(edge.x, edge.y) / 32.0, 0.0, 1.0);
  float keep = 1.0 - 0.07 * soak * soak;
  s.r *= keep;
  s.g *= keep;
  o = s;
}`;

// Shared by both passes: noise, and the slope of the water at a point.
const COMMON = `
uniform sampler2D u_state;
uniform vec2 u_delta;
uniform vec2 u_aspect;
uniform float u_time;
uniform float u_dark;
uniform vec4 u_sheet;
uniform vec2 u_res;
uniform float u_rad;
in vec2 v_uv;
out vec4 o;
${SHEET}

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    v += a * noise(p);
    p = p * 2.03 + 7.1;
    a *= 0.5;
  }
  return v / 0.875;
}

vec2 hash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453);
}

// the surface is never quite still: a few small travelling waves, as a slope
vec2 breeze(vec2 p, float t) {
  vec2 g = vec2(0.0);
  g += vec2(0.8, 0.6) * cos(dot(p, vec2(0.8, 0.6)) * 38.0 + t * 1.9) * 0.0016;
  g += vec2(-0.5, 0.85) * cos(dot(p, vec2(-0.5, 0.85)) * 53.0 + t * 2.4) * 0.0011;
  g += vec2(0.95, -0.3) * cos(dot(p, vec2(0.95, -0.3)) * 71.0 + t * 2.9) * 0.0008;
  g += (vec2(noise(p * 14.0 + t * 0.4), noise(p * 14.0 - t * 0.35 + 9.0)) - 0.5) * 0.0024;
  return g;
}

// slope of the ripples, sampled a little wider than one cell so it stays
// smooth when the low-res simulation is stretched over the screen
vec2 ripples(vec2 uv) {
  vec2 dx = vec2(u_delta.x * 1.5, 0.0);
  vec2 dy = vec2(0.0, u_delta.y * 1.5);
  float hl = texture(u_state, uv - dx).r + texture(u_state, uv - dx * 0.5 + dy * 0.5).r;
  float hr = texture(u_state, uv + dx).r + texture(u_state, uv + dx * 0.5 - dy * 0.5).r;
  float hd = texture(u_state, uv - dy).r + texture(u_state, uv - dy * 0.5 - dx * 0.5).r;
  float hu = texture(u_state, uv + dy).r + texture(u_state, uv + dy * 0.5 + dx * 0.5).r;
  vec2 grad = vec2(hr - hl, hu - hd) * 0.33;
  return grad / (1.0 + length(grad) * 6.0);
}
`;

// Pass one, at half resolution: everything about the sunlight, which is
// soft enough not to need every pixel. r = caustic net, g = light shafts,
// b = sky reflection, a = how sunny this patch of water is.
const LIGHT = `#version 300 es
precision highp float;
${COMMON}

// Sunlight through a wavy surface lands as a net of bright lines around dim
// rounded cells: the edges of a slowly drifting cellular pattern.
float cells(vec2 p, float t) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float f1 = 8.0;
  float f2 = 8.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 c = vec2(float(x), float(y));
      vec2 h = hash2(i + c);
      vec2 pt = c + 0.5 + 0.42 * sin(t * (0.6 + h * 0.5) + 6.2831 * h) - f;
      float d = dot(pt, pt);
      if (d < f1) { f2 = f1; f1 = d; }
      else if (d < f2) { f2 = d; }
    }
  }
  return sqrt(f2) - sqrt(f1);
}

void main() {
  vec2 p = v_uv * u_aspect;
  float t = u_time;
  vec2 g = ripples(v_uv) + breeze(p, t);

  vec2 cp = (v_uv + g * 0.6) * u_aspect * 8.0;
  float ct = t * 0.7;
  float sunny = fbm(cp * 0.22 + t * 0.03);
  vec2 warp = vec2(fbm(cp * 0.35 + t * 0.05), fbm(cp * 0.35 - t * 0.04 + 5.2)) - 0.5;
  cp += warp * 1.4;
  float e = cells(cp, ct);
  float e2 = cells(cp * 1.03 + 0.07, ct + 0.15); // a shifted copy softens the lines like real light
  float c = (exp(-e * 8.0) * 0.55 + exp(-e2 * 11.0) * 0.3 + exp(-e * 3.2) * 0.22) * (0.5 + 0.9 * sunny);
  c = clamp(pow(c, 1.4) * 1.25, 0.0, 1.3);

  // shafts of light slanting through the water from the top left
  vec2 dir = normalize(vec2(0.82, -0.57));
  float across = dot(p, vec2(-dir.y, dir.x));
  float along = dot(p, dir);
  float shafts = pow(0.5 + 0.5 * sin(across * 9.0 + t * 0.15 + noise(vec2(across * 3.0, t * 0.05)) * 3.0), 6.0);
  shafts += pow(0.5 + 0.5 * sin(across * 15.0 - t * 0.11 + 2.0), 10.0) * 0.6;
  shafts *= smoothstep(1.6, -0.2, along) * (0.6 + 0.4 * noise(vec2(across * 4.0, along * 0.5 - t * 0.04)));

  float sky = smoothstep(0.45, 0.85, fbm(p * 1.2 + vec2(t * 0.015, -t * 0.01)));
  o = vec4(c / 1.3, clamp(shafts * 0.5, 0.0, 1.0), sky, sunny);
}`;

// Pass two, every pixel. The pond is built up from the bottom: the floor
// (blurred and fogged by how deep the water is there), the shadows of
// everything above it, the deep fish, a haze of water and drifting motes,
// the fish near the top, lily pads on the surface, and the surface itself.
const RENDER = `#version 300 es
precision highp float;
${COMMON}
uniform sampler2D u_floor;
uniform sampler2D u_fish;     // fish just under the surface, and the lily pads
uniform sampler2D u_fishDeep; // fish down near the bottom
uniform sampler2D u_light;
uniform float u_grain; // screen pixels per css pixel, so the sand is the same size everywhere

// specks of silt hanging in the water, one layer of them at a given depth
float motes(vec2 p, float cells, float size, vec2 drift, float t, float seed) {
  vec2 q = p * cells + drift * t;
  vec2 i = floor(q);
  vec2 f = fract(q);
  vec2 h = hash2(i + seed);
  float on = step(0.72, hash(i * 1.37 + seed));
  vec2 at = 0.2 + 0.6 * h + 0.12 * sin(t * (0.3 + h.yx * 0.4) + h * 6.28);
  float twinkle = 0.6 + 0.4 * sin(t * (0.8 + h.x) + h.y * 6.28);
  return on * twinkle * smoothstep(size, size * 0.2, length(f - at));
}

void main() {
  vec2 p = v_uv * u_aspect;
  float t = u_time;
  vec2 sp = vec2(v_uv.x, 1.0 - v_uv.y) * u_res; // css pixels, from the top left
  vec2 g = ripples(v_uv) + breeze(p, t);
  vec4 L = texture(u_light, v_uv);
  float c = L.r * 1.3;

  // how deep the water is here: a shallow shelf of sand round the stones
  // that drops away into deep water, and slow rolling hollows across the bed
  float sd = sheetSdf(sp);
  float shelf = smoothstep(24.0, 170.0, sd);
  float depth = clamp(0.12 + shelf * 0.62 + (fbm(p * 1.4 + vec2(3.0, 7.0)) - 0.5) * 0.7, 0.0, 1.0);

  vec3 fog = mix(vec3(0.004, 0.24, 0.27), vec3(0.003, 0.045, 0.05), u_dark);
  vec3 sun = vec3(1.0, 0.97, 0.85);

  // the floor: bent more and softer the deeper it lies
  vec3 col = texture(u_floor, v_uv + g * (0.03 + depth * 0.05), depth * 2.2).rgb;
  // sand catches more light in the shallows
  col *= mix(1.3, 0.84, depth);
  col += mix(vec3(0.07, 0.06, 0.02), vec3(0.015, 0.015, 0.005), u_dark) * (1.0 - depth) * (1.0 - depth);

  // sunlight on the floor: sharp nets in the shallows, faint and broad when deep
  float reach = 1.0 - depth * 0.62;
  col *= mix(1.0, mix(0.8, 1.06, clamp(c, 0.0, 1.0)), reach);
  col += vec3(0.9, 1.0, 0.96) * c * mix(0.42, 0.16, u_dark) * (0.75 + L.a * 0.35) * reach;

  // shadows on the floor. The higher something is, the further its shadow
  // falls and the softer it gets; and the deeper the water, the further still
  vec2 fuv = vec2(v_uv.x, 1.0 - v_uv.y) + vec2(g.x, -g.y) * 0.035;
  vec2 fall = vec2(1.0, 1.35) / u_res * (0.55 + depth * 0.9);
  float shade = texture(u_fishDeep, fuv - fall * 6.0, 1.4).a * 0.4;
  shade += texture(u_fish, fuv - fall * 19.0, 2.6).a * 0.42;
  // the page itself floats on the stones and throws a wide soft shadow
  float page = 1.0 - smoothstep(-30.0, 46.0, sheetSdf(sp - vec2(16.0, 24.0) * (0.6 + depth)));
  shade += page * 0.3;
  // and the water darkens where it laps into the gaps between the stones
  shade += (1.0 - smoothstep(8.0, 26.0, sd)) * 0.2;
  col *= 1.0 - min(shade, 0.75);

  // sand grain, on the floor only
  vec2 fc = gl_FragCoord.xy / u_grain;
  float sand = hash(floor(fc / 1.4)) * 0.65 + hash(floor(fc / 3.1) + 31.0) * 0.35 - 0.5;
  col *= 1.0 + sand * mix(0.38, 0.24, u_dark) * (1.0 - depth * 0.5);

  // water between the floor and the eye: deeper means more of it
  col = mix(col, fog, depth * depth * mix(0.62, 0.5, u_dark));

  // the deep fish: out of focus, cooled and dimmed by the water above them
  vec4 deep = texture(u_fishDeep, fuv + vec2(g.x, -g.y) * 0.01, 1.1);
  if (deep.a > 0.002) {
    vec3 dc = deep.rgb / deep.a;
    dc = mix(dc, vec3(dot(dc, vec3(0.3, 0.55, 0.15))), 0.25);
    dc = mix(dc, fog * 1.25, mix(0.42, 0.5, u_dark));
    dc *= 0.92 + c * 0.12;
    col = mix(col, dc, deep.a * 0.92);
  }

  // shafts of light through the water, in front of the deep fish
  col += sun * L.g * 2.0 * mix(0.07, 0.03, u_dark);
  // silt: a far layer, small and dim, and a near one, bigger and softer
  float far = motes(p, 70.0, 0.1, vec2(0.25, -0.12), t, 3.0);
  col += mix(vec3(0.85, 0.97, 0.92), vec3(0.4, 0.58, 0.55), u_dark) * far * mix(0.09, 0.06, u_dark);

  // the fish near the top: sharp, true colours, the light net running over their backs
  vec4 fish = texture(u_fish, fuv);
  if (fish.a > 0.002) {
    vec3 fc2 = fish.rgb / fish.a;
    fc2 *= 0.94 + c * mix(0.22, 0.12, u_dark);
    fc2 = mix(fc2, fog * 1.4, 0.08);
    col = mix(col, fc2, fish.a);
  }
  float near = motes(p + g * 0.4, 22.0, 0.16, vec2(-0.35, 0.2), t, 9.0);
  col += mix(vec3(0.9, 1.0, 0.95), vec3(0.45, 0.62, 0.6), u_dark) * near * mix(0.07, 0.05, u_dark);

  // the surface itself: light catching the slopes, and sky reflected in it
  vec3 n = normalize(vec3(-g * 34.0, 1.0));
  vec3 l = normalize(vec3(-0.55, 0.75, 0.9));
  vec3 hv = normalize(l + vec3(0.0, 0.0, 1.0));
  float spec = pow(max(dot(n, hv), 0.0), 24.0);
  col += smoothstep(0.15, 1.0, spec) * mix(0.3, 0.16, u_dark);
  // deep water mirrors more of the sky than the bright shallows do
  col = mix(col, mix(vec3(0.86, 0.98, 0.96), vec3(0.16, 0.3, 0.3), u_dark), L.b * mix(0.06, 0.035, u_dark) * (0.6 + depth * 0.8));
  col *= 1.0 + dot(n.xy, vec2(-0.55, 0.75)) * 0.3;

  // sun glitter: tiny sharp sparkles where little wavelets catch the sun
  vec2 gp = p * 420.0;
  float tw = noise(gp + vec2(t * 3.0, -t * 2.1)) * noise(gp * 0.61 - vec2(t * 1.7, t * 2.6));
  col += sun * smoothstep(0.68, 0.86, tw) * smoothstep(0.55, 0.85, L.a) * (0.4 + spec * 3.0) * mix(0.55, 0.25, u_dark);

  // a faint film grain on top, like the water's been photographed
  col += (hash(gl_FragCoord.xy + floor(t * 12.0) * 17.0) - 0.5) * mix(0.03, 0.025, u_dark);

  vec2 e = v_uv - 0.5;
  col *= 1.0 - dot(e, e) * mix(0.35, 0.6, u_dark);
  o = vec4(col, 1.0);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}

function program(gl, frag) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, VERT));
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, frag));
  gl.bindAttribLocation(p, 0, "a_pos");
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const uniforms = {};
  const count = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const { name } = gl.getActiveUniform(p, i);
    uniforms[name] = gl.getUniformLocation(p, name);
  }
  return { p, u: uniforms };
}

function texture(gl, filter) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}

function target(gl, w, h) {
  const tex = texture(gl, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { tex, fb, w, h };
}

export function createWater(canvas) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: "high-performance" });
  if (!gl || !gl.getExtension("EXT_color_buffer_float")) return null;
  gl.getExtension("OES_texture_float_linear");
  // which GPU this is, roughly: drawn in software, a laptop's built-in Intel
  // chip, or something that copes. Lets the pond start light on weak ones
  // instead of finding out by stuttering.
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  const gpu = /swiftshader|llvmpipe|software|basic render/i.test(name) ? "soft" : /intel/i.test(name) && !/\barc\b/i.test(name) ? "weak" : "ok";

  const drop = program(gl, DROP);
  const update = program(gl, UPDATE);
  const light = program(gl, LIGHT);
  const render = program(gl, RENDER);

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  // mipmapped, so the shader can blur them cheaply by sampling a level down
  const floorTex = texture(gl, gl.LINEAR_MIPMAP_LINEAR);
  const fishTex = [texture(gl, gl.LINEAR_MIPMAP_LINEAR), texture(gl, gl.LINEAR_MIPMAP_LINEAR)];
  const fishSize = [[0, 0], [0, 0]];
  let sheet = [0, 0, 0, 0];
  let css = [1, 1];
  let lightTarget = null;
  let states = [];
  let simW = 1;
  let simH = 1;
  let current = 0;

  function makeStates(w, h) {
    for (const s of states) {
      gl.deleteTexture(s.tex);
      gl.deleteFramebuffer(s.fb);
    }
    states = [0, 1].map(() => {
      const tex = texture(gl, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      return { tex, fb };
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    simW = w;
    simH = h;
  }

  function pass(prog, set) {
    const src = states[current];
    const dst = states[1 - current];
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb);
    gl.viewport(0, 0, simW, simH);
    gl.useProgram(prog.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, src.tex);
    gl.uniform1i(prog.u.u_state, 0);
    set(prog.u);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    current = 1 - current;
  }

  function sheetUniforms(u) {
    gl.uniform4f(u.u_sheet, ...sheet);
    gl.uniform2f(u.u_res, css[0], css[1]);
    gl.uniform1f(u.u_rad, 18);
  }

  function shared(prog, w, h, time, dark) {
    gl.useProgram(prog.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, states[current].tex);
    gl.uniform1i(prog.u.u_state, 0);
    gl.uniform2f(prog.u.u_delta, 1 / simW, 1 / simH);
    gl.uniform2f(prog.u.u_aspect, w / h, 1);
    gl.uniform1f(prog.u.u_time, time);
    gl.uniform1f(prog.u.u_dark, dark ? 1 : 0);
    sheetUniforms(prog.u);
  }

  return {
    gpu,
    resize(w, h, sw, sh, lw, lh) {
      canvas.width = w;
      canvas.height = h;
      makeStates(sw, sh);
      if (lightTarget) {
        gl.deleteTexture(lightTarget.tex);
        gl.deleteFramebuffer(lightTarget.fb);
      }
      lightTarget = target(gl, lw, lh);
    },
    // x, y in 0..1 from the top left; positive strength pushes the water down
    drop(x, y, radius, strength) {
      pass(drop, (u) => {
        gl.uniform2f(u.u_center, x, 1 - y);
        gl.uniform2f(u.u_aspect, simW / simH, 1);
        gl.uniform1f(u.u_radius, radius);
        gl.uniform1f(u.u_strength, strength);
      });
    },
    step() {
      pass(update, (u) => {
        gl.uniform2f(u.u_delta, 1 / simW, 1 / simH);
        gl.uniform1f(u.u_damping, 0.975); // rings die out within a couple of hundred pixels
        sheetUniforms(u);
      });
    },
    // the page's box in css pixels (or null), and the screen's css size
    setSheet(rect, w, h) {
      sheet = rect ? [rect.left, rect.top, rect.right, rect.bottom] : [0, 0, 0, 0];
      css = [w, h];
    },
    setFloor(source) {
      gl.bindTexture(gl.TEXTURE_2D, floorTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D);
    },
    // the whole fish layer, refilled in place unless its size changed.
    // Rows stay top-down (flipping on upload is slow); the shader flips.
    // layer 0 is near the surface, layer 1 near the bottom
    setFish(layer, source) {
      gl.bindTexture(gl.TEXTURE_2D, fishTex[layer]);
      const size = fishSize[layer];
      // premultiplied, so the blurred levels don't grow dark fringes
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      if (size[0] !== source.width || size[1] !== source.height) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        fishSize[layer] = [source.width, source.height];
      } else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    },
    // or just the patches round each fish, where whole uploads are slow
    patchFish(layer, x, y, pixels) {
      gl.bindTexture(gl.TEXTURE_2D, fishTex[layer]);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    },
    render(time, dark) {
      // the sunlight, at half resolution
      gl.bindFramebuffer(gl.FRAMEBUFFER, lightTarget.fb);
      gl.viewport(0, 0, lightTarget.w, lightTarget.h);
      shared(light, lightTarget.w, lightTarget.h, time, dark);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      shared(render, canvas.width, canvas.height, time, dark);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, floorTex);
      gl.uniform1i(render.u.u_floor, 1);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, fishTex[0]);
      if (fishSize[0][0]) gl.generateMipmap(gl.TEXTURE_2D);
      gl.uniform1i(render.u.u_fish, 2);
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, fishTex[1]);
      if (fishSize[1][0]) gl.generateMipmap(gl.TEXTURE_2D);
      gl.uniform1i(render.u.u_fishDeep, 4);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, lightTarget.tex);
      gl.uniform1i(render.u.u_light, 3);
      gl.uniform1f(render.u.u_grain, canvas.width / (canvas.clientWidth || canvas.width));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    // free everything but keep the context: React may mount the same canvas again
    destroy() {
      for (const s of states) {
        gl.deleteTexture(s.tex);
        gl.deleteFramebuffer(s.fb);
      }
      states = [];
      if (lightTarget) {
        gl.deleteTexture(lightTarget.tex);
        gl.deleteFramebuffer(lightTarget.fb);
      }
      for (const t of [floorTex, ...fishTex]) gl.deleteTexture(t);
      for (const { p } of [drop, update, light, render]) gl.deleteProgram(p);
      gl.deleteBuffer(quad);
    },
  };
}
