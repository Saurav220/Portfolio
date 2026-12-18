import { createReveal } from './helmet-reveal.js'

const vertexSource = `
attribute vec2 position;
uniform vec2 textureOrigin;
uniform vec2 textureSize;
uniform vec2 turn;
uniform vec2 shape;
uniform vec2 neck;
varying vec2 uv;

void main() {
  vec2 pivot = vec2(shape.x, 242.0);
  vec2 relative = position - pivot;
  float across = relative.x / shape.y;
  // Lean from the neck. Keep facial landmarks together, with only a small
  // difference in travel between the bridge of the nose and the temples.
  float depth = 1.0 - smoothstep(.12, 1.15, abs(across));
  float roll = -turn.x * .009;
  mat2 rotation = mat2(cos(roll), sin(roll), -sin(roll), cos(roll));
  vec2 offset = rotation * relative - relative;
  offset += vec2(turn.x * (1.25 + 2.4 * depth), turn.y * (2.1 + .55 * depth));
  float hinge = 1.0 - smoothstep(neck.x, neck.y, position.y);
  hinge *= 1.0 - smoothstep(1.02, 1.38, abs(across));
  vec2 projected = position + offset * hinge;
  vec2 screen = projected / vec2(400.0, 400.0);
  gl_Position = vec4(screen.x * 2.0 - 1.0, 1.0 - screen.y * 2.0, 0.0, 1.0);
  uv = (position - textureOrigin) / textureSize;
}`

const fragmentSource = `
precision mediump float;
uniform sampler2D image;
uniform sampler2D field;
uniform float cutoff;
uniform vec3 fieldTransform;
varying vec2 uv;

void main() {
  if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) discard;
  gl_FragColor = texture2D(image, uv);
  if (cutoff > 0.0) {
    vec2 local = vec2(gl_FragCoord.x,1254.0-gl_FragCoord.y)/1254.0;
    local = fieldTransform.xy + local * fieldTransform.z;
    float density = texture2D(field, local).r;
    float coverage = smoothstep(cutoff, cutoff + .035, density);
#ifdef HELMET
    gl_FragColor *= coverage;
#else
    gl_FragColor *= 1.0 - coverage;
#endif
  }
}`

function compile(gl, type, source) {
  const shader = gl.createShader(type)
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader))
  return shader
}

function createMesh(gl, program) {
  // The grid covers the face, helmet and the transition at the neck.
  const columns = 44
  const rows = 48
  const vertices = []
  const indices = []
  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column <= columns; column++) {
      vertices.push(column * 400 / columns, row * 400 / rows)
      if (row === rows || column === columns) continue
      const corner = row * (columns + 1) + column
      const below = corner + columns + 1
      indices.push(corner, below, corner + 1, below, below + 1, corner + 1)
    }
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW)
  const position = gl.getAttribLocation(program, 'position')
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW)
  return indices.length
}

function createSurface(image, vertex, fragment) {
  const canvas = document.createElement('canvas')
  canvas.className = 'portrait-turn-canvas'
  canvas.width = 1254
  canvas.height = 1254
  const gl = canvas.getContext('webgl', { depth: false, powerPreference: 'low-power' })
  if (!gl) return null

  const program = gl.createProgram()
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vertex))
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragment))
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)

  gl.viewport(0, 0, canvas.width, canvas.height)

  canvas.addEventListener('webglcontextlost', () => {
    canvas.remove()
    image.classList.remove('portrait-turn-source')
  })

  function draw(count) {
    if (gl.isContextLost()) return
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0)
    if (!canvas.isConnected) {
      image.after(canvas)
      image.classList.add('portrait-turn-source')
    }
  }

  return { gl, program, draw }
}

function uploadTexture(gl, image) {
  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  return texture
}

function createLayer(image, helmet) {
  const surface = createSurface(image, vertexSource, helmet ? '#define HELMET\n' + fragmentSource : fragmentSource)
  if (!surface) return null
  const {gl, program, draw} = surface
  const count = createMesh(gl, program)
  const uniform = name => gl.getUniformLocation(program, name)
  gl.uniform2f(uniform('textureOrigin'), 0, 0)
  gl.uniform2f(uniform('textureSize'), 400, 400)
  gl.uniform2f(uniform('shape'), 196, helmet ? 85 : 66)
  gl.uniform2f(uniform('neck'), 207, 252)
  uploadTexture(gl, image)
  const turn = uniform('turn')
  const cutoff = uniform('cutoff')
  let allocated = false
  const transform = uniform("fieldTransform")
  gl.uniform3f(transform, 0, 0, 1)
  {
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,1,1,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,null)
    gl.uniform1i(uniform('field'), 1)
  }
  return (yaw, pitch, mask) => {
    {
      if (mask && helmet) {
        const frame = image.closest(".portrait").getBoundingClientRect()
        const layer = image.getBoundingClientRect()
        gl.uniform3f(transform, (layer.left-frame.left)/frame.width, (layer.top-frame.top)/frame.height, layer.width/frame.width)
      }
      gl.uniform1f(cutoff, mask?.cutoff ?? 0)
      if (mask) {
        if (!allocated) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, mask.width, mask.height, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, null)
          allocated = true
        }
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, mask.width, mask.height, gl.LUMINANCE, gl.UNSIGNED_BYTE, mask.pixels)
      }
    }
    gl.uniform2f(turn, yaw, pitch)
    draw(count)
  }
}

export function createPortraitTurn(portrait, reduceMotion) {
  const faceImage = portrait.querySelector('.portrait-face img')
  const helmetImage = portrait.querySelector('.portrait-helmet img')
  const reveal = createReveal()
  let locked = false
  let faceRequest
  let drawFace
  let drawHelmet
  let yaw = 0
  let pitch = 0
  let followX = 0, followY = 0
  let targetYaw = 0
  let targetPitch = 0
  let frame = 0
  let lastTime = 0

  function render(time) {
    const dt = lastTime ? Math.min(time - lastTime, 48) : 16
    const blend = 1 - Math.exp(-dt / 74)
    const moving = yaw !== targetYaw || pitch !== targetPitch || followX !== yaw || followY !== pitch
    lastTime = time
    followX += (targetYaw - followX) * blend
    followY += (targetPitch - followY) * blend
    yaw += (followX - yaw) * blend
    pitch += (followY - pitch) * blend
    const settled = Math.abs(targetYaw-yaw) + Math.abs(targetPitch-pitch) +
      Math.abs(followX-yaw) + Math.abs(followY-pitch) < .002
    if (settled) {
      followX = targetYaw
      followY = targetPitch
      yaw = targetYaw
      pitch = targetPitch
    }

    if (drawHelmet === undefined && helmetImage.complete && helmetImage.naturalWidth) {
      try { drawHelmet = createLayer(helmetImage,true) } catch { drawHelmet = null }
    }
    const preview = !locked && reveal.active(time) && !!drawHelmet
    const mask = preview ? reveal.update(time) : null
    if (moving || preview || portrait.hasAttribute('data-preview')) drawFace?.(yaw, pitch, mask)
    if (preview || locked) drawHelmet?.(yaw, pitch, mask)
    portrait.toggleAttribute('data-preview', preview)

    frame = settled && !preview ? 0 : requestAnimationFrame(render)
    if (!frame) lastTime = 0
  }

  function setTurn(nextYaw, nextPitch) {
    targetYaw = nextYaw
    targetPitch = nextPitch
    if (!frame && (yaw !== targetYaw || pitch !== targetPitch)) frame = requestAnimationFrame(render)
  }

  reduceMotion.addEventListener('change', () => {
    if (!reduceMotion.matches) return
    cancelAnimationFrame(frame)
    frame = lastTime = followX = followY = yaw = pitch = targetYaw = targetPitch = 0
    reveal.reset()
    portrait.removeAttribute('data-preview')
    drawFace?.(0, 0)
    drawHelmet?.(0, 0)
  })

  return {
    lock(value) {
      locked = value
      reveal.reset()
      portrait.removeAttribute('data-preview')
      drawFace?.(yaw, pitch)
      if (locked) drawHelmet?.(yaw, pitch)
    },
    aim(x, y, localX) {
      if (reduceMotion.matches) return
      if (!locked && helmetImage.naturalWidth) {
        reveal.stroke(localX, y, performance.now())
        if (!frame && reveal.active(performance.now())) frame = requestAnimationFrame(render)
      }
      if (!faceRequest) {
        faceRequest = faceImage.decode().then(() => {
          drawFace = createLayer(faceImage,false)
          drawFace?.(yaw, pitch)
        }).catch(error => console.warn('Portrait fallback', error))
      }
      const clamp = value => Math.max(-1, Math.min(1, value))
      setTurn(Math.tanh((x - .5) * 3.7), clamp((y - .36) / .36))
    },
    reset() { setTurn(0, 0) },
  }
}


