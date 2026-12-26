import { scrolling } from './scroll.js'
import * as T from 'three'
import fragmentShader from './igloo-room.glsl?raw'

// One light room behind all sections. The foreground remains ordinary scrolling HTML.
async function mountRoom() {
  const canvas = document.querySelector('.light-room')
  const dots = await new T.TextureLoader().loadAsync('/igloo-dots.png')
  dots.wrapS = dots.wrapT = T.RepeatWrapping
  const renderer = new T.WebGLRenderer({ canvas })
  const camera = new T.PerspectiveCamera(30, 1, 0.1, 150)
  camera.position.set(0, -9.83, -1.5)
  camera.lookAt(0, -9.81, 0)
  const uniforms = {
    uColor1: { value: new T.Color('#6a717d') },
    uColor2: { value: new T.Color('#e1e6f1') },
    tDotPattern: { value: dots },
    resolution: { value: new T.Vector2() },
    time: { value: 0 },
  }
  const room = new T.Mesh(
    new T.SphereGeometry(100, 32, 32),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      fragmentShader,
      vertexShader: `
      varying vec2 vUv;
      varying vec3 vPos;
      void main(){
        vUv=uv;
        vPos=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    }),
  )
  room.position.y = -12.15
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let frame, last = 0
  function paint(now) {
    if (!reduced.matches) frame = requestAnimationFrame(paint)
    if (last && (now - last < 1000 / 30 - 1 || scrolling())) return
    uniforms.time.value += Math.min(100, now - last) / 1000
    last = now
    renderer.render(room, camera)
  }
  function resize() {
    cancelAnimationFrame(frame)
    const scale = Math.min(1, 960 / Math.max(canvas.clientWidth, canvas.clientHeight))
    const w = Math.round(canvas.clientWidth * scale),
      h = Math.round(canvas.clientHeight * scale)
    if (!w || !h) return
    renderer.setSize(w, h, false)
    uniforms.resolution.value.set(w, h)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    last = 0
    paint(performance.now())
  }
  new ResizeObserver(resize).observe(canvas)
  reduced.addEventListener('change', resize)
}
mountRoom().catch((error) => console.warn('Using static room lighting', error))
