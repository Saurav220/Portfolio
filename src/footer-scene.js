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

const waveBreak = 2

// Depth sets the drawing order. Stagger the entrances to loosen the edges of each wave.
const rows = [
  { layer: backLayer, top: .20, size: .53, gap: .32, direction: 1, delay: 0 },
  { layer: backLayer, top: .34, size: .59, gap: .38, direction: -1, delay: .4 },
  { layer: frontLayer, top: .53, size: .69, gap: .46, direction: 1, delay: .2 },
]

let sprites = []
let groups = []
let currentWave = -1
let width = 0
let height = 0
let playing = !motionPreference.matches
let visible = false
let loading = false
let frame = 0
let lastTime = 0
let waveDuration = 0
let elapsed = 0

function setWaveDuration(duration) {
  if (waveDuration === duration) return
  if (waveDuration === 0) {
    // Start partway through the first wave so the crowd is visible immediately.
    elapsed = duration * .48
  } else {
    const previousCycle = waveDuration + waveBreak
    const wave = Math.floor(elapsed / previousCycle)
    const time = elapsed % previousCycle
    const newTime = time < waveDuration
      ? time * duration / waveDuration
      : duration + (time - waveDuration)
    elapsed = wave * (duration + waveBreak) + newTime
  }
  waveDuration = duration
}

function layoutCrowd(wave) {
  return rows.map((row, rowIndex) => {
    const spacing = height * row.gap
    const count = Math.max(3, Math.ceil(width / spacing) + 1)
    const people = Array.from({ length: count }, (_, column) => {
      const phase = rowIndex * 2.71 + column * 1.93
      const sprite = sprites[((column * rows.length + rowIndex) * 5 + wave * 7) % sprites.length]
      const [, , spriteWidth, spriteHeight] = sprite.rect
      const drawHeight = height * row.size * (.98 + Math.cos(phase * 1.2) * .13)
      return {
        sprite,
        offset: column * spacing,
        drawHeight,
        drawWidth: drawHeight * spriteWidth / spriteHeight,
        top: height * (row.top + Math.sin(phase * 1.6) * .042),
        phase,
      }
    })
    const first = people[0]
    const last = people.at(-1)
    // Start with the first figure outside one edge and finish with the last figure outside the other.
    const start = -first.drawWidth / 2
    const end = width + last.offset + last.drawWidth / 2
    return { row, people, start, distance: end - start }
  })
}

function paint() {
  if (!sprites.length || width === 0 || height === 0) return

  for (const { context } of layers) context.clearRect(0, 0, width, height)
  const cycleDuration = waveDuration + waveBreak
  const waveTime = elapsed % cycleDuration
  if (waveTime >= waveDuration) return

  const wave = Math.floor(elapsed / cycleDuration)
  if (wave !== currentWave) {
    groups = layoutCrowd(wave)
    currentWave = wave
  }

  for (const { row, people, start, distance } of groups) {
    if (waveTime < row.delay) continue
    const { context } = row.layer
    const leadingEdge = start + distance * (waveTime - row.delay) / (waveDuration - row.delay)

    for (const { sprite, offset, drawWidth, drawHeight, top, phase } of people) {
      const position = leadingEdge - offset
      const centerX = row.direction === 1 ? position : width - position
      const left = centerX - drawWidth / 2
      if (left + drawWidth < 0 || left > width) continue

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
  if (width > 0) setWaveDuration(12 + width / 36)
  for (const { canvas, context } of layers) {
    canvas.width = Math.round(width * density)
    canvas.height = Math.round(height * density)
    context.setTransform(density, 0, 0, density, 0, 0)
  }
  currentWave = -1
  paint()
}

async function loadCrowd() {
  loading = true
  const results = await Promise.allSettled(sheets.map(async ({ url, rectangles }) => {
    const image = new Image()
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
    if (visible && !loading) loadCrowd()
    syncPlayback()
  })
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
