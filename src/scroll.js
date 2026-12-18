// Wait for a gap in scrolling before allocating GPU buffers or compiling shaders.
let lastScroll = -Infinity
window.addEventListener('scroll', () => { lastScroll = performance.now() }, { passive: true })

export function scrolling() {
  return performance.now() - lastScroll < 130
}

export async function afterScroll() {
  while (scrolling()) {
    await new Promise(resolve => setTimeout(resolve, 135))
  }
}
