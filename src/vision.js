let worker, release
function dispose() {
  worker?.terminate()
  worker = null
}
export async function recognize(src, progress, signal) {
  const img = new Image()
  img.src = src
  await img.decode()
  if (signal.aborted) return []
  const canvas = document.createElement('canvas')
  const w = 224
  canvas.width = w
  canvas.height = w
  const ctx = canvas.getContext('2d')
  const s = Math.min(img.naturalWidth, img.naturalHeight)
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, w, w)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(
    img,
    (img.naturalWidth - s) / 2,
    (img.naturalHeight - s) / 2,
    s,
    s,
    0,
    0,
    w,
    w,
  )
  const pix = ctx.getImageData(0, 0, w, w).data
  clearTimeout(release)
  // Older browsers may support classic workers only.
  const fallback = async () => (await import('./inference')).classify(pix, progress)
  try {
    worker ??= new Worker(new URL('./classify.worker.js', import.meta.url), {type:'module'})
  } catch {
    return fallback()
  }
  return new Promise((resolve, reject) => {
    const abort = () => { dispose(); resolve([]) }
    signal.addEventListener('abort', abort, {once:true})
    function cleanup() {
      signal.removeEventListener('abort', abort)
      worker.onmessage = worker.onerror = null
    }
    worker.onerror = () => {
      cleanup()
      dispose()
      resolve(fallback())
    }
    worker.onmessage = ({ data }) => {
      if (data.progress !== undefined) return progress(data.progress)
      cleanup()
      if (data.error) {
        dispose()
        reject(new Error('Fotoanalyse fehlgeschlagen'))
      } else {
        release = setTimeout(dispose, 45000)
        resolve(data.results)
      }
    }
    worker.postMessage(pix)
  })
}
