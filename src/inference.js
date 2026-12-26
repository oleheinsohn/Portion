import * as ort from 'onnxruntime-web/wasm'
import { foods } from './food'
ort.env.wasm.numThreads = 1
ort.env.wasm.wasmPaths = {
  mjs: new URL('/ort-wasm-simd-threaded.mjs', location.href).href,
  wasm: new URL('/ort-wasm-simd-threaded.wasm', location.href).href,
}
let cache
async function getBytes(url, onProgress) {
  const response = await fetch(url)
  if (!response.ok) throw new Error('Modell konnte nicht geladen werden.')
  if (!response.body || !onProgress) return response.arrayBuffer()
  const reader = response.body.getReader()
  const bytes = new Uint8Array(89117001)
  let percent = -1
  let size = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    bytes.set(value, size)
    size += value.length
    const next = Math.min(99, Math.floor(size / bytes.length * 100))
    if (next !== percent) onProgress(percent = next)
  }
  if (size !== bytes.length) throw Error('Unvollständiges Modell')
  return bytes.buffer
}
async function load(progress) {
  const [model, features] = await Promise.all([
    getBytes('/vision-v1.onnx', progress),
    getBytes('/labels-v1.bin'),
  ])
  progress(100)
  const session = await ort.InferenceSession.create(model, {
    executionProviders: ['wasm'],
  })
  return { session, vectors: new Float32Array(features) }
}
export async function classify(pix, progress) {
  const w = 224, n = w * w
  const data = new Float32Array(n * 3)
  const means = [0.48145466, 0.4578275, 0.40821073],
    std = [0.26862954, 0.26130258, 0.27577711]
  for (let i = 0; i < n; i++)
    for (let c = 0; c < 3; c++)
      data[n * c + i] = (pix[4 * i + c] / 255 - means[c]) / std[c]
  cache ??= load(progress).catch((err) => {
    cache = undefined
    throw err
  })
  const { session, vectors } = await cache
  progress(100)
  const result = await session.run({
    pixel_values: new ort.Tensor('float32', data, [1, 3, w, w]),
  })
  const image = result.image_embeds.data,
    norm = Math.hypot(...image)
  const scored = []
  for (let i = 0; i < vectors.length / 512; i++) {
    let dot = 0
    for (let k = 0; k < 512; k++) dot += vectors[i * 512 + k] * image[k]
    scored.push({ food: foods[i], score: dot / norm })
  }
  scored.sort((a, b) => b.score - a.score)
  if (!scored[0].food || scored[0].score < 0.18) return []
  return scored
    .filter((a) => a.food)
    .slice(0, 3)
    .map((item) => item.food)
}
