// GPU dye and momentum, stored in top-left screen UV order. Reading row zero
// of the framebuffer at v=0 keeps it aligned with the top of the plate.
// RG decodes as (sample.rg * 255.0 - 128.0) / 160.0 in screen heights/s.
// B is suspended dye, A is fresh heat. Both are normalized.
const vertex = `#version 300 es
out vec2 uv;
void main() {
  uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
}`

const fragment = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D previous;
uniform vec2 start, end, drift;
uniform float aspect, time, dt, pressing;
in vec2 uv;
out vec4 frag;

vec2 velocity(vec4 f) { return (f.rg * 255.0 - 128.0) / 160.0; }

// Perpendicular gradient of a sinusoidal stream function.
vec2 eddy(vec2 p) {
  return vec2(sin(p.x) * cos(p.y), -cos(p.x) * sin(p.y));
}

void main() {
  vec2 scale = vec2(aspect, 1.0);
  vec2 p = uv * scale;
  vec2 current = drift + .098 * eddy(p * 19.0 + time * vec2(1.3, -.84))
                       + .056 * eddy(p * 42.0 - time * vec2(.87, 1.7));

  // Midpoint backtrace. Carry both dye and momentum with the moving fluid.
  // The background current also transports the thin leading edge of a puff.
  vec2 v0 = velocity(texture(previous, uv));
  vec2 halfUV = uv - .5 * dt * (v0 + current * .45) / scale;
  vec2 source = uv - dt * (velocity(texture(previous, halfUV)) + current * .45) / scale;
  vec4 old = texture(previous, source);
  if (any(lessThan(source, vec2(0.0))) || any(greaterThan(source, vec2(1.0)))) {
    old = vec4(128.0 / 255.0, 128.0 / 255.0, 0.0, 0.0);
  }

  // A small linear tail prevents 8-bit rounding from trapping weak residues.
  vec2 dye = max(vec2(0.0), old.ba * exp(-dt * vec2(1.05, 3.5)) - dt * .15);
  vec2 v = mix(velocity(old), current * smoothstep(.0, .35, dye.x), 1.0 - exp(-3.2 * dt));
  v -= clamp(v, vec2(-.22 * dt), vec2(.22 * dt));

  if (pressing > .5) {
    // Deposit along the entire swept segment, including on a slow display.
    vec2 move = (end - start) * scale;
    vec2 offset = p - start * scale;
    vec2 local = offset - move * clamp(dot(offset, move) / max(dot(move, move), 1e-7), 0.0, 1.0);
    float travel = length(move);
    float speed = travel / dt;
    local /= .062 + .018 * min(speed, 1.0);
    float weight = exp(-dot(local, local));
    float dose = dt * 20.0 + travel * 6.0;
    vec2 twist = vec2(-local.y, local.x) * .36;
    vec2 push = (move / dt) * min(.64, .55 / max(speed, .001));
    vec2 impulse = push + twist + current * .75;
    v = mix(v, impulse, 1.0 - exp(-dose * weight));
    dye = 1.0 - (1.0 - dye) * exp(-dose * vec2(weight, weight * weight * 1.6));
  }

  v *= min(1.0, .76 / max(length(v), .001));
  frag = vec4((v * 160.0 + 128.0) / 255.0, dye);
}`

export function createFlow(gl) {
  const program = gl.createProgram()
  const textures = [], targets = []
  const idle = new Float32Array([128 / 255, 128 / 255, 0, 0])
  const width = 224, height = 176
  let front = 0, tick, lastPress, lastShot, lastAspect, px, py, held = false

  function finish() {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.activeTexture(gl.TEXTURE0)
  }

  function dispose() {
    finish()
    for (const f of targets) gl.deleteFramebuffer(f)
    for (const t of textures) gl.deleteTexture(t)
    gl.deleteProgram(program)
  }

  function reset() {
    gl.disable(gl.RASTERIZER_DISCARD)
    gl.disable(gl.DITHER)
    for (const f of targets) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, f)
      gl.clearBufferfv(gl.COLOR, 0, idle)
    }
    front = 0
    tick = lastPress = undefined
    held = false
    finish()
  }

  const loc = {}
  try {
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) + gl.getAttachedShaders(program)
        .map(s => gl.getShaderInfoLog(s)).join(' '))
    }
    for (const key of ['previous','start','end','drift','aspect','time','dt','pressing']) {
      loc[key] = gl.getUniformLocation(program, key)
    }
    gl.activeTexture(gl.TEXTURE0)
    for (let i = 0; i < 2; i++) {
      const tex = gl.createTexture()
      const fb = gl.createFramebuffer()
      textures.push(tex)
      targets.push(fb)
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, width, height)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        throw new Error('Incomplete flow target')
      }
    }
    gl.bindTexture(gl.TEXTURE_2D, null)
    reset()
  } catch (error) {
    dispose()
    throw error
  }

  function bind(unit) {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindSampler(unit, null)
    gl.bindTexture(gl.TEXTURE_2D, textures[front])
    finish()
  }

  function update(t, x, y, down, aspect, shot) {
    finish()
    if (!Number.isFinite(t + x + y + aspect) || aspect <= 0) return reset()
    const u = .5 + .5 * Math.max(-1, Math.min(1, x))
    const v = .5 + .5 * Math.max(-1, Math.min(1, y))
    const elapsed = t - tick
    if (tick === undefined || elapsed < 0 || elapsed > .45 || shot !== lastShot ||
        Math.abs(aspect / lastAspect - 1) > .06) {
      if (lastPress !== undefined) reset()
      tick = t
      lastShot = shot
      lastAspect = aspect
      px = u
      py = v
      held = down
      return
    }
    if (!down) {
      held = false
      if (lastPress === undefined) { tick = t; return }
      if (t - lastPress > 3) return reset()
    }
    // Accumulate very short frames, so the decay survives 8-bit quantization.
    if (elapsed < .015) return
    const steps = Math.min(4, Math.ceil(elapsed * 30 - 1e-5))
    const dt = Math.min(elapsed / steps, .05)
    const ax = held ? px : u, ay = held ? py : v
    if (down) lastPress = t
    gl.disable(gl.RASTERIZER_DISCARD)
    gl.disable(gl.DITHER)
    gl.disable(gl.BLEND)
    gl.disable(gl.DEPTH_TEST)
    gl.disable(gl.STENCIL_TEST)
    gl.disable(gl.CULL_FACE)
    gl.bindVertexArray(null)
    gl.viewport(0, 0, width, height)
    gl.useProgram(program)
    gl.bindSampler(0, null)
    gl.uniform1i(loc.previous, 0)
    gl.uniform1f(loc.aspect, aspect)
    gl.uniform1f(loc.pressing, down ? 1 : 0)
    gl.uniform1f(loc.dt, dt)
    // Ash rises, water drifts, rain falls and sand moves downwind.
    if (shot === 0) gl.uniform2f(loc.drift, -.045, -.13)
    else if (shot === 1) gl.uniform2f(loc.drift, .033, -.046)
    else if (shot === 3) gl.uniform2f(loc.drift, -.044, .18)
    else gl.uniform2f(loc.drift, .14, -.022)
    for (let i = 0; i < steps; i++) {
      gl.uniform1f(loc.time, t - dt * (steps - 1 - i))
      gl.uniform2f(loc.start, ax + (u - ax) * i / steps, ay + (v - ay) * i / steps)
      gl.uniform2f(loc.end, ax + (u - ax) * (i + 1) / steps, ay + (v - ay) * (i + 1) / steps)
      gl.bindTexture(gl.TEXTURE_2D, textures[front])
      front ^= 1
      gl.bindFramebuffer(gl.FRAMEBUFFER, targets[front])
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    tick = t
    held = down
    px = u
    py = v
    gl.bindTexture(gl.TEXTURE_2D, null)
    finish()
  }

  return { update, bind, reset, dispose }
}
