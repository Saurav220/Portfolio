import { touchPreview } from './touch-preview.js'
const scene = document.querySelector('.orbit')
const link = scene.querySelector('a')
const canvas = scene.querySelector('canvas')
const still = scene.querySelector('img')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const profiles = [
  ['GitHub', link.href],
  ['LinkedIn', 'https://www.linkedin.com/in/saurav-pratihast/'],
  ['X', 'https://x.com/PratihastSaurav'],
]
let current = 0
let visible = false
let loading = false
let near = false
let painted = false
let sculpture, pointer
function refresh() {
  const active = visible && !reduced.matches && !document.hidden
  if (near && !reduced.matches && !document.hidden && !loading) {
    loading = true
    import('./sculpture.js')
      .then(async module => {
        const volumes = await Promise.all(profiles.map(module.volume))
        if (reduced.matches || document.hidden) {
          loading = false
          return
        }
        return module.create(canvas, profiles, volumes, current, () => {
          painted = true
          updateLayers()
        })
      })
      .then((result) => {
        if (!result) return
        sculpture = result
        refresh()
        if (
          visible &&
          !reduced.matches &&
          link.matches(':hover') &&
          matchMedia('(hover: hover)').matches
        ) {
          if (pointer) sculpture.move(pointer)
        }
      })
      .catch((error) => console.warn('Using static social logos', error))
  }
  updateLayers()
  sculpture?.display(active, current)
}
function updateLayers() {
  canvas.hidden = !sculpture || reduced.matches
  still.hidden = painted && !reduced.matches
  canvas.classList.toggle('awaiting-frame', !painted)
}
scene.querySelectorAll('button').forEach((button, i) => {
  button.onclick = () => {
    current = (current + (i ? 1 : -1) + profiles.length) % profiles.length
    const [name, url] = profiles[current]
    link.href = url
    link.querySelector('span').textContent = name
    still.src = '/social/' + name.toLowerCase() + '.svg'
    sculpture?.scatter(current)
  }
})
function interact(event) {
  if (reduced.matches) return
  pointer = event
  sculpture?.move(event)
}
touchPreview(link, interact, () => { pointer = null })
function hover(event) {
  if (event.pointerType === 'mouse') interact(event)
}
scene.addEventListener('pointerenter', hover)
scene.addEventListener('pointermove', hover)
scene.addEventListener('pointerleave', () => {
  pointer = null
})
reduced.addEventListener('change', refresh)
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting
  refresh()
}, {rootMargin:'160px'}).observe(link)
new IntersectionObserver(([entry]) => {
  near = entry.isIntersecting
  refresh()
}, {rootMargin:'1100px'}).observe(link)
document.addEventListener('visibilitychange',refresh)
