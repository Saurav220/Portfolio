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
let failed = false
let painted = false
let sculpture, pointer
const volumes = []
const modules = () => import('./sculpture.js')
function loadVolume(index) {
  volumes[index] ??= modules().then(module => module.volume(profiles[index])).catch(error => {
    volumes[index] = undefined
    throw error
  })
  return volumes[index]
}
function refresh() {
  const active = visible && !failed && !reduced.matches && !document.hidden
  if (!reduced.matches && !document.hidden && !loading) {
    loading = true
    const initial = current
    Promise.all([modules(), loadVolume(initial)])
      .then(([module, volume]) => {
        if (reduced.matches || document.hidden) {
          loading = false
          return
        }
        return module.create(canvas, profiles[initial][0], volume, () => {
          painted = true
          updateLayers()
        })
      })
      .then((result) => {
        if (!result) return
        sculpture = result
        refresh()
        if (current !== initial) showProfile(current)
        for (const index of profiles.keys()) loadVolume(index).catch(() => {})
        if (
          visible &&
          !reduced.matches &&
          link.matches(':hover') &&
          matchMedia('(hover: hover)').matches
        ) {
          if (pointer) sculpture.move(pointer)
        }
      })
      .catch(error => {
        failed = true
        updateLayers()
        console.warn('Using static social logos', error)
      })
  }
  updateLayers()
  sculpture?.display(active, !painted && !reduced.matches && !document.hidden)
}
function updateLayers() {
  canvas.hidden = !sculpture || reduced.matches || failed
  still.hidden = !failed && !reduced.matches
  canvas.classList.toggle('awaiting-frame', !painted)
}
scene.querySelectorAll('button').forEach((button, i) => {
  button.onclick = () => {
    current = (current + (i ? 1 : -1) + profiles.length) % profiles.length
    const [name, url] = profiles[current]
    link.href = url
    link.querySelector('span').textContent = name
    still.src = '/social/' + name.toLowerCase() + '.svg'
    if (sculpture) showProfile(current)
  }
})
async function showProfile(index) {
  try {
    const volume = await loadVolume(index)
    if (current !== index) return
    failed = false
    sculpture.scatter(profiles[index][0], volume)
    refresh()
  } catch {
    if (current !== index) return
    failed = true
    refresh()
  }
}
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
document.addEventListener('visibilitychange',refresh)

refresh()

