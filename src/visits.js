export async function countVisit(api, key, storage, now = Date.now()) {
  const last = Number(storage.getItem(key))
  const repeat = last > 0 && now >= last && now - last < 30 * 60 * 1000
  const response = await fetch(`${api}/${repeat ? 'get' : 'hit'}/${key}`, {
    cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(5000)
  })
  if (!response.ok) throw new Error('Counter unavailable')
  const { value } = await response.json()
  if (!Number.isSafeInteger(value) || value < 0) throw new Error('Invalid visit count')
  if (!repeat) storage.setItem(key, String(now))
  return value
}
