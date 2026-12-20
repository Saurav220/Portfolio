// Let the browser handle vertical scrolling and pinch zoom. A horizontal
// drag previews the same effects as hovering, without activating the link.
export function touchPreview(surface, move, reset, action = surface) {
  let start, dragging = false
  surface.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' || !event.isPrimary) return
    start = event
    dragging = false
  })
  surface.addEventListener('pointermove', event => {
    if (event.pointerId !== start?.pointerId) return
    if (!dragging) {
      const dx = Math.abs(event.clientX - start.clientX)
      const dy = Math.abs(event.clientY - start.clientY)
      if (dx < 8 || dx <= dy) return
      dragging = true
      move(start)
    }
    move(event)
  })
  function end(event) {
    if (event.pointerId !== start?.pointerId) return
    start = null
    if (dragging) reset()
  }
  surface.addEventListener('pointerup', end)
  surface.addEventListener('pointercancel', end)
  action.addEventListener('click', event => {
    if (!dragging || !event.detail || event.pointerType === 'mouse') return
    event.preventDefault()
    event.stopImmediatePropagation()
    dragging = false
  }, true)
}
