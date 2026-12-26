import { touchPreview } from './touch-preview.js'
import('./room.js')
import('./planets.js')
import './orbit.js'
import './footer-scene.js'
import { createPortraitTurn } from './portrait-turn.js'

const root = document.documentElement
const header = document.querySelector('.masthead')
const menuButton = document.querySelector('.menu')
const themeButton = document.querySelector('.theme')
const navLinks = Array.from(document.querySelectorAll('.navigation a'))
const sections = navLinks.map(link => document.querySelector(link.hash))
const mobile = matchMedia('(max-width: 760px)')
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')

function updateTheme(dark) {
  root.dataset.theme = dark ? 'dark' : 'light'
  themeButton.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme')
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--paper').trim()
}
updateTheme(root.dataset.theme === 'dark')
themeButton.addEventListener('click', () => {
  updateTheme(root.dataset.theme !== 'dark')
  try { localStorage.setItem('saurav-theme', root.dataset.theme) } catch { /* Storage is optional. */ }
})

function setMenu(open) {
  header.classList.toggle('open', open)
  menuButton.setAttribute('aria-expanded', String(open))
  menuButton.setAttribute('aria-label', open ? 'Close menu' : 'Open menu')
  if (open) navLinks[0].focus({ preventScroll: true })
}

menuButton.addEventListener('click', () => setMenu(!header.classList.contains('open')))
mobile.addEventListener('change', () => setMenu(false))
document.addEventListener('click', event => {
  if (header.classList.contains('open') && !menuButton.contains(event.target)) setMenu(false)
})
document.addEventListener('focusin', event => {
  if (header.classList.contains('open') && !header.contains(event.target)) setMenu(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('open')) {
    setMenu(false)
    menuButton.focus()
  }
})

const clock = document.querySelector('.local-time')
const noidaTime = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: true,
})
function setClock() {
  const now = new Date()
  clock.dateTime = now.toISOString()
  clock.textContent = noidaTime.format(now) + ' IST'
}
setClock()
setInterval(setClock, 10000)
document.querySelector('#year').textContent = new Date().getFullYear()

const portrait = document.querySelector('.portrait')
const portraitHit = portrait.querySelector('.portrait-hit')
const portraitToggle = document.querySelector('.portrait-toggle')
const helmetLayer = portrait.querySelector('.portrait-helmet')
const helmetImage = helmetLayer.querySelector('img')
const portraitTurn = createPortraitTurn(portrait, reduceMotion)

const hero = portrait.closest('.hero')
function aimPortrait(event) {
  const frame = portrait.getBoundingClientRect()
  portraitTurn.aim(event.clientX / innerWidth, (event.clientY-frame.top)/frame.height,
    (event.clientX-frame.left)/frame.width)
}
touchPreview(portraitHit, aimPortrait, () => portraitTurn.reset())
hero.addEventListener('pointermove', event => {
  if (event.pointerType === 'mouse') aimPortrait(event)
})
hero.addEventListener('pointerleave', () => portraitTurn.reset())
portraitHit.hidden = false

helmetImage.decode().then(() => {

  portrait.toggleAttribute('data-helmet-ready', true)
  portraitToggle.addEventListener('click', () => {
    const pressed = portraitToggle.getAttribute('aria-pressed') === 'true'
    portraitTurn.lock(!pressed)
    portrait.querySelector('.portrait-media').setAttribute('aria-label', pressed ? 'Portrait of Saurav Pratihasta' : 'Astronaut in a white spacesuit with Earth reflected in the visor')
    portraitToggle.setAttribute('aria-pressed', String(!pressed))
  })
  portraitHit.addEventListener('click', () => portraitToggle.click())
  portraitToggle.hidden = false
}).catch(() => { /* Keep the standard portrait when its alternate fails to load. */ })

let lastY = 0
let active = -1
let queued = false

function syncViewport() {
  queued = false
  const y = Math.max(0, window.scrollY)
  const positions = sections.map(section => section.getBoundingClientRect().top)
  const current = positions.findLastIndex(top => top <= innerHeight * .32)
  if (current !== active) {
    navLinks[active]?.removeAttribute('aria-current')
    navLinks[current]?.setAttribute('aria-current', 'location')
    active = current
  }

  const atAnchor = sections[current]?.matches(':target') &&
    Math.abs(positions[current] - (mobile.matches ? 64 : 72)) < 2
  if (Math.abs(y - lastY) > 5 || y < 10 || atAnchor) {
    const hide = y > 115 && y > lastY && !atAnchor && !header.classList.contains('open')
    header.classList.toggle('hidden', hide)
    lastY = y
  }
  header.classList.toggle('pinned', y > 32)

}
function requestSync() {
  if (!queued) requestAnimationFrame(syncViewport)
  queued = true
}
syncViewport()
window.addEventListener('scroll', requestSync, { passive: true })
window.addEventListener('resize', requestSync)
reduceMotion.addEventListener('change', requestSync)
document.fonts.ready.then(requestSync)

// Keep native dialog focus trapping, Escape dismissal and focus restoration.
for (const button of document.querySelectorAll('[data-dialog]')) {
  const dialog = document.getElementById(button.dataset.dialog)
  button.addEventListener('click', () => {
    dialog.showModal()
    dialog.scrollTop = 0
    if (dialog.id === 'agent') loadProfile(dialog)
    if (dialog.id === 'share') loadQR(dialog)
  })
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close())
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return
    const bounds = dialog.getBoundingClientRect()
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close()
  })
}

async function loadProfile(dialog) {
  const text = dialog.querySelector('pre')
  text.textContent = 'Loading profile…'
  try {
    const response = await fetch('/profile.md')
    if (!response.ok) throw new Error()
    text.textContent = await response.text()
    text.scrollTop = 0
  } catch {
    text.textContent = 'The text profile is unavailable. Please try the download below.'
  }
}

async function loadQR(dialog) {
  const url = new URL('/', window.location.href).href
  const canvas = dialog.querySelector('canvas')
  dialog.querySelector('.share-url').textContent = url
  dialog.querySelector('[data-copy]').dataset.copy = url
  const error = dialog.querySelector('.qr-error')
  error.hidden = true
  try {
    const { default: QRCode } = await import('qrcode')
    await QRCode.toCanvas(canvas, url, { width: 240, margin: 3 })
    canvas.hidden = false
  } catch {
    canvas.hidden = true
    error.hidden = false
  }
}

for (const button of document.querySelectorAll('[data-copy]')) {
  const dialog = button.closest('dialog')
  const notice = document.querySelector('.notice')
  let reset
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy)
      if (dialog) button.textContent = 'Copied!'
      else notice.textContent = 'Email copied'
    } catch {
      // Text selection works on HTTP previews without the Clipboard API.
      const address = dialog ? dialog.querySelector('.share-url') : document.querySelector('.email a')
      const selection = getSelection()
      selection.selectAllChildren(address)
      if (dialog) button.textContent = 'Link selected'
      else notice.textContent = 'Email selected'
    }
    clearTimeout(reset)
    reset = setTimeout(() => {
      if (dialog) button.textContent = 'Copy link'
      else notice.textContent = ''
    }, 2100)
  })
}

// Fetch only when the reader asks for activity. Never show invented data.
const github = document.querySelector('#github-contributions')
const graph = github.querySelector('.heatmap')
const caption = github.querySelector('.graph-caption')
let loading = false
github.addEventListener('toggle', async () => {
  if (!github.open || graph.childElementCount || loading) return
  loading = true
  caption.textContent = 'Loading activity…'
  try {
    const response = await fetch('https://github-contributions-api.jogruber.de/v4/saurav220?y=last', {
      signal: AbortSignal.timeout(7500),
    })
    if (!response.ok) throw new Error()
    const { contributions } = await response.json()
    if (!Array.isArray(contributions) || contributions.length === 0) throw new Error()
    const cells = document.createDocumentFragment()
    let total = 0
    for (const { date, level, count } of contributions) {
      const cell = document.createElement('span')
      if (!cells.firstChild) cell.style.gridRowStart = new Date(date).getUTCDay() + 1
      cell.style.setProperty('--level', 25 * level + '%')
      cell.title = count + (count === 1 ? ' contribution on ' : ' contributions on ') + date
      cells.appendChild(cell)
      total += count
    }
    graph.replaceChildren(cells)
    caption.textContent = total.toLocaleString() + ' contributions in the last year'
  } catch {
    caption.textContent = 'See my GitHub profile for recent activity.'
  } finally {
    loading = false
  }
})




import { countVisit } from './visits.js'

async function showVisits() {
  const key = location.hostname === 'portfolio-62s2.onrender.com'
    ? 'saurav220-portfolio-62s2-visits'
    : import.meta.env.VITE_VISIT_KEY
  if (!key) return
  const record = () => countVisit('https://countapi.mileshilliard.com/api/v1', key, localStorage)
  const count = await (navigator.locks ? navigator.locks.request(key, record) : record())
  document.querySelector('#visits').textContent =
    count.toLocaleString('en-US') + (count === 1 ? ' visit' : ' visits')
}
showVisits().catch(() => { /* Leave the count hidden when storage or the API is unavailable. */ })

document.querySelector('#print-resume').addEventListener('click', () => window.print())
