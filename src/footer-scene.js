const scene = document.querySelector('.footer-scene')
const layers = Array.from(scene.querySelectorAll('.footer-crowd'), canvas => ({
  canvas,
  context: canvas.getContext('2d'),
}))
const [backLayer, frontLayer] = layers
const control = scene.querySelector('.footer-scene-control')
const label = control.querySelector('span')
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)')

// Every sprite faces right in source art, with pixel rectangles around each figure.
const sheets = [
  {
    url: '/footer-crowd-angled.webp',
    rectangles: [
      [31, 19, 352, 413], [495, 19, 342, 413], [915, 22, 369, 410], [1364, 22, 354, 410],
      [36, 460, 367, 414], [491, 466, 350, 408], [909, 460, 365, 414], [1372, 466, 336, 408],
    ],
  },
  {
    url: '/footer-crowd-angled-2.webp',
    rectangles: [
      [47, 22, 351, 412], [461, 7, 368, 427], [936, 23, 342, 411], [1364, 16, 347, 418],
      [56, 469, 320, 409], [460, 459, 359, 419], [904, 466, 373, 412], [1363, 460, 344, 418],
    ],
  },
]

// Draw each row in its own direction, with enough overscan for the widest sprite.
const rows = [
  { layer: backLayer, top: .20, size: .53, gap: .32, direction: 1, speed: 54 },
  { layer: backLayer, top: .34, size: .59, gap: .38, direction: -1, speed: 64 },
  { layer: frontLayer, top: .53, size: .69, gap: .46, direction: 1, speed: 78 },
]

let sprites = []
let groups = []
let width = 0
let height = 0
let playing = !motionPreference.matches
let visible = false
let frame = 0
let lastTime = 0
let elapsed = 0

function layoutCrowd() {
  return rows.map((row, rowIndex) => {
    const spacing = height * row.gap
    const people = sprites.map((_, column) => {
      const phase = rowIndex * 2.71 + column * 1.93
      const sprite = sprites[(column * 5 + rowIndex * 3) % sprites.length]
      const [, , spriteWidth, spriteHeight] = sprite.rect
      const drawHeight = height * row.size * (.98 + Math.cos(phase * 1.2) * .13)
      return {
        sprite, drawHeight, phase,
        drawWidth: drawHeight * spriteWidth / spriteHeight,
        top: height * (row.top + Math.sin(phase * 1.6) * .042),
      }
    })
    return { row, people, spacing, phaseOffset: rowIndex * .37 }
  })
}

function paint() {
  if (!sprites.length || !width || !height) return
  for (const { context } of layers) context.clearRect(0, 0, width, height)
  for (const { row, people, spacing, phaseOffset } of groups) {
    const { context } = row.layer
    // Move an infinite strip. Recycle figures only after they clear the viewport.
    const travel = elapsed * row.speed / spacing + phaseOffset
    const first = Math.floor(travel)
    for (let i = -1; i <= Math.ceil(width / spacing) + 1; i++) {
      const index = (first - i) % people.length
      const { sprite, drawWidth, drawHeight, top, phase } = people[(index + people.length) % people.length]
      const position = (i + travel - first) * spacing
      const centerX = row.direction === 1 ? position : width - position
      if (centerX + drawWidth / 2 < 0 || centerX - drawWidth / 2 > width) continue
      const bob = Math.sin(elapsed * 6.4 + phase) * drawHeight * .012
      context.save()
      context.translate(centerX, top + bob)
      context.scale(row.direction, 1)
      context.drawImage(sprite.image, ...sprite.rect, -drawWidth / 2, 0, drawWidth, drawHeight)
      context.restore()
    }
  }
}

function tick(now) {
  if (lastTime) elapsed += (now - lastTime) / 1000
  lastTime = now
  paint()
  frame = requestAnimationFrame(tick)
}

function syncPlayback() {
  const isAnimating = playing && visible && !document.hidden && sprites.length > 0

  if (isAnimating) {
    if (!frame) frame = requestAnimationFrame(tick)
  } else {
    cancelAnimationFrame(frame)
    frame = 0
    lastTime = 0
  }

  scene.classList.toggle('is-animating', isAnimating)
  scene.classList.toggle('is-paused', !playing)
  label.textContent = playing ? 'Pause crowd' : 'Play crowd'
}

function resize() {
  const bounds = scene.getBoundingClientRect()
  const density = Math.min(devicePixelRatio || 1, 2)
  width = bounds.width
  height = bounds.height
  if (!sprites.length) return
  for (const { canvas, context } of layers) {
    canvas.width = Math.round(width * density)
    canvas.height = Math.round(height * density)
    context.setTransform(density, 0, 0, density, 0, 0)
  }
  groups = layoutCrowd()
  paint()
}

async function loadCrowd() {
  const results = await Promise.allSettled(sheets.map(async ({ url, rectangles }) => {
    const image = new Image()
    image.fetchPriority = "low"
    image.src = url
    await image.decode()
    return rectangles.map(rect => ({ image, rect }))
  }))
  sprites = results.flatMap(result => result.status === 'fulfilled' ? result.value : [])
  if (sprites.length) {
    control.hidden = false
    resize()
    syncPlayback()
  }
}

if (layers.every(layer => layer.context)) {
  const viewportObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    syncPlayback()
  })
  loadCrowd()
  viewportObserver.observe(scene)
  new ResizeObserver(resize).observe(scene)
  document.addEventListener('visibilitychange', syncPlayback)

  control.addEventListener('click', () => {
    playing = !playing
    syncPlayback()
  })

  motionPreference.addEventListener('change', () => {
    playing = !motionPreference.matches
    syncPlayback()
  })
}
