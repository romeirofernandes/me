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

const UPDATE = `#version 300 es
precision highp float;
uniform sampler2D u_state;
uniform vec2 u_delta;
uniform float u_damping;
in vec2 v_uv;
out vec4 o;
void main() {
  vec4 s = texture(u_state, v_uv);
  float avg = (
    texture(u_state, v_uv - vec2(u_delta.x, 0.0)).r +
    texture(u_state, v_uv + vec2(u_delta.x, 0.0)).r +
    texture(u_state, v_uv - vec2(0.0, u_delta.y)).r +
    texture(u_state, v_uv + vec2(0.0, u_delta.y)).r) * 0.25;
  s.g += (avg - s.r) * 2.0;
  s.g *= u_damping;
  s.r += s.g;
  s.r *= 0.998;
  o = s;
}`;

const RENDER = `#version 300 es
precision highp float;
uniform sampler2D u_state;
uniform sampler2D u_floor;
uniform sampler2D u_fish;
uniform vec2 u_delta;
uniform vec2 u_aspect;
uniform float u_time;
uniform float u_dark;
in vec2 v_uv;
out vec4 o;

// Tileable caustic pattern (after Dave Hoskins' water caustics).
float caustic(vec2 uv, float t) {
  const float TAU = 6.28318530718;
  vec2 p = mod(uv * TAU, TAU) - 250.0;
  vec2 i = p;
  float c = 1.0;
  float inten = 0.005;
  for (int n = 0; n < 5; n++) {
    float tt = t * (1.0 - 3.5 / float(n + 1));
    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten)));
  }
  c /= 5.0;
  c = 1.17 - pow(c, 1.4);
  return pow(abs(c), 8.0);
}

void main() {
  // sample the slope a little wider than one cell so it stays smooth when
  // the low-res simulation is stretched over the screen
  vec2 dx = vec2(u_delta.x * 1.5, 0.0);
  vec2 dy = vec2(0.0, u_delta.y * 1.5);
  float hl = texture(u_state, v_uv - dx).r + texture(u_state, v_uv - dx * 0.5 + dy * 0.5).r;
  float hr = texture(u_state, v_uv + dx).r + texture(u_state, v_uv + dx * 0.5 - dy * 0.5).r;
  float hd = texture(u_state, v_uv - dy).r + texture(u_state, v_uv - dy * 0.5 - dx * 0.5).r;
  float hu = texture(u_state, v_uv + dy).r + texture(u_state, v_uv + dy * 0.5 + dx * 0.5).r;
  vec2 grad = vec2(hr - hl, hu - hd) * 0.33;
  grad = grad / (1.0 + length(grad) * 6.0);

  vec2 uv = v_uv + grad * 0.05;
  vec3 floorc = texture(u_floor, uv).rgb;
  // fish swim between the floor and the surface, so they bend a bit less
  vec4 fish = texture(u_fish, v_uv + grad * 0.035);
  vec3 col = mix(floorc, mix(fish.rgb, floorc, 0.14), fish.a);

  float t = u_time * 0.35;
  vec2 cuv = (v_uv + grad * 0.12) * u_aspect * 1.6;
  float c = caustic(cuv, t) * 0.6 + caustic(cuv * 1.7 + 3.1, t * 1.3) * 0.4;
  col += vec3(0.75, 0.95, 0.9) * c * mix(0.22, 0.07, u_dark) * (1.0 - fish.a * 0.35);

  // light catching the slopes of the ripples
  vec3 n = normalize(vec3(-grad.x * 34.0, -grad.y * 34.0, 1.0));
  vec3 l = normalize(vec3(-0.6, 0.8, 1.0));
  vec3 hv = normalize(l + vec3(0.0, 0.0, 1.0));
  float spec = pow(max(dot(n, hv), 0.0), 24.0);
  col += smoothstep(0.15, 1.0, spec) * mix(0.32, 0.18, u_dark);
  col *= 1.0 + dot(n.xy, vec2(-0.6, 0.8)) * 0.25;

  // a touch darker towards the edges of the screen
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

export function createWater(canvas) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, premultipliedAlpha: false });
  if (!gl || !gl.getExtension("EXT_color_buffer_float")) return null;
  gl.getExtension("OES_texture_float_linear");

  const drop = program(gl, DROP);
  const update = program(gl, UPDATE);
  const render = program(gl, RENDER);

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const floorTex = texture(gl, gl.LINEAR);
  const fishTex = texture(gl, gl.LINEAR);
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

  function upload(tex, source) {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  }

  return {
    resize(w, h, sw, sh) {
      canvas.width = w;
      canvas.height = h;
      makeStates(sw, sh);
    },
    // x, y in 0..1 from the top left
    drop(x, y, radius, strength) {
      const aspect = [simW / simH, 1];
      pass(drop, (u) => {
        gl.uniform2f(u.u_center, x, 1 - y);
        gl.uniform2f(u.u_aspect, aspect[0], aspect[1]);
        gl.uniform1f(u.u_radius, radius);
        gl.uniform1f(u.u_strength, strength);
      });
    },
    step() {
      pass(update, (u) => {
        gl.uniform2f(u.u_delta, 1 / simW, 1 / simH);
        gl.uniform1f(u.u_damping, 0.988);
      });
    },
    setFloor(source) {
      upload(floorTex, source);
    },
    setFish(source) {
      upload(fishTex, source);
    },
    render(time, dark) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(render.p);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, states[current].tex);
      gl.uniform1i(render.u.u_state, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, floorTex);
      gl.uniform1i(render.u.u_floor, 1);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, fishTex);
      gl.uniform1i(render.u.u_fish, 2);
      gl.uniform2f(render.u.u_delta, 1 / simW, 1 / simH);
      gl.uniform2f(render.u.u_aspect, canvas.width / canvas.height, 1);
      gl.uniform1f(render.u.u_time, time);
      gl.uniform1f(render.u.u_dark, dark ? 1 : 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    // free everything but keep the context: React may mount the same canvas again
    destroy() {
      for (const s of states) {
        gl.deleteTexture(s.tex);
        gl.deleteFramebuffer(s.fb);
      }
      states = [];
      for (const t of [floorTex, fishTex]) gl.deleteTexture(t);
      for (const { p } of [drop, update, render]) gl.deleteProgram(p);
      gl.deleteBuffer(quad);
    },
  };
}
