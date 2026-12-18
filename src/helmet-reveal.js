// One field covers the full portrait, including both shoulders.
const width = 192
const height = 192
const count = width * height

export function createReveal() {
  let ink = new Float32Array(count)
  let next = new Float32Array(count)
  const vx = new Float32Array(count)
  const vy = new Float32Array(count)
  const pixels = new Uint8Array(count)
  const histogram = new Uint16Array(256)
  // Separate deposited density from the visible front so new strokes grow into view.
  const front = new Float32Array(count)
  let last, time = 0, until = 0
  let speed = 0, threshold = 91

  function stroke(x, y, now) {
    x *= width
    y *= height
    const start = last && now - last.t < 100 ? last : {x, y, t: now}
    last = {x, y, t: now}
    const dx = x - start.x, dy = y - start.y
    const length = Math.hypot(dx, dy)
    const elapsed = Math.max(1, now - start.t)
    if (x < 0 || x > width || y < 0 || y > height) return
    if (now >= until) {
      ink.fill(0)
      vx.fill(0)
      vy.fill(0)
      front.fill(0)
      speed = 0
      threshold = 91
      time = now
    }
    const previous = speed
    speed += (Math.min(1, length / elapsed * 2.2) - speed) * (1 - Math.exp(-elapsed / 65))
    const steps = Math.max(1, Math.ceil(length / 3))
    for (let n = 1; n <= steps; n++) {
      const radius = 13 + 23 * (previous + (speed - previous)*n/steps)
      const cx = start.x + dx*n/steps, cy = start.y + dy*n/steps
      for (let j = Math.max(0, Math.floor(cy-radius)); j < Math.min(height,cy+radius); j++) {
        for (let i = Math.max(0, Math.floor(cx-radius)); i < Math.min(width,cx+radius); i++) {
          const u = (i-cx)/radius, v = (j-cy)/radius
          const weight = 1 - u*u - v*v
          if (weight <= 0) continue
          const k = j*width+i
          ink[k] = Math.max(ink[k], weight)
          // The cross-flow on either side of a swipe curls the receding edge.
          const swirl = (u*dy-v*dx)*.72
          vx[k] += weight * ((dx*.24-v*swirl)/steps - vx[k]*.24)
          vy[k] += weight * ((dy*.24+u*swirl)/steps - vy[k]*.24)
        }
      }
    }
    until = now + 920
  }

  function update(now) {
    now = Math.max(time, now)
    const dt = Math.min(48, now-time)
    const grow = 1 - Math.exp(-dt/62)
    const dry = 1 - Math.exp(-dt/84)
    const drag = Math.exp(-dt/265), decay = Math.exp(-Math.max(0, now - time)/555)
    time = now
    histogram.fill(0)
    for (let j=1; j<height-1; j++) {
      for (let i=1; i<width-1; i++) {
        const k = j*width+i
        const x = Math.max(0, Math.min(width-1.01, i-vx[k]*dt/16))
        const y = Math.max(0, Math.min(height-1.01, j-vy[k]*dt/16))
        vx[k] *= drag
        vy[k] *= drag
        const a = Math.floor(x), b = Math.floor(y), p = b*width+a
        const fx = x-a, fy = y-b
        const top = ink[p]*(1-fx)+ink[p+1]*fx
        const bottom = ink[p+width]*(1-fx)+ink[p+width+1]*fx
        next[k] = (top*(1-fy)+bottom*fy)*decay
        front[k] += (next[k]-front[k]) * (next[k] > front[k] ? grow : dry)
        pixels[k] = front[k]*255
        histogram[pixels[k]]++
      }
    }
    ;[ink,next] = [next,ink]
    // Cap coverage even when repeated loops fill the entire field.
    let area = 0, cutoff = 255
    while (cutoff > 91 && area + histogram[cutoff] < 14500) area += histogram[cutoff--]
    // Relax the limit gradually so an older stroke cannot flash back into view.
    threshold = Math.max(cutoff, threshold - dt*.07)
    return {pixels, width, height, cutoff: threshold/255}
  }

  return {stroke, update, active: now => now < until,
    reset() {
      last = null
      until = 0
      ink.fill(0)
      vx.fill(0)
      vy.fill(0)
    }
  }
}

