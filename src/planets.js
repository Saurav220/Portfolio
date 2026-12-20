import { touchPreview } from './touch-preview.js'
import { afterScroll } from './scroll.js'
import * as T from 'three'

const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const sphere = new T.SphereGeometry(1, 96, 64)
const loader = new T.TextureLoader()
const settings = {
  mars: { tilt: -0.24, period: 56, radius: 0.81 },
  saturn: { tilt: 0.51, period: 42, radius: 0.61 },
  neptune: { tilt: 0.29, period: 68, radius: 0.81 },
}

// A double-sided annulus lets the far arc pass behind the globe as it tilts.
function rings() {
  const mesh = new T.Mesh(
    new T.RingGeometry(1.15, 2.03, 192),
    new T.ShaderMaterial({
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      vertexShader: `
      varying vec2 plane;
      void main(){
        plane = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 plane;
      void main(){
        float r = length(plane);
        float grain = .07*sin(r*299.)+.055*sin(r*116.)+.035*sin(r*470.);
        float gap = smoothstep(.012,.038,abs(r-1.74));
        float band = smoothstep(1.14,1.45,r)*(1.-smoothstep(1.72,1.91,r));
        float shadow = smoothstep(-1.45,-.35,plane.x);
        vec3 color = mix(vec3(.39,.42,.49),vec3(.97,.88,.73),.34+.56*band);
        color *= (.72+.28*shadow+grain);
        gl_FragColor = vec4(color, (.54+.44*band+grain)*gap*smoothstep(1.15,1.32,r));
      }`,
    }),
  )
  mesh.rotation.x = -Math.PI / 2
  return mesh
}

async function mount(host) {
  const name = host.querySelector('img').src.split('/').pop().split('.')[0]
  const { tilt, period, radius } = settings[name]
  const texture = await loader.loadAsync('/work/' + name + '-map.webp')
  texture.wrapS = T.RepeatWrapping
  texture.colorSpace = T.SRGBColorSpace
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-4 / 3, 4 / 3, 1, -1, 0.1, 20)
  camera.position.z = 5
  const pivot = new T.Group()
  const axis = new T.Group()
  axis.rotation.z = tilt
  axis.rotation.x = name === 'saturn' ? 0.33 : 0.12
  const world = new T.Mesh(
    sphere,
    new T.MeshStandardMaterial({
      map: texture,
      roughness: 0.86,
      bumpMap: name === 'mars' ? texture : null,
      bumpScale: 0.025,
    }),
  )
  world.rotation.y = -Math.PI / 2
  axis.add(world)
  if (name === 'saturn') axis.add(rings())
  pivot.add(axis)
  const sun = new T.DirectionalLight(0xfff5ea, 3.9)
  sun.position.set(4, 4, 3)
  const rim = new T.DirectionalLight(0x90caff, 3.6)
  rim.position.set(-2, 1, -4)
  scene.add(pivot, sun, rim, new T.HemisphereLight(0xe7f2ff, 0x768ebd, 0.54))

  const target = new T.Vector3()
  const follow = new T.Vector3()
  function tiltToward(event) {
    const rect = host.getBoundingClientRect()
    target.set(
      (2 * (event.clientX - rect.left)) / rect.width - 1,
      (2 * (event.clientY - rect.top)) / rect.height - 1,
      1,
    )
  }
  touchPreview(host, tiltToward, () => target.setScalar(0), host.closest('button'))
  host.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse') tiltToward(event)
  })
  for (const event of ['pointerleave', 'pointercancel'])
    host.addEventListener(event, () => target.setScalar(0))

  return {
    host,
    scene,
    camera,
    target,
    update(dt) {
      follow.lerp(target, 1 - Math.exp(-7 * dt))
      pivot.rotation.set(follow.y * 0.31, follow.x * 0.53, -follow.x * 0.08)
      pivot.scale.setScalar(radius * (1 + 0.085 * follow.z))
      world.rotation.y += ((2 * Math.PI * dt) / period) * (1 + 1.8 * follow.z)
    },
  }
}

// Draw all three views into one transparent layer aligned to the layout.
// Cache the rectangles on resize, so animation never has to measure the page.
const gallery = document.querySelector('.gallery')
let visible = false,
  loading = false,
  renderer,
  worlds,
  frame,
  last
function layout() {
  const box = gallery.getBoundingClientRect()
  renderer.setPixelRatio(
    Math.min(1.5, devicePixelRatio, 2100 / Math.max(box.width, box.height)),
  )
  renderer.setSize(box.width, box.height, false)
  for (const world of worlds) {
    const r = world.host.getBoundingClientRect()
    world.viewport = [
      r.left - box.left,
      box.bottom - r.bottom,
      r.width,
      r.height,
    ]
  }
}
function render(now) {
  frame = requestAnimationFrame(render)
  const interacting = worlds.some((w) => w.target.z)
  if (now - last < (interacting ? 15 : 32)) return
  const dt = Math.min(0.1, (now - last) / 1000)
  last = now
  renderer.clear()
  for (const world of worlds) {
    world.update(dt)
    renderer.setViewport(...world.viewport)
    renderer.render(world.scene, world.camera)
  }
  gallery.classList.add('has-planets')
}
async function refresh() {
  cancelAnimationFrame(frame)
  gallery.classList.toggle('motion-off',reduced.matches)
  if (!visible || reduced.matches || document.hidden || loading) return
  if (!renderer) {
    loading = true
    try {
      worlds = await Promise.all(
        Array.from(gallery.querySelectorAll('.project-image'), mount),
      )
      await afterScroll()
      if (!visible || reduced.matches || document.hidden) return
      renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
      renderer.autoClear = false
      const canvas = renderer.domElement
      canvas.style.removeProperty('display')
      canvas.className = 'planets'
      canvas.setAttribute('aria-hidden', 'true')
      canvas.addEventListener('webglcontextlost', () => {
        cancelAnimationFrame(frame)
        gallery.classList.remove('has-planets')
      })
      canvas.addEventListener('webglcontextrestored', refresh)
      await Promise.all(worlds.map(w=>renderer.compileAsync(w.scene,w.camera)))
      if(!canvas.isConnected) gallery.append(canvas)
      layout()
      const observer = new ResizeObserver(layout)
      observer.observe(gallery)
      for (const w of worlds) observer.observe(w.host)
    } catch (error) {
      console.warn('Using static planets', error)
      return
    } finally {
      loading = false
    }
    return refresh()
  }
  if (renderer.getContext().isContextLost()) return
  last = performance.now() - 35
  frame = requestAnimationFrame(render)
}
new IntersectionObserver(
  ([entry]) => {
    visible = entry.isIntersecting
    refresh()
  },
  { rootMargin: '100px' },
).observe(gallery)
reduced.addEventListener('change', refresh)
document.addEventListener('visibilitychange', refresh)
