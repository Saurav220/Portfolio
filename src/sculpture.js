import * as T from 'three'
import { createFluid } from './igloo-fluid.js'
import motion from './igloo-motion.glsl?raw'

const count = 150000
const size = Math.ceil(Math.sqrt(count))
const cube = 0.65
const uniform = (value) => ({ value })

// Match the 64³ RGBA volume format used by Igloo. RGB stores the outward
// gradient, alpha encodes signed distance from the extruded logo surface.
export async function volume([name]) {
  const n = 64
  const file = await fetch('/social/' + name.toLowerCase() + '.volume')
  const stream = file.body.pipeThrough(new DecompressionStream('gzip'))
  const data = new Uint8Array(await new Response(stream).arrayBuffer())
  const texture = new T.Data3DTexture(data, n, n, n)
  texture.minFilter = texture.magFilter = T.LinearFilter
  texture.needsUpdate = true
  return texture
}

function seed(origin) {
  const values = new Float32Array(size * size * 4)
  for (let i = 0; i < values.length; i++)
    values[i] =
      origin && i % 4 !== 3 ? (Math.random() - 0.5) * cube : Math.random()
  const texture = new T.DataTexture(
    values,
    size,
    size,
    T.RGBAFormat,
    T.FloatType,
  )
  texture.needsUpdate = true
  return texture
}

// Seed inside the volume so the first frame already has the logo silhouette.
function seedLogo(volume, scale) {
  const {data, width} = volume.image
  const interior = []
  for (let i = 0; i < data.length / 4; i++) {
    if (data[i * 4 + 3] < 127) interior.push(i)
  }
  const values = new Float32Array(size * size * 4)
  const step = cube / (width * scale)
  for (let i = 0; i < values.length; i += 4) {
    const cell = interior[Math.floor(Math.random() * interior.length)]
    values[i] = (cell % width + Math.random() - width / 2) * step
    values[i + 1] = (Math.floor(cell / width) % width + Math.random() - width / 2) * step
    values[i + 2] = (Math.floor(cell / (width * width)) + Math.random() - width / 2) * step
    values[i + 3] = 0.5
  }
  const texture = new T.DataTexture(values, size, size, T.RGBAFormat, T.FloatType)
  texture.needsUpdate = true
  return texture
}

export function create(canvas, profiles, volumes, current, onFirstFrame) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true })
  if (!renderer.extensions.has('EXT_color_buffer_float'))
    throw Error('Float render targets unavailable')
  const fluid = createFluid(renderer)
  const camera = new T.PerspectiveCamera(38, 1, 0.01, 10)
  camera.position.z = 1.54
  camera.updateMatrixWorld()
  const origin = seed(true)
  const zero = new T.DataTexture(
    new Float32Array(size * size * 4),
    size,
    size,
    T.RGBAFormat,
    T.FloatType,
  )
  zero.needsUpdate = true
  const initialScale = profiles[current][0] === 'X' ? 1.3 : 1.25
  const initialLogo = seedLogo(volumes[current], initialScale)
  const u = {
    randomness: uniform(seed(false)),
    tTexture1: uniform(initialLogo),
    tTexture2: uniform(zero),
    tOrig: uniform(origin),
    tVel: fluid.velUniform,
    tVolume: uniform(volumes[current]),
    uModelMatrix: uniform(new T.Matrix4()),
    uViewMatrix: uniform(camera.matrixWorldInverse),
    uProjMatrix: uniform(camera.projectionMatrix),
    uCubeSize: uniform(cube),
    uRotation: uniform(0),
    uVolumeScale: uniform(initialScale),
    uLightPos: uniform(new T.Vector3(-0.75, 1, -0.1)),
    uAdditionalNoise: uniform(0),
    uShowNoise: uniform(0),
    uInteractForce: uniform(1),
    time: uniform(0),
    dtRatio: uniform(1),
    dark: uniform(0),
    resolution: uniform(new T.Vector2()),
  }
  const solve = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: u,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'void main(){gl_Position=vec4(position,1.);}',
      fragmentShader: motion,
    }),
  )
  solve.frustumCulled = false
  const buffers = [0, 1].map(
    () =>
      new T.WebGLRenderTarget(size, size, {
        count: 2,
        type: T.FloatType,
        depthBuffer: false,
        minFilter: T.NearestFilter,
        magFilter: T.NearestFilter,
      }),
  )
  const geometry = new T.BufferGeometry()
  geometry.setAttribute(
    'position',
    new T.BufferAttribute(new Float32Array(count * 3), 3),
  )
  const points = new T.Points(
    geometry,
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      vertexShader: `
      uniform sampler2D tTexture1,tTexture2;
      uniform vec2 resolution;
      varying float shadow,speed;
      void main(){
        ivec2 uv = ivec2(gl_VertexID % ${size}, gl_VertexID / ${size});
        vec4 p = texelFetch(tTexture1,uv,0);
        shadow = p.w;
        speed = texelFetch(tTexture2,uv,0).w;
        vec4 v = modelViewMatrix * vec4(p.xyz,1.);
        gl_Position = projectionMatrix*v;
        gl_PointSize = 5.5/length(v.xyz)*(resolution.y/1300.);
      }`,
      fragmentShader: `
      varying float shadow,speed;
      uniform vec3 uLightPos;
      uniform float dark;
      void main(){
        vec2 uv=2.*gl_PointCoord-1.;
        if(length(uv)>1.) discard;
        vec3 n=vec3(uv,sqrt(1.-dot(uv,uv)));
        n.y=1.-n.y;
        float light=max(0.,dot(normalize(uLightPos*vec3(-1.,1.,-1.)),normalize(n)));
        vec3 color=mix(vec3(.133,.169,.259),vec3(.741,.776,.831),sqrt(light*shadow));
        color+=dark*vec3(.31,.34,.36);
        color=mix(color,vec3(.94,.985,1.),pow(clamp((speed-.003)/.002,0.,1.),2.));
        gl_FragColor=vec4(color,.5+.5*pow(clamp((.007-speed)/.005,0.,1.),2.));
      }`,
    }),
  )
  points.frustumCulled = false
  let frame,
    last,
    transition = 1,
    write = 0
  let painted = false
  function draw(now) {
    frame = requestAnimationFrame(draw)
    if (now - last < 15) return
    const delta = Math.max(0, Math.min(33.33, now - last))
    last = now
    const width = Math.min(
      900,
      Math.round(canvas.clientWidth * Math.min(1.5, devicePixelRatio)),
    )
    if (width !== canvas.width || width !== canvas.height)
      renderer.setSize(width, width, false)
    u.resolution.value.set(width, width)
    u.dark.value = Number(document.documentElement.dataset.theme === 'dark')
    u.time.value += delta * 0.001
    u.dtRatio.value = delta * 0.06
    u.uRotation.value -= delta * 0.00075
    transition = Math.min(1, transition + delta / 500)
    u.uAdditionalNoise.value =
      transition < 0.5 ? 1 - 4 * transition ** 3 : 4 * (1 - transition) ** 3
    fluid._update(now / 1000, delta, 1)
    const target = buffers[write]
    renderer.setRenderTarget(target)
    renderer.render(solve, camera)
    u.tTexture1.value = target.textures[0]
    u.tTexture2.value = target.textures[1]
    write = 1 - write
    renderer.setRenderTarget(null)
    renderer.render(points, camera)
    if (!painted) {
      painted = true
      initialLogo.dispose()
      onFirstFrame()
    }
  }
  return {
    display(active, current) {
      cancelAnimationFrame(frame)
      if (!active) return
      u.tVolume.value = volumes[current]
      last = performance.now() - 17
      frame = requestAnimationFrame(draw)
    },
    move(event) {
      const rect = canvas.getBoundingClientRect()
      fluid.points[0].position.set(
        (event.clientX - rect.left) / rect.width,
        1 - (event.clientY - rect.top) / rect.height,
      )
    },
    scatter(next) {
      u.tVolume.value = volumes[next]
      u.uVolumeScale.value = profiles[next][0] === 'X' ? 1.3 : 1.25
      u.uRotation.value = Math.PI * 1.5
      transition = 0
    },
  }
}
